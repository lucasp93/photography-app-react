from rest_framework import serializers

from .models import UserReview


class UserReviewSerializer(serializers.ModelSerializer):
    user_name = serializers.SerializerMethodField()
    album_name = serializers.CharField(source="album.name", read_only=True)
    photo_name = serializers.CharField(source="photo.name", read_only=True)
    photo_url = serializers.URLField(source="photo.url", read_only=True)
    comment = serializers.CharField(max_length=200, allow_blank=False, trim_whitespace=True)

    class Meta:
        model = UserReview
        fields = [
            "id",
            "user",
            "user_name",
            "album",
            "album_name",
            "photo",
            "photo_name",
            "photo_url",
            "rating",
            "comment",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "user", "created_at", "updated_at"]

    def get_user_name(self, obj) -> str:
        full_name = f"{obj.user.first_name} {obj.user.last_name}".strip()
        return full_name or obj.user.username

    def validate(self, attrs):
        album = attrs.get("album", self.instance.album if self.instance else None)
        photo = attrs.get("photo", self.instance.photo if self.instance else None)

        if album and photo and photo.album_id != album.id:
            raise serializers.ValidationError(
                {"photo": "Selected photo does not belong to the selected album."}
            )

        request = self.context.get("request")
        if (
            request
            and request.user.is_authenticated
            and self.instance is None
            and UserReview.objects.filter(user=request.user).exists()
        ):
            raise serializers.ValidationError(
                {"detail": "You have already submitted a review."}
            )

        return attrs
