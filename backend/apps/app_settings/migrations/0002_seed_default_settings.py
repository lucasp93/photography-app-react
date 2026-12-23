from django.db import migrations

DEFAULT_SETTINGS = [
    # Orders
    {
        "key": "order_statuses",
        "label": "Order Statuses",
        "type": "orders",
        "value_type": "json",
        "value": ["pending", "confirmed", "cancelled", "completed", "delivered"],
        "description": "Allowed lifecycle statuses for customer orders.",
    },
    {
        "key": "photo_sizes",
        "label": "Photo Print Sizes",
        "type": "orders",
        "value_type": "json",
        "value": [
            "9x13",
            "10x15",
            "11x15",
            "13x13",
            "13x18",
            "13x19",
            "15x20",
            "A4",
            "20x30",
            "25x25",
            "25x33",
            "25x38",
            "28x36",
            "A3",
            "30x40",
            "30x45",
            "40x50",
            "A2",
            "40x60",
            "50x60",
            "60x90",
        ],
        "description": "Available print size options shown in the shop.",
    },
    {
        "key": "photo_prices",
        "label": "Photo Print Prices",
        "type": "orders",
        "value_type": "json",
        "value": [
            {"size": "9x13", "price": 10},
            {"size": "10x15", "price": 12},
            {"size": "11x15", "price": 14},
            {"size": "13x13", "price": 16},
            {"size": "13x18", "price": 18},
            {"size": "13x19", "price": 20},
            {"size": "15x20", "price": 22},
            {"size": "A4", "price": 24},
            {"size": "20x30", "price": 26},
            {"size": "25x25", "price": 28},
            {"size": "25x33", "price": 30},
            {"size": "25x38", "price": 32},
            {"size": "28x36", "price": 34},
            {"size": "A3", "price": 36},
            {"size": "30x40", "price": 38},
            {"size": "30x45", "price": 40},
            {"size": "40x50", "price": 42},
            {"size": "A2", "price": 44},
            {"size": "40x60", "price": 46},
            {"size": "50x60", "price": 48},
            {"size": "60x90", "price": 50},
        ],
        "description": "Price per print size (list of {size, price} objects).",
    },
    # Albums
    {
        "key": "album_event_types",
        "label": "Album Event Types",
        "type": "albums",
        "value_type": "json",
        "value": [
            "weddings",
            "birthday",
            "family",
            "business",
            "maternity",
            "newborn",
        ],
        "description": "Event categories used to organize albums and featured tabs.",
    },
    {
        "key": "featured_carousel_limit",
        "label": "Featured Carousel Limit",
        "type": "albums",
        "value_type": "number",
        "value": 12,
        "description": "Maximum number of featured photos shown on the home page carousel.",
    },
    # Users
    {
        "key": "language_options",
        "label": "Language Options",
        "type": "users",
        "value_type": "json",
        "value": [
            {"label": "English", "value": "en"},
            {"label": "Spanish", "value": "es"},
        ],
        "description": "Languages available in the user language selector.",
    },
    {
        "key": "user_settings",
        "label": "User Menu Settings",
        "type": "users",
        "value_type": "json",
        "value": ["MyOrders", "Favourites", "Logout"],
        "description": "Menu options displayed for standard logged-in users.",
    },
    {
        "key": "admin_settings",
        "label": "Admin Menu Settings",
        "type": "users",
        "value_type": "json",
        "value": [
            "Users",
            "Albums",
            "Photos",
            "Featured",
            "Orders",
            "Discounts",
            "Announcements",
            "Statistics",
            "Settings",
            "Login",
            "Logout",
        ],
        "description": "Menu options displayed for admin users.",
    },
    # Contact
    {
        "key": "studio_email",
        "label": "Studio Email",
        "type": "contact",
        "value_type": "string",
        "value": "hello@test.com",
        "description": "Public studio email address displayed on the contact page.",
    },
    {
        "key": "studio_phone",
        "label": "Studio Phone",
        "type": "contact",
        "value_type": "string",
        "value": "+1 (555) 234-5678",
        "description": "Public studio phone number displayed on the contact page.",
    },
    {
        "key": "studio_location",
        "label": "Studio Location",
        "type": "contact",
        "value_type": "string",
        "value": "123 Creative Studio Way, New York, NY 10001",
        "description": "Physical address displayed on the contact page.",
    },
]


def seed_default_settings(apps, schema_editor):
    AppSetting = apps.get_model("app_settings", "AppSetting")
    for item in DEFAULT_SETTINGS:
        AppSetting.objects.get_or_create(key=item["key"], defaults=item)


def unseed_default_settings(apps, schema_editor):
    AppSetting = apps.get_model("app_settings", "AppSetting")
    keys = [item["key"] for item in DEFAULT_SETTINGS]
    AppSetting.objects.filter(key__in=keys).delete()


class Migration(migrations.Migration):

    dependencies = [
        ("app_settings", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(seed_default_settings, unseed_default_settings),
    ]
