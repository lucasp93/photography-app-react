from django.db import migrations

USER_PROFILE_SETTINGS = [
    {
        "key": "social_media_links",
        "label": "Social Media Links",
        "type": "users",
        "value_type": "json",
        "value": {
            "instagram": "https://www.instagram.com",
            "twitter": "https://www.twitter.com",
            "facebook": "https://www.facebook.com",
        },
        "description": "Social media profile URLs displayed in the footer (instagram, twitter, facebook).",
    },
    {
        "key": "about_me_photo_url",
        "label": "About Me Photo URL",
        "type": "users",
        "value_type": "string",
        "value": "https://picsum.photos/id/125/1200/800.jpg",
        "description": "Profile image URL displayed on the About Me page.",
    },
    {
        "key": "about_me_text_en",
        "label": "About Me Text (English)",
        "type": "users",
        "value_type": "string",
        "value": (
            "Hi, and welcome! I'm a photographer who loves telling the stories of real people: "
            "the nervous laugh before the ceremony, the candles on the cake, the hug nobody planned.\n"
            "My interest in photography started with an old family camera and a lot of wasted film. "
            "Over time that hobby became my job, and today I photograph weddings, birthdays and family sessions.\n"
            "I like to work in a calm and natural way, with simple directions and plenty of room for you to be yourselves. "
            "My goal is that you enjoy the day, and that the photos take you back to it every time you see them.\n"
            "If you have an idea in mind, or just want to know more, send me a message from the contact page. "
            "I'd love to hear from you."
        ),
        "description": "English biography shown on the About Me page (use line breaks for paragraphs).",
    },
    {
        "key": "about_me_text_es",
        "label": "About Me Text (Spanish)",
        "type": "users",
        "value_type": "string",
        "value": (
            "¡Hola, bienvenidos! Soy un fotógrafo y me apasiona contar las historias de personas reales: "
            "esa risa nerviosa antes de la ceremonia, las velas en el pastel, un abrazo que nadie tenía planeado.\n"
            "Mi interés por la fotografía comenzó con una vieja cámara familiar y muchos rollos de película desperdiciados. "
            "Con el tiempo, esa afición se convirtió en mi profesión; hoy en día, fotografío bodas, cumpleaños y sesiones familiares.\n"
            "Me gusta trabajar de forma tranquila y natural, dando indicaciones sencillas y dejando espacio suficiente para que sean ustedes mismos. "
            "Mi objetivo es que disfruten del día y que, cada vez que vean las fotos, puedan volver a revivirlo.\n"
            "Si tienen alguna idea en mente, o simplemente quieren saber más, envíenme un mensaje a través de la página de contacto. "
            "¡Me encantaría saber de ustedes!"
        ),
        "description": "Spanish biography shown on the About Me page (use line breaks for paragraphs).",
    },
]


def seed_user_profile_settings(apps, schema_editor):
    AppSetting = apps.get_model("app_settings", "AppSetting")
    for item in USER_PROFILE_SETTINGS:
        AppSetting.objects.get_or_create(key=item["key"], defaults=item)


def unseed_user_profile_settings(apps, schema_editor):
    AppSetting = apps.get_model("app_settings", "AppSetting")
    keys = [item["key"] for item in USER_PROFILE_SETTINGS]
    AppSetting.objects.filter(key__in=keys).delete()


class Migration(migrations.Migration):

    dependencies = [
        ("app_settings", "0002_seed_default_settings"),
    ]

    operations = [
        migrations.RunPython(
            seed_user_profile_settings,
            unseed_user_profile_settings,
        ),
    ]
