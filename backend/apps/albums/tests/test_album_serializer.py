from apps.albums.serializers import AlbumSerializer
from apps.albums.models import Album


def test_serializer_valid_data():
    valid_payload = {
        "name": "Test Album",
        "event": "weddings",
        "author": "test_author",
    }
    serializer = AlbumSerializer(data=valid_payload)

    assert serializer.is_valid()
    assert serializer.validated_data["name"] == "Test Album"
    assert serializer.validated_data["event"] == "weddings"
    assert serializer.validated_data["author"] == "test_author"


def test_album_serializer_invalid_event_choise():
    payload = {"name": "Invalid Event", "event": "concert", "author": "Jane Doe"}
    serializer = AlbumSerializer(data=payload)

    assert not serializer.is_valid()
    assert "event" in serializer.errors


def test_serializer_read_only_fields():
    album = Album.objects.create(name="Family album", event="family", author="Sarah")
    serializer = AlbumSerializer(instance=album)

    # Verify output formatting
    assert "id" in serializer.data
    assert "created_at" in serializer.data
    assert "updated_at" in serializer.data
    assert serializer.data["name"] == "Family album"
    assert serializer.data["cover_photo_url"] is None


def test_cover_photo_url_prefers_featured_and_falls_back_to_first_photo():
    from apps.photos.models import Photo

    album = Album.objects.create(name="Cover Test Album", event="weddings", author="Sarah")
    first = Photo.objects.create(
        name="First Non-Featured",
        author="Sarah",
        featured=False,
        url="https://example.com/first.jpg",
        album=album,
    )
    second = Photo.objects.create(
        name="Second Non-Featured",
        author="Sarah",
        featured=False,
        url="https://example.com/second.jpg",
        album=album,
    )

    # None featured -> falls back to the first photo in the album
    assert AlbumSerializer(instance=album).data["cover_photo_url"] == first.url

    # Mark second photo as featured -> featured photo becomes the cover
    second.featured = True
    second.save()
    assert AlbumSerializer(instance=album).data["cover_photo_url"] == second.url
