from django.db import migrations


def add_reservations_to_menus(apps, schema_editor):
    AppSetting = apps.get_model("app_settings", "AppSetting")

    admin_setting = AppSetting.objects.filter(key="admin_settings").first()
    if admin_setting and isinstance(admin_setting.value, list):
        items = list(admin_setting.value)
        if "Reservations" not in items:
            insert_at = items.index("Orders") + 1 if "Orders" in items else len(items)
            items.insert(insert_at, "Reservations")
            admin_setting.value = items
            admin_setting.save(update_fields=["value"])

    user_setting = AppSetting.objects.filter(key="user_settings").first()
    if user_setting and isinstance(user_setting.value, list):
        items = list(user_setting.value)
        if "MyReservations" not in items:
            insert_at = (
                items.index("MyOrders") + 1 if "MyOrders" in items else len(items)
            )
            items.insert(insert_at, "MyReservations")
            user_setting.value = items
            user_setting.save(update_fields=["value"])


def remove_reservations_from_menus(apps, schema_editor):
    AppSetting = apps.get_model("app_settings", "AppSetting")

    admin_setting = AppSetting.objects.filter(key="admin_settings").first()
    if admin_setting and isinstance(admin_setting.value, list):
        admin_setting.value = [i for i in admin_setting.value if i != "Reservations"]
        admin_setting.save(update_fields=["value"])

    user_setting = AppSetting.objects.filter(key="user_settings").first()
    if user_setting and isinstance(user_setting.value, list):
        user_setting.value = [i for i in user_setting.value if i != "MyReservations"]
        user_setting.save(update_fields=["value"])


class Migration(migrations.Migration):

    dependencies = [
        ("app_settings", "0005_brands_setting_type"),
    ]

    operations = [
        migrations.RunPython(
            add_reservations_to_menus,
            remove_reservations_from_menus,
        ),
    ]
