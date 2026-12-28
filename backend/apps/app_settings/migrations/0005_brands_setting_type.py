from django.db import migrations, models


def move_brands_to_brands_type(apps, schema_editor):
    AppSetting = apps.get_model("app_settings", "AppSetting")
    AppSetting.objects.filter(key="brands").update(type="brands")


def move_brands_back_to_users_type(apps, schema_editor):
    AppSetting = apps.get_model("app_settings", "AppSetting")
    AppSetting.objects.filter(key="brands").update(type="users")


class Migration(migrations.Migration):

    dependencies = [
        ("app_settings", "0004_seed_brands_setting"),
    ]

    operations = [
        migrations.AlterField(
            model_name="appsetting",
            name="type",
            field=models.CharField(
                choices=[
                    ("orders", "Orders"),
                    ("albums", "Albums"),
                    ("users", "Users"),
                    ("contact", "Contact"),
                    ("brands", "Brands"),
                ],
                max_length=20,
            ),
        ),
        migrations.RunPython(
            move_brands_to_brands_type,
            move_brands_back_to_users_type,
        ),
    ]
