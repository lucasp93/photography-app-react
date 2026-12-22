from rest_framework import serializers

from .models import Announcement


class AnnouncementSerializer(serializers.ModelSerializer):
    type = serializers.ChoiceField(
        choices=Announcement.TYPE_CHOICES,
        default="info",
    )

    class Meta:
        model = Announcement
        fields = [
            "id",
            "text_en",
            "text_es",
            "type",
            "enabled",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]
