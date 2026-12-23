from rest_framework import serializers

from .models import AppSetting


class AppSettingSerializer(serializers.ModelSerializer):
    type = serializers.ChoiceField(choices=AppSetting.TYPE_CHOICES)
    value_type = serializers.ChoiceField(
        choices=AppSetting.VALUE_TYPE_CHOICES,
        default="string",
    )

    class Meta:
        model = AppSetting
        fields = [
            "id",
            "key",
            "label",
            "type",
            "value_type",
            "value",
            "description",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def validate(self, attrs):
        value_type = attrs.get(
            "value_type",
            self.instance.value_type if self.instance else "string",
        )
        value = attrs.get(
            "value",
            self.instance.value if self.instance else None,
        )

        if value_type == "string" and not isinstance(value, str):
            raise serializers.ValidationError(
                {"value": "Value must be a string when value_type is 'string'."}
            )
        if value_type == "number" and (
            isinstance(value, bool) or not isinstance(value, (int, float))
        ):
            raise serializers.ValidationError(
                {"value": "Value must be a number when value_type is 'number'."}
            )

        return attrs
