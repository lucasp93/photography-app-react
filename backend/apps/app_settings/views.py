from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers as drf_serializers
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.permissions import AllowAny
from rest_framework.response import Response

from ..orders.views import IsAdminRoleOrStaff
from ..photos.serializers import MAX_UPLOAD_SIZE_BYTES
from ..photos.storage import upload_photo_to_gcs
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

    @extend_schema(
        tags=["Settings"],
        summary="Upload an image for settings (e.g. brand logos)",
        description="Admin-only endpoint that compresses and uploads an image to GCS under brands/ and returns its public URL.",
        request=inline_serializer(
            name="SettingImageUploadRequest",
            fields={"image": drf_serializers.ImageField()},
        ),
        responses={
            201: inline_serializer(
                name="SettingImageUploadResponse",
                fields={"url": drf_serializers.URLField()},
            ),
            400: None,
        },
    )
    @action(
        detail=False,
        methods=["post"],
        url_path="upload-image",
        parser_classes=[MultiPartParser, FormParser],
        permission_classes=[IsAdminRoleOrStaff],
    )
    def upload_image(self, request):
        image = request.FILES.get("image")
        if image is None:
            return Response(
                {"detail": "No image file provided."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if image.size > MAX_UPLOAD_SIZE_BYTES:
            return Response(
                {"detail": "Image file must be 20 MB or smaller."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            url = upload_photo_to_gcs(image, folder="brands")
        except ValueError as exc:
            return Response(
                {"detail": str(exc)},
                status=status.HTTP_400_BAD_REQUEST,
            )
        return Response({"url": url}, status=status.HTTP_201_CREATED)
