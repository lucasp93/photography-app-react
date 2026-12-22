from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import extend_schema
from rest_framework import viewsets
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.permissions import AllowAny

from ..orders.views import IsAdminRoleOrStaff
from .models import Announcement
from .serializers import AnnouncementSerializer


@extend_schema(tags=["Announcements"])
class AnnouncementViewSet(viewsets.ModelViewSet):
    """Public read access for enabled announcements; admin-only write access."""

    queryset = Announcement.objects.all().order_by("id")
    serializer_class = AnnouncementSerializer

    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["type", "enabled"]
    search_fields = ["text_en", "text_es", "type"]
    ordering_fields = ["id", "created_at", "type", "enabled"]

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [AllowAny()]
        return [IsAdminRoleOrStaff()]
