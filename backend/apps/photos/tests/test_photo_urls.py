from django.urls import resolve, reverse


def test_photo_list_url_resolves():
    url = reverse("photo-list")
    resolved = resolve(url)
    assert resolved.func.cls.__name__ == "PhotoViewSet"


def test_photo_detail_url_resolves():
    url = reverse("photo-detail", kwargs={"pk": 1})
    resolved = resolve(url)
    assert resolved.func.cls.__name__ == "PhotoViewSet"


def test_featured_photos_url_resolves():
    url = reverse("photos-featured")
    resolved = resolve(url)
    assert resolved.func.view_class.__name__ == "FeaturedPhotosView"


def test_favorite_photos_url_resolves():
    url = reverse("photo-favorites")
    resolved = resolve(url)
    assert resolved.func.view_class.__name__ == "UserFavoritePhotosView"


def test_toggle_favorite_url_resolves():
    url = reverse("photo-toggle-favorite", kwargs={"pk": 1})
    resolved = resolve(url)
    assert resolved.func.view_class.__name__ == "ToggleFavoriteView"
