import pytest
from django.urls import reverse
from rest_framework import status
from apps.photos.models import Photo
from apps.albums.models import Album


def test_list_photos(jwt_auth_client, db):
    album = Album.objects.create(
        name="Travel 2026",
        event="bussiness",
        author="Mark",
    )

    Photo.objects.create(
        name="Mountain",
        author="Mark",
        url="https://picsum.photos/id/235/1200/800.jpg",
        album=album,
    )

    Photo.objects.create(
        name="Beach", 
        author="Mark", 
        url="https://ex.com/2.jpg", 
        album=album,
    )

    url = reverse("photo-list")
    response = jwt_auth_client.get(url)

    assert response.status_code == status.HTTP_200_OK
    assert len(response.data) == 2

def test_create_photo_with_album(jwt_auth_client):
    album = Album.objects.create(
        name="Studio Shoot",
        event="business",
        author="Photographer",
    )
    url = reverse("photo-list")
    payload = {
        "name": "Studio shot 1",
        "author": "Photographer",
        "featured": True,
        "url": "https://picsum.photos/id/231/1200/800.jpg",
        "album": album.id
    }

    response = jwt_auth_client.post(url, payload, format="json")

    assert response.status_code == status.HTTP_201_CREATED
    assert Photo.objects.filter(name="Studio shot 1").exists()

def test_create_photo_fails_without_album(jwt_auth_client):
    url = reverse("photo-list")
    payload = {
        "name": "No album shot",
        "author": "Photographer",
        "url": "https://picsum.photos/id/231/1200/800.jpg",
    }

    response = jwt_auth_client.post(url, payload, format="json")

    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "album" in response.data


def test_featured_photos_returns_only_featured_publicly(api_client):
    album = Album.objects.create(
        name="Featured Album",
        event="weddings",
        author="Mark",
    )
    Photo.objects.create(
        name="Featured Shot",
        author="Mark",
        featured=True,
        url="https://example.com/featured.jpg",
        album=album,
    )
    Photo.objects.create(
        name="Regular Shot",
        author="Mark",
        featured=False,
        url="https://example.com/regular.jpg",
        album=album,
    )

    response = api_client.get(reverse("photos-featured"))

    assert response.status_code == status.HTTP_200_OK
    assert len(response.data) == 1
    assert response.data[0]["name"] == "Featured Shot"


def test_toggle_favorite_requires_auth_and_toggles_state(jwt_auth_client):
    from rest_framework.test import APIClient

    anon_client = APIClient()
    album = Album.objects.create(
        name="Favorites Album",
        event="family",
        author="Mark",
    )
    photo = Photo.objects.create(
        name="Family Portrait",
        author="Mark",
        url="https://example.com/family.jpg",
        album=album,
    )
    toggle_url = reverse("photo-toggle-favorite", kwargs={"pk": photo.id})

    unauth_resp = anon_client.post(toggle_url)
    assert unauth_resp.status_code == status.HTTP_401_UNAUTHORIZED

    first_resp = jwt_auth_client.post(toggle_url)
    assert first_resp.status_code == status.HTTP_200_OK
    assert first_resp.data == {"id": photo.id, "is_favorited": True}

    second_resp = jwt_auth_client.post(toggle_url)
    assert second_resp.status_code == status.HTTP_200_OK
    assert second_resp.data == {"id": photo.id, "is_favorited": False}


def test_user_favorite_photos_returns_only_current_user_favorites(
    jwt_auth_client, regular_user, user_factory
):
    from rest_framework.test import APIClient

    anon_client = APIClient()
    other_user = user_factory(username="other_user", email="other@example.com")
    album = Album.objects.create(
        name="Shared Album",
        event="birthday",
        author="Mark",
    )
    my_fav = Photo.objects.create(
        name="My Favorite",
        author="Mark",
        url="https://example.com/mine.jpg",
        album=album,
    )
    other_fav = Photo.objects.create(
        name="Other Favorite",
        author="Mark",
        url="https://example.com/other.jpg",
        album=album,
    )
    my_fav.favorited_by.add(regular_user)
    other_fav.favorited_by.add(other_user)

    favorites_url = reverse("photo-favorites")
    assert anon_client.get(favorites_url).status_code == status.HTTP_401_UNAUTHORIZED

    resp = jwt_auth_client.get(favorites_url)
    assert resp.status_code == status.HTTP_200_OK
    assert [item["name"] for item in resp.data] == ["My Favorite"]


def test_create_photo_by_uploading_image_file_to_gcs(jwt_auth_client, settings):
    from io import BytesIO
    from unittest.mock import MagicMock, patch
    from django.core.files.uploadedfile import SimpleUploadedFile
    from PIL import Image

    settings.GCS_BUCKET_NAME = "photography-app-bucket"
    album = Album.objects.create(
        name="Upload Album",
        event="weddings",
        author="Jane Doe",
    )

    buffer = BytesIO()
    # Create an oversized 3000x1800 PNG to verify automatic resize + WebP compression
    Image.new("RGB", (3000, 1800), color=(120, 160, 200)).save(buffer, format="PNG")
    uploaded = SimpleUploadedFile(
        "sunset.png",
        buffer.getvalue(),
        content_type="image/png",
    )

    captured = {}

    def fake_upload_from_file(file_obj, content_type=None):
        captured["bytes"] = file_obj.read()
        captured["content_type"] = content_type

    with patch("apps.photos.storage.storage.Client") as mock_storage_cls:
        mock_blob = MagicMock()
        mock_blob.upload_from_file.side_effect = fake_upload_from_file
        mock_bucket = MagicMock()
        mock_bucket.blob.return_value = mock_blob
        mock_storage_cls.return_value.bucket.return_value = mock_bucket

        response = jwt_auth_client.post(
            reverse("photo-list"),
            {
                "name": "Uploaded Sunset",
                "author": "Jane Doe",
                "featured": "true",
                "album": album.id,
                "image": uploaded,
            },
            format="multipart",
        )

    assert response.status_code == status.HTTP_201_CREATED, response.data
    photo = Photo.objects.get(name="Uploaded Sunset")
    assert photo.featured is True
    assert photo.url.startswith(
        f"https://storage.googleapis.com/photography-app-bucket/photos/album_{album.id}/"
    )
    assert photo.url.endswith(".webp")
    assert captured["content_type"] == "image/webp"

    with Image.open(BytesIO(captured["bytes"])) as saved_img:
        assert saved_img.format == "WEBP"
        assert saved_img.size == (2400, 1440)


def test_create_photo_rejects_when_both_url_and_image_missing(jwt_auth_client):
    album = Album.objects.create(
        name="Missing Source Album",
        event="family",
        author="Jane Doe",
    )
    response = jwt_auth_client.post(
        reverse("photo-list"),
        {"name": "No Source", "author": "Jane Doe", "album": album.id},
        format="json",
    )
    assert response.status_code == status.HTTP_400_BAD_REQUEST
    assert "url" in response.data

