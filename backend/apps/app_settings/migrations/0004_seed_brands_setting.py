from django.db import migrations


def seed_brands_setting(apps, schema_editor):
    AppSetting = apps.get_model("app_settings", "AppSetting")
    AppSetting.objects.get_or_create(
        key="brands",
        defaults={
            "label": "Brand Partners",
            "type": "users",
            "value_type": "json",
            "value": [],
            "description": "Brand logos displayed in the footer carousel above social media links.",
        },
    )


def unseed_brands_setting(apps, schema_editor):
    AppSetting = apps.get_model("app_settings", "AppSetting")
    AppSetting.objects.filter(key="brands").delete()


class Migration(migrations.Migration):

    dependencies = [
        ("app_settings", "0003_seed_user_profile_settings"),
    ]

    operations = [
        migrations.RunPython(seed_brands_setting, unseed_brands_setting),
    ]
