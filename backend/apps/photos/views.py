from django.shortcuts import get_object_or_404
from django_filters.rest_framework import DjangoFilterBackend
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers as drf_serializers
from rest_framework import status, viewsets
from rest_framework.filters import OrderingFilter, SearchFilter
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from ..photos.models import Photo
from ..photos.serializers import PhotoSerializer


@extend_schema(tags=["Photos"])
class PhotoViewSet(viewsets.ModelViewSet):
    """
    Standard CRUD actions for Photos
    """

    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    queryset = (
        Photo.objects.select_related("album").prefetch_related("orders").order_by("id")
    )
    serializer_class = PhotoSerializer

    filter_backends = [DjangoFilterBackend, SearchFilter, OrderingFilter]
    filterset_fields = ["name", "author", "album_id", "featured"]
    search_fields = ["name", "author"]
    ordering_fields = ["created_at", "name"]

    def get_permissions(self):
        """
        Instantiates and returns the list of permissions that this view requires.
        """
        # Actions list and retrieve are public
        if self.action in ["list", "retrieve"]:
            permission_classes = [AllowAny]
        else:
            permission_classes = [IsAuthenticated]

        return [permission() for permission in permission_classes]


@extend_schema(
    tags=["Photos"],
    summary="Toggle favorite status for a photo",
    description="Adds or removes the authenticated user from the photo's favorites.",
    request=None,
    responses={
        200: inline_serializer(
            name="ToggleFavoriteResponse",
            fields={
                "id": drf_serializers.IntegerField(),
                "is_favorited": drf_serializers.BooleanField(),
            },
        ),
        404: None,
    },
)
class ToggleFavoriteView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, pk):
        photo = get_object_or_404(Photo, pk=pk)
        user = request.user

        if photo.favorited_by.filter(pk=user.pk).exists():
            photo.favorited_by.remove(user)
            favorited = False
        else:
            photo.favorited_by.add(user)
            favorited = True

        return Response(
            {"id": photo.id, "is_favorited": favorited},
            status=status.HTTP_200_OK,
        )


@extend_schema(
    tags=["Photos"],
    summary="List featured photos",
    description="Public endpoint returning all photos marked as featured.",
    responses={200: PhotoSerializer(many=True)},
)
class FeaturedPhotosView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        queryset = (
            Photo.objects.select_related("album")
            .prefetch_related("orders")
            .filter(featured=True)
            .order_by("id")
        )
        serializer = PhotoSerializer(queryset, many=True)
        return Response(serializer.data, status=status.HTTP_200_OK)


@extend_schema(
    tags=["Photos"],
    summary="List current user's favorite photos",
    description="Returns all photos favorited by the authenticated user.",
    responses={200: PhotoSerializer(many=True)},
)
class UserFavoritePhotosView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        # Query photos favorited by the user
        favorited_photos = user.favorite_photos.all()
        # Serialize using model's to_dict method
        data = [photo.to_dict(request=request) for photo in favorited_photos]
        return Response(data, status=status.HTTP_200_OK)
