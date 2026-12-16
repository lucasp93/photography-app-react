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

