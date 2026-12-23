from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import extend_schema
from rest_framework import viewsets
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.permissions import AllowAny

from ..orders.views import IsAdminRoleOrStaff
from .models import AppSetting
from .serializers import AppSettingSerializer


@extend_schema(tags=["Settings"])
class AppSettingViewSet(viewsets.ModelViewSet):
    """Public read access for application settings; admin-only write access."""

    queryset = AppSetting.objects.all().order_by("type", "key")
    serializer_class = AppSettingSerializer

    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["type", "key", "value_type"]
    search_fields = ["key", "label", "description", "type"]
    ordering_fields = ["id", "type", "key", "label", "updated_at"]

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [AllowAny()]
        return [IsAdminRoleOrStaff()]
