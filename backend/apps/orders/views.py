from django.db import IntegrityError, transaction
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import status, viewsets
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.response import Response
from rest_framework.decorators import action
from ..orders.models import Order
from ..orders.serializers import OrderSerializer
from rest_framework.permissions import AllowAny, BasePermission, IsAuthenticated
from ..notifications import notify_order_created


def _is_admin_user(user) -> bool:
    return bool(
        user
        and user.is_authenticated
        and (
            getattr(user, "role", None) == "admin"
            or user.is_staff
            or user.is_superuser
        )
    )


class IsAdminRoleOrStaff(BasePermission):
    """Allow access only to admin users (role='admin', is_staff, or is_superuser)."""

    def has_permission(self, request, view):
        return _is_admin_user(request.user)


class OrderViewSet(viewsets.ModelViewSet):
    """
    Order standard actions
    """

    permission_classes = [IsAuthenticated]

    queryset = Order.objects.all().order_by("id")
    serializer_class = OrderSerializer

    # Enable built-in filtering, search, and ordering
    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = [
        "user",
        "order_number",
        "client_name",
        "client_email",
        "created_at",
        "status",
    ]
    search_fields = ["order_number", "client_name", "client_email", "status"]
    ordering_fields = ["created_at", "price"]

    def get_permissions(self):
        # Non-logged, logged, and admin users can create orders (cart / guest checkout)
        if self.action == "create":
            return [AllowAny()]
        # Logged-in users (scoped to their own orders) and admins (all orders) can list/retrieve
        if self.action in ["list", "retrieve", "mine"]:
            return [IsAuthenticated()]
        # Only admin users can edit or delete orders
        return [IsAdminRoleOrStaff()]

    def get_queryset(self):
        queryset = (
            Order.objects.select_related("user")
            .prefetch_related("photos__album")
            .order_by("id")
        )
        user = self.request.user

        if _is_admin_user(user):
            return queryset

        if user and user.is_authenticated:
            return queryset.filter(user_id=user.id)

        return queryset.none()

    def create(self, request, *args, **kwargs):
        idempotency_key = request.headers.get("Idempotency-Key")

        if idempotency_key:
            existing = Order.objects.filter(idempotency_key=idempotency_key).first()
            if existing:
                return Response(
                    self.get_serializer(existing).data,
                    status=status.HTTP_200_OK,
                )

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        order_user = (
            request.user if request.user and request.user.is_authenticated else None
        )

        try:
            with transaction.atomic():
                order = serializer.save(
                    user=order_user,
                    idempotency_key=idempotency_key or None,
                )
                transaction.on_commit(lambda: notify_order_created(order.id))
        except IntegrityError:
            existing = Order.objects.get(idempotency_key=idempotency_key)
            return Response(
                self.get_serializer(existing).data,
                status=status.HTTP_200_OK,
            )

        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)

    @action(detail=False, methods=["get"])
    def mine(self, request):
        """
        Orders the current user placed while logged in (filtered by user_id).
        """
        orders = (
            Order.objects.select_related("user")
            .prefetch_related("photos__album")
            .filter(user_id=request.user.id)
            .order_by("id")
        )
        return Response(self.get_serializer(orders, many=True).data)
