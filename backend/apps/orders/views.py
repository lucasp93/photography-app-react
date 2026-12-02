from django.db import IntegrityError, transaction
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import status, viewsets
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.response import Response
from ..orders.models import Order
from ..orders.serializers import OrderSerializer
from rest_framework.permissions import AllowAny, IsAdminUser, IsAuthenticated
from ..notifications import notify_order_created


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
        "order_number",
        "client_name",
        "client_email",
        "created_at",
        "status",
    ]
    search_fields = ["order_number", "client_name", "client_email", " status"]
    ordering_fields = ["created_at", "price"]

    def get_permissions(self):
        # Allow anyone to create an order (guest checkout)
        if self.action == "create":
            return [AllowAny()]
        return [IsAdminUser()]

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

        try:
            with transaction.atomic():
                order = serializer.save(idempotency_key=idempotency_key or None)
                transaction.on_commit(lambda: notify_order_created(order.id))
        except IntegrityError:
            existing = Order.objects.get(idempotency_key=idempotency_key)
            return Response(
                self.get_serializer(existing).data,
                status=status.HTTP_200_OK,
            )

        headers = self.get_success_headers(serializer.data)
        return Response(serializer.data, status=status.HTTP_201_CREATED, headers=headers)
