from django.urls import path, include
from .views import (
    PhotoViewSet,
    ToggleFavoriteView,
    UserFavoritePhotosView,
    FeaturedPhotosView,
)
from rest_framework.routers import DefaultRouter

router = DefaultRouter()
router.register(r"photos", PhotoViewSet)

urlpatterns = [
    path(
        "photos/<int:pk>/favorite",
        ToggleFavoriteView.as_view(),
        name="photo-toggle-favorite",
    ),
    path("photos/favorites", UserFavoritePhotosView.as_view(), name="photo-favorites"),
    path("photos/featured/", FeaturedPhotosView.as_view(), name="photos-featured"),
    path("", include(router.urls)),
]
