from rest_framework import serializers
from  ..albums.models import Album


class AlbumSerializer(serializers.ModelSerializer):
    event = serializers.ChoiceField(
        choices=Album.EVENT_CHOICES,
        error_messages={"invalid_choice": "Invalid event choise."}
    )
    cover_photo_url = serializers.SerializerMethodField()

    def get_cover_photo_url(self, obj) -> str | None:
        prefetched = getattr(obj, "_prefetched_objects_cache", {})
        if "photos" in prefetched:
            photos = list(prefetched["photos"])
            featured_photo = next((p for p in photos if p.featured), None)
            cover = featured_photo or (photos[0] if photos else None)
            return cover.url if cover else None

        cover = obj.photos.order_by("-featured", "id").first()
        return cover.url if cover else None

    class Meta:
        model = Album
        fields = [
            "id",
            "name",
            "event",
            "author",
            "cover_photo_url",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "cover_photo_url", "created_at", "updated_at"]
