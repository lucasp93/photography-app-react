from rest_framework import serializers
from ..photos.models import Photo
from .storage import upload_photo_to_gcs

MAX_UPLOAD_SIZE_BYTES = 20 * 1024 * 1024  # 20 MB


class PhotoSerializer(serializers.ModelSerializer):
    orders = serializers.PrimaryKeyRelatedField(many=True, read_only=True)
    album_name = serializers.CharField(source="album.name", read_only=True)
    album_author = serializers.CharField(source="album.author", read_only=True)
    url = serializers.URLField(max_length=200, required=False, allow_blank=True)
    image = serializers.ImageField(write_only=True, required=False)

    class Meta:
        model = Photo
        fields = [
            "id",
            "name",
            "author",
            "featured",
            "url",
            "image",
            "album",
            "album_name",
            "album_author",
            "orders",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def validate_image(self, value):
        if value.size > MAX_UPLOAD_SIZE_BYTES:
            raise serializers.ValidationError("Image file must be 20 MB or smaller.")
        return value

    def validate(self, attrs):
        url = (attrs.get("url") or "").strip()
        image = attrs.get("image")

        if not url and not image and not (self.instance and self.instance.url):
            raise serializers.ValidationError(
                {"url": "Provide either an image URL or an uploaded image file."}
            )
        return attrs

    def _resolve_image_upload(self, validated_data, fallback_album_id=None):
        image = validated_data.pop("image", None)
        if image is not None:
            album = validated_data.get("album")
            album_id = getattr(album, "id", None) or fallback_album_id
            try:
                validated_data["url"] = upload_photo_to_gcs(image, album_id=album_id)
            except ValueError as exc:
                raise serializers.ValidationError({"image": str(exc)}) from exc
        return validated_data

    def create(self, validated_data):
        self._resolve_image_upload(validated_data)
        return super().create(validated_data)

    def update(self, instance, validated_data):
        self._resolve_image_upload(validated_data, fallback_album_id=instance.album_id)
        if not validated_data.get("url"):
            validated_data.pop("url", None)
        return super().update(instance, validated_data)
