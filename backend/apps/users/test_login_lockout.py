from datetime import timedelta

import pytest
from django.urls import reverse
from django.utils import timezone
from rest_framework.test import APIClient

from apps.users.models import User


@pytest.mark.django_db
class TestLoginLockout:
    def setup_method(self):
        self.client = APIClient()
        self.url = reverse("token_obtain_pair")
        self.user = User.objects.create_user(
            username="lockout_user",
            email="lockout@test.com",
            password="correct-password",
            role="user",
        )

    def test_locks_user_after_5_failed_attempts_for_10_minutes(self):
        for _ in range(4):
            res = self.client.post(
                self.url,
                {"username": "lockout_user", "password": "wrong-password"},
                format="json",
            )
            assert res.status_code == 401

        self.user.refresh_from_db()
        assert self.user.failed_login_attempts == 4
        assert self.user.locked_until is None

        # 5th failed attempt triggers lockout
        fifth = self.client.post(
            self.url,
            {"username": "lockout@test.com", "password": "wrong-password"},
            format="json",
        )
        assert fifth.status_code == 429
        assert "try again later" in fifth.data["detail"].lower()

        self.user.refresh_from_db()
        assert self.user.failed_login_attempts == 5
        assert self.user.locked_until is not None
        assert self.user.locked_until > timezone.now() + timedelta(minutes=9)

        # Even correct password is blocked while locked
        blocked = self.client.post(
            self.url,
            {"username": "lockout_user", "password": "correct-password"},
            format="json",
        )
        assert blocked.status_code == 429

    def test_resets_lockout_after_expiry_on_successful_login(self):
        self.user.failed_login_attempts = 5
        self.user.locked_until = timezone.now() - timedelta(seconds=1)
        self.user.save(update_fields=["failed_login_attempts", "locked_until"])

        ok = self.client.post(
            self.url,
            {"username": "lockout_user", "password": "correct-password"},
            format="json",
        )
        assert ok.status_code == 200
        self.user.refresh_from_db()
        assert self.user.failed_login_attempts == 0
        assert self.user.locked_until is None
