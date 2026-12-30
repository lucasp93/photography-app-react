from datetime import time

from django.utils import timezone
from rest_framework import serializers

from .models import Reservation

DAY_START = time(10, 0)
DAY_END = time(17, 0)
MEETING_START_HOURS = list(range(10, 17))  # 10:00 .. 16:00 (each 1 hour, ending <= 17:00)


class ReservationSerializer(serializers.ModelSerializer):
    user_name = serializers.SerializerMethodField()
    user_email = serializers.EmailField(source="user.email", read_only=True)
    description = serializers.CharField(
        max_length=200, allow_blank=False, trim_whitespace=True
    )
    start_time = serializers.TimeField(required=False)
    end_time = serializers.TimeField(required=False)

    class Meta:
        model = Reservation
        fields = [
            "id",
            "user",
            "user_name",
            "user_email",
            "reservation_type",
            "event_type",
            "date",
            "start_time",
            "end_time",
            "description",
            "status",
            "cancellation_reason",
            "cancelled_by",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "user",
            "status",
            "cancellation_reason",
            "cancelled_by",
            "created_at",
            "updated_at",
        ]

    def get_user_name(self, obj) -> str:
        full_name = f"{obj.user.first_name} {obj.user.last_name}".strip()
        return full_name or obj.user.username

    def validate(self, attrs):
        reservation_type = attrs.get(
            "reservation_type",
            self.instance.reservation_type if self.instance else None,
        )
        res_date = attrs.get("date", self.instance.date if self.instance else None)
        today = timezone.localdate()

        if res_date and res_date < today:
            raise serializers.ValidationError(
                {"date": "Reservation date cannot be in the past."}
            )

        if reservation_type == "event":
            start_time = DAY_START
            end_time = DAY_END
            attrs["start_time"] = start_time
            attrs["end_time"] = end_time
        else:
            start_time = attrs.get("start_time")
            if start_time is None:
                raise serializers.ValidationError(
                    {"start_time": "A start time is required for a meeting."}
                )
            if start_time.minute != 0 or start_time.hour not in MEETING_START_HOURS:
                raise serializers.ValidationError(
                    {"start_time": "Meeting start time must be on the hour between 10:00 and 16:00."}
                )
            end_time = time(start_time.hour + 1, 0)
            attrs["end_time"] = end_time

        if res_date:
            qs = Reservation.objects.filter(date=res_date, status="confirmed")
            if self.instance:
                qs = qs.exclude(pk=self.instance.pk)

            if reservation_type == "event":
                if qs.exists():
                    raise serializers.ValidationError(
                        {"date": "This date already has a reservation and cannot be booked for a full-day event."}
                    )
            else:
                if qs.filter(reservation_type="event").exists():
                    raise serializers.ValidationError(
                        {"date": "This date is fully booked for an event."}
                    )
                if qs.filter(
                    start_time__lt=end_time, end_time__gt=start_time
                ).exists():
                    raise serializers.ValidationError(
                        {"start_time": "This time slot is already reserved."}
                    )

        return attrs


class CancelReservationSerializer(serializers.Serializer):
    reason = serializers.CharField(
        max_length=500, allow_blank=False, trim_whitespace=True
    )
