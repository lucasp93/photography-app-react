from django.contrib import admin

from .models import Reservation


@admin.register(Reservation)
class ReservationAdmin(admin.ModelAdmin):
    list_display = (
        "user",
        "reservation_type",
        "event_type",
        "date",
        "start_time",
        "end_time",
        "status",
    )
    list_filter = ("status", "reservation_type", "event_type", "date")
    search_fields = ("user__username", "user__email", "description")
