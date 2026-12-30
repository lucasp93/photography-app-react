from django.conf import settings
from django.db import models


class Reservation(models.Model):
    TYPE_CHOICES = (
        ("meeting", "Meeting"),
        ("event", "Event"),
    )

    STATUS_CHOICES = (
        ("confirmed", "Confirmed"),
        ("cancelled", "Cancelled"),
    )

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="reservations",
    )
    reservation_type = models.CharField(max_length=20, choices=TYPE_CHOICES)
    event_type = models.CharField(max_length=30)
    date = models.DateField()
    start_time = models.TimeField()
    end_time = models.TimeField()
    description = models.CharField(max_length=200)
    status = models.CharField(
        max_length=20, choices=STATUS_CHOICES, default="confirmed"
    )
    cancellation_reason = models.TextField(blank=True, default="")
    cancelled_by = models.CharField(max_length=20, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "reservations"
        ordering = ["-date", "start_time"]

    def __str__(self):
        return f"{self.reservation_type} ({self.event_type}) on {self.date} {self.start_time}-{self.end_time}"
