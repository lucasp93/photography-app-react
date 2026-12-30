from datetime import timedelta

from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import extend_schema, inline_serializer
from django.utils import timezone
from rest_framework import serializers as drf_serializers
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from ..notifications import notify_reservation_cancelled
from ..orders.views import IsAdminRoleOrStaff
from .models import Reservation
from .serializers import CancelReservationSerializer, ReservationSerializer

CANCELLATION_NOTICE_DAYS = 7


def _is_admin(user) -> bool:
    return bool(
        user
        and user.is_authenticated
        and (
            getattr(user, "role", None) == "admin"
            or user.is_staff
            or user.is_superuser
        )
    )


@extend_schema(tags=["Reservations"])
class ReservationViewSet(viewsets.ModelViewSet):
    """Manage meeting and event reservations with availability and cancellation rules."""

    queryset = Reservation.objects.select_related("user").order_by("-date", "start_time")
    serializer_class = ReservationSerializer

    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["status", "reservation_type", "event_type", "date"]
    search_fields = ["description", "event_type", "user__username", "user__email"]
    ordering_fields = ["date", "start_time", "created_at", "status"]

    def get_permissions(self):
        if self.action == "availability":
            return [AllowAny()]
        if self.action in ["create", "mine", "cancel"]:
            return [IsAuthenticated()]
        return [IsAdminRoleOrStaff()]

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

    @extend_schema(
        tags=["Reservations"],
        summary="List current user's reservations",
        responses={200: ReservationSerializer(many=True)},
    )
    @action(detail=False, methods=["get"], url_path="mine")
    def mine(self, request):
        queryset = (
            Reservation.objects.select_related("user")
            .filter(user=request.user)
            .order_by("-date", "start_time")
        )
        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)

    @extend_schema(
        tags=["Reservations"],
        summary="Check booked dates and time slots (by ?date=YYYY-MM-DD or ?month=YYYY-MM)",
        responses={
            200: inline_serializer(
                name="ReservationAvailabilityResponse",
                fields={
                    "date": drf_serializers.DateField(required=False),
                    "full_day_booked": drf_serializers.BooleanField(required=False),
                    "booked_hours": drf_serializers.ListField(
                        child=drf_serializers.CharField(), required=False
                    ),
                    "month": drf_serializers.CharField(required=False),
                    "event_dates": drf_serializers.ListField(
                        child=drf_serializers.CharField(), required=False
                    ),
                    "meeting_dates": drf_serializers.ListField(
                        child=drf_serializers.CharField(), required=False
                    ),
                },
            )
        },
    )
    @action(detail=False, methods=["get"], url_path="availability")
    def availability(self, request):
        month_param = request.query_params.get("month")
        if month_param:
            try:
                year_str, mon_str = month_param.split("-")
                year, month = int(year_str), int(mon_str)
                if not (1 <= month <= 12):
                    raise ValueError
            except ValueError:
                return Response(
                    {"detail": "Query parameter 'month' must be in YYYY-MM format."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            active_month = Reservation.objects.filter(
                date__year=year,
                date__month=month,
                status="confirmed",
            )
            event_dates = sorted(
                {
                    r.date.isoformat()
                    for r in active_month.filter(reservation_type="event")
                }
            )
            meeting_dates = sorted(
                {
                    r.date.isoformat()
                    for r in active_month.filter(reservation_type="meeting")
                    if r.date.isoformat() not in event_dates
                }
            )
            return Response(
                {
                    "month": month_param,
                    "event_dates": event_dates,
                    "meeting_dates": meeting_dates,
                },
                status=status.HTTP_200_OK,
            )

        date_param = request.query_params.get("date")
        if not date_param:
            return Response(
                {"detail": "Query parameter 'date' (YYYY-MM-DD) or 'month' (YYYY-MM) is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        active = Reservation.objects.filter(date=date_param, status="confirmed")
        full_day_booked = active.filter(reservation_type="event").exists()
        booked_hours = [
            f"{r.start_time.strftime('%H:%M')}"
            for r in active.order_by("start_time")
        ]
        return Response(
            {
                "date": date_param,
                "full_day_booked": full_day_booked,
                "booked_hours": booked_hours,
            },
            status=status.HTTP_200_OK,
        )

    @extend_schema(
        tags=["Reservations"],
        summary="Cancel a reservation with a reason and email notification",
        request=CancelReservationSerializer,
        responses={200: ReservationSerializer, 400: None, 403: None},
    )
    @action(detail=True, methods=["post"], url_path="cancel")
    def cancel(self, request, pk=None):
        reservation = Reservation.objects.select_related("user").filter(pk=pk).first()
        if not reservation:
            return Response(
                {"detail": "Reservation not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        user_is_admin = _is_admin(request.user)
        if not user_is_admin and reservation.user_id != request.user.id:
            return Response(
                {"detail": "You do not have permission to cancel this reservation."},
                status=status.HTTP_403_FORBIDDEN,
            )

        if reservation.status == "cancelled":
            return Response(
                {"detail": "This reservation is already cancelled."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        today = timezone.localdate()
        if not user_is_admin and reservation.date < today + timedelta(
            days=CANCELLATION_NOTICE_DAYS
        ):
            return Response(
                {
                    "detail": f"Reservations must be cancelled at least {CANCELLATION_NOTICE_DAYS} days in advance."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = CancelReservationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        reason = serializer.validated_data["reason"]

        reservation.status = "cancelled"
        reservation.cancellation_reason = reason
        reservation.cancelled_by = "admin" if user_is_admin else "user"
        reservation.save(
            update_fields=[
                "status",
                "cancellation_reason",
                "cancelled_by",
                "updated_at",
            ]
        )

        try:
            notify_reservation_cancelled(reservation.id)
        except Exception:
            # Do not fail cancellation if broker/email dispatch is unavailable
            pass

        return Response(
            self.get_serializer(reservation).data,
            status=status.HTTP_200_OK,
        )
