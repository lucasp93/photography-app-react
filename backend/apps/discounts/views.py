from django.contrib.auth import get_user_model
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers as drf_serializers
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from ..notifications import notify_discount_codes
from ..orders.views import IsAdminRoleOrStaff
from .models import Discount
from .serializers import DiscountSerializer, SendDiscountEmailSerializer

User = get_user_model()


@extend_schema(tags=["Discounts"])
class DiscountViewSet(viewsets.ModelViewSet):
    """CRUD actions for Discounts (admin) plus public code validation and email dispatch."""

    queryset = Discount.objects.all().order_by("id")
    serializer_class = DiscountSerializer
    permission_classes = [IsAdminRoleOrStaff]

    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["code", "percentage", "status", "expires_at"]
    search_fields = ["code", "status"]
    ordering_fields = ["created_at", "percentage", "uses_left", "expires_at"]

    def get_permissions(self):
        if self.action == "validate":
            return [AllowAny()]
        return [IsAdminRoleOrStaff()]

    @extend_schema(
        summary="Validate a discount code",
        description="Public endpoint that checks if a discount code exists, is unused, has remaining uses, and is not expired.",
        request=inline_serializer(
            name="ValidateDiscountRequest",
            fields={"code": drf_serializers.CharField()},
        ),
        responses={
            200: inline_serializer(
                name="ValidateDiscountResponse",
                fields={
                    "id": drf_serializers.IntegerField(),
                    "code": drf_serializers.CharField(),
                    "percentage": drf_serializers.IntegerField(),
                    "status": drf_serializers.CharField(),
                    "expires_at": drf_serializers.DateField(allow_null=True),
                },
            ),
            400: None,
        },
    )
    @action(detail=False, methods=["post"], url_path="validate")
    def validate(self, request):
        raw_code = (request.data.get("code") or "").strip()
        if not raw_code:
            return Response(
                {"detail": "Discount code is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        discount = Discount.objects.filter(code__iexact=raw_code).first()
        if (
            not discount
            or discount.status == "used"
            or (discount.uses_left or 0) <= 0
            or discount.is_expired
        ):
            return Response(
                {"detail": "Invalid or expired discount code."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        return Response(
            {
                "id": discount.id,
                "code": discount.code,
                "percentage": discount.percentage,
                "status": discount.status,
                "expires_at": discount.expires_at,
            },
            status=status.HTTP_200_OK,
        )

    @extend_schema(
        summary="Email discount codes to selected users",
        description="Admin-only endpoint to send discount code emails immediately or scheduled for a future date/time via Celery.",
        request=SendDiscountEmailSerializer,
        responses={
            200: inline_serializer(
                name="SendDiscountEmailResponse",
                fields={
                    "detail": drf_serializers.CharField(),
                    "recipients_count": drf_serializers.IntegerField(),
                    "scheduled_for": drf_serializers.CharField(allow_null=True),
                },
            ),
            400: None,
        },
    )
    @action(detail=False, methods=["post"], url_path="send-email")
    def send_email(self, request):
        serializer = SendDiscountEmailSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user_ids = serializer.validated_data["user_ids"]
        discount_ids = serializer.validated_data.get("discount_ids") or []
        subject = (
            serializer.validated_data.get("subject") or "Exclusive Discount Code"
        ).strip() or "Exclusive Discount Code"
        message_body = serializer.validated_data["message"].strip()
        send_at = serializer.validated_data.get("send_at")

        if discount_ids:
            discounts = list(Discount.objects.filter(id__in=discount_ids))
            if len(discounts) != len(set(discount_ids)):
                return Response(
                    {"detail": "One or more selected discount codes do not exist."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            for disc in discounts:
                if disc.status == "used" or (disc.uses_left or 0) <= 0 or disc.is_expired:
                    return Response(
                        {
                            "detail": f"Discount code {disc.code} is already used or expired."
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )
                if disc.code not in message_body:
                    exp_note = f" (expires {disc.expires_at})" if disc.expires_at else ""
                    message_body = (
                        f"{message_body}\n\n{disc.code} — {disc.percentage}% off{exp_note}"
                    )

        recipient_emails = list(
            User.objects.filter(id__in=user_ids)
            .exclude(email__isnull=True)
            .exclude(email="")
            .values_list("email", flat=True)
            .distinct()
        )
        if not recipient_emails:
            return Response(
                {"detail": "None of the selected users have a valid email address."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        notify_discount_codes(
            recipient_emails=recipient_emails,
            subject=subject,
            message_body=message_body,
            send_at=send_at,
        )

        return Response(
            {
                "detail": (
                    "Discount emails scheduled."
                    if send_at
                    else "Discount emails queued for delivery."
                ),
                "recipients_count": len(recipient_emails),
                "scheduled_for": send_at.isoformat() if send_at else None,
            },
            status=status.HTTP_200_OK,
        )
