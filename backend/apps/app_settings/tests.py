import pytest
from django.urls import reverse
from rest_framework.test import APIClient

from apps.app_settings.models import AppSetting
from apps.users.models import User


@pytest.mark.django_db
class TestAppSettingsAPI:
    def setup_method(self):
        self.client = APIClient()
        self.admin = User.objects.create_user(
            username="settings_admin",
            email="admin@settings.test",
            password="password123",
            role="admin",
        )
        self.regular_user = User.objects.create_user(
            username="settings_user",
            email="user@settings.test",
            password="password123",
            role="user",
        )

    def test_seeded_default_settings_exist_for_all_types(self):
        types_present = set(AppSetting.objects.values_list("type", flat=True))
        assert types_present == {"orders", "albums", "users", "contact", "brands"}
        user_keys = set(
            AppSetting.objects.filter(type="users").values_list("key", flat=True)
        )
        assert {
            "social_media_links",
            "about_me_photo_url",
            "about_me_text_en",
            "about_me_text_es",
        }.issubset(user_keys)
        assert AppSetting.objects.filter(key="brands", type="brands").exists()

    def test_upload_image_requires_admin_and_file(self):
        url = reverse("app-setting-upload-image")

        # Anonymous blocked
        assert self.client.post(url, {}, format="multipart").status_code == 401

        # Regular user blocked
        self.client.force_authenticate(user=self.regular_user)
        assert self.client.post(url, {}, format="multipart").status_code == 403

        # Admin without file returns 400
        self.client.force_authenticate(user=self.admin)
        assert self.client.post(url, {}, format="multipart").status_code == 400

    def test_public_can_list_and_filter_settings_by_type(self):
        url = reverse("app-setting-list")
        response = self.client.get(f"{url}?type=orders")
        assert response.status_code == 200
        assert len(response.data) > 0
        assert all(item["type"] == "orders" for item in response.data)

    def test_non_admin_cannot_update_setting(self):
        setting = AppSetting.objects.get(key="studio_email")
        url = reverse("app-setting-detail", args=[setting.id])

        # Anonymous
        anon_res = self.client.patch(url, {"value": "hack@test.com"}, format="json")
        assert anon_res.status_code == 401

        # Regular user
        self.client.force_authenticate(user=self.regular_user)
        user_res = self.client.patch(url, {"value": "hack@test.com"}, format="json")
        assert user_res.status_code == 403

    def test_admin_can_update_and_create_setting(self):
        self.client.force_authenticate(user=self.admin)

        setting = AppSetting.objects.get(key="featured_carousel_limit")
        detail_url = reverse("app-setting-detail", args=[setting.id])
        patch_res = self.client.patch(detail_url, {"value": 15}, format="json")
        assert patch_res.status_code == 200
        assert patch_res.data["value"] == 15

        list_url = reverse("app-setting-list")
        create_res = self.client.post(
            list_url,
            {
                "key": "studio_instagram",
                "label": "Studio Instagram",
                "type": "contact",
                "value_type": "string",
                "value": "@studio",
                "description": "Instagram handle.",
            },
            format="json",
        )
        assert create_res.status_code == 201
        assert create_res.data["type"] == "contact"

    def test_serializer_validates_value_type(self):
        self.client.force_authenticate(user=self.admin)
        setting = AppSetting.objects.get(key="featured_carousel_limit")
        url = reverse("app-setting-detail", args=[setting.id])
        bad_res = self.client.patch(url, {"value": "not-a-number"}, format="json")
        assert bad_res.status_code == 400
