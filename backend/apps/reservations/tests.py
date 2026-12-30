from datetime import timedelta
from unittest.mock import patch

import pytest
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from apps.reservations.models import Reservation
from apps.users.models import User


@pytest.mark.django_db
class TestReservationsAPI:
    def setup_method(self):
        self.client = APIClient()
        self.admin = User.objects.create_user(
            username="res_admin",
            email="admin@res.test",
            password="password123",
            role="admin",
        )
        self.user = User.objects.create_user(
            username="res_user",
            email="user@res.test",
            password="password123",
            role="user",
        )
        self.future_date = timezone.localdate() + timedelta(days=14)
        self.soon_date = timezone.localdate() + timedelta(days=3)

    def test_meeting_slot_conflict_and_event_full_day_blocking(self):
        self.client.force_authenticate(user=self.user)
        url = reverse("reservation-list")

        res1 = self.client.post(
            url,
            {
                "reservation_type": "meeting",
                "event_type": "weddings",
                "date": str(self.future_date),
                "start_time": "10:00:00",
                "description": "Discuss wedding timeline.",
            },
            format="json",
        )
        assert res1.status_code == 201
        assert res1.data["end_time"] == "11:00:00"

        # Same hour conflict
        conflict_meeting = self.client.post(
            url,
            {
                "reservation_type": "meeting",
                "event_type": "birthday",
                "date": str(self.future_date),
                "start_time": "10:00:00",
                "description": "Duplicate slot.",
            },
            format="json",
        )
        assert conflict_meeting.status_code == 400

        # Full-day event blocked on a day with an existing meeting
        conflict_event = self.client.post(
            url,
            {
                "reservation_type": "event",
                "event_type": "weddings",
                "date": str(self.future_date),
                "description": "All day wedding.",
            },
            format="json",
        )
        assert conflict_event.status_code == 400

        # Availability endpoint reports booked hour
        avail = self.client.get(
            f"{reverse('reservation-availability')}?date={self.future_date}"
        )
        assert avail.status_code == 200
        assert avail.data["full_day_booked"] is False
        assert "10:00" in avail.data["booked_hours"]

        # Monthly availability distinguishes event vs meeting dates
        event_date = self.future_date + timedelta(days=1)
        Reservation.objects.create(
            user=self.user,
            reservation_type="event",
            event_type="weddings",
            date=event_date,
            start_time="10:00",
            end_time="17:00",
            description="Full day event.",
        )
        month_str = self.future_date.strftime("%Y-%m")
        month_avail = self.client.get(
            f"{reverse('reservation-availability')}?month={month_str}"
        )
        assert month_avail.status_code == 200
        assert str(self.future_date) in month_avail.data["meeting_dates"]
        if event_date.month == self.future_date.month:
            assert str(event_date) in month_avail.data["event_dates"]

    def test_user_cancel_requires_one_week_notice_and_sends_email(self):
        self.client.force_authenticate(user=self.user)
        soon = Reservation.objects.create(
            user=self.user,
            reservation_type="meeting",
            event_type="family",
            date=self.soon_date,
            start_time="11:00",
            end_time="12:00",
            description="Quick chat.",
        )
        far = Reservation.objects.create(
            user=self.user,
            reservation_type="meeting",
            event_type="family",
            date=self.future_date,
            start_time="14:00",
            end_time="15:00",
            description="Family session planning.",
        )

        # Too close -> blocked for user
        res_soon = self.client.post(
            reverse("reservation-cancel", args=[soon.id]),
            {"reason": "Change of plans"},
            format="json",
        )
        assert res_soon.status_code == 400

        # >= 7 days notice -> allowed & dispatches email
        with patch("apps.reservations.views.notify_reservation_cancelled") as mock_notify:
            res_far = self.client.post(
                reverse("reservation-cancel", args=[far.id]),
                {"reason": "Need to reschedule"},
                format="json",
            )
            assert res_far.status_code == 200
            assert res_far.data["status"] == "cancelled"
            assert res_far.data["cancellation_reason"] == "Need to reschedule"
            assert res_far.data["cancelled_by"] == "user"
            mock_notify.assert_called_once_with(far.id)

    def test_admin_can_cancel_any_reservation_and_list_all(self):
        soon = Reservation.objects.create(
            user=self.user,
            reservation_type="event",
            event_type="business",
            date=self.soon_date,
            start_time="10:00",
            end_time="17:00",
            description="Corporate shoot.",
        )
        self.client.force_authenticate(user=self.admin)

        list_res = self.client.get(reverse("reservation-list"))
        assert list_res.status_code == 200
        assert len(list_res.data) == 1

        with patch("apps.reservations.views.notify_reservation_cancelled") as mock_notify:
            cancel_res = self.client.post(
                reverse("reservation-cancel", args=[soon.id]),
                {"reason": "Studio maintenance"},
                format="json",
            )
            assert cancel_res.status_code == 200
            assert cancel_res.data["cancelled_by"] == "admin"
            mock_notify.assert_called_once_with(soon.id)
