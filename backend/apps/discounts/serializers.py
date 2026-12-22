from datetime import datetime, time, timezone as dt_timezone

from django.utils import timezone
from django.utils.dateparse import parse_date, parse_datetime
from rest_framework import serializers

from .models import Discount


class DiscountSerializer(serializers.ModelSerializer):
    uses_left = serializers.IntegerField(required=False, min_value=0)
    status = serializers.ChoiceField(
        choices=Discount.STATUS_CHOICES,
        required=False,
    )
    expires_at = serializers.DateField(required=False, allow_null=True)
    is_expired = serializers.BooleanField(read_only=True)

    class Meta:
        model = Discount
        fields = [
            "id",
            "code",
            "percentage",
            "max_uses",
            "uses_left",
            "status",
            "expires_at",
            "is_expired",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "is_expired", "created_at", "updated_at"]

    def validate_code(self, value: str) -> str:
        cleaned = value.strip().upper()
        qs = Discount.objects.filter(code__iexact=cleaned)
        if self.instance:
            qs = qs.exclude(pk=self.instance.pk)
        if qs.exists():
            raise serializers.ValidationError("A discount with this code already exists.")
        return cleaned

    def validate_expires_at(self, value):
        if value is not None and not self.instance and value < timezone.localdate():
            raise serializers.ValidationError("Expiration date cannot be in the past.")
        return value

    def validate(self, attrs):
        max_uses = attrs.get(
            "max_uses",
            self.instance.max_uses if self.instance else 1,
        )
        uses_left = attrs.get("uses_left")
        if uses_left is not None and uses_left > max_uses:
            raise serializers.ValidationError(
                {"uses_left": "uses_left cannot exceed max_uses."}
            )
        return attrs


class SendDiscountEmailSerializer(serializers.Serializer):
    user_ids = serializers.ListField(
        child=serializers.IntegerField(min_value=1),
        allow_empty=False,
    )
    discount_ids = serializers.ListField(
        child=serializers.IntegerField(min_value=1),
        required=False,
        default=list,
    )
    subject = serializers.CharField(
        max_length=200,
        required=False,
        allow_blank=True,
        default="Exclusive Discount Code",
    )
    message = serializers.CharField(allow_blank=False)
    send_at = serializers.CharField(required=False, allow_blank=True, allow_null=True)

    def validate_send_at(self, value):
        raw = (value or "").strip()
        if not raw:
            return None

        parsed_dt = parse_datetime(raw)
        if parsed_dt is not None:
            if timezone.is_naive(parsed_dt):
                parsed_dt = timezone.make_aware(parsed_dt, dt_timezone.utc)
        else:
            parsed_d = parse_date(raw)
            if parsed_d is None:
                raise serializers.ValidationError(
                    "Invalid date format. Use ISO date (YYYY-MM-DD) or datetime."
                )
            if parsed_d < timezone.localdate():
                raise serializers.ValidationError(
                    "Scheduled send date cannot be in the past."
                )
            parsed_dt = datetime.combine(parsed_d, time(9, 0), tzinfo=dt_timezone.utc)

        if parsed_dt < timezone.now() - timezone.timedelta(minutes=1):
            raise serializers.ValidationError(
                "Scheduled send time cannot be in the past."
            )
        return parsed_dt
