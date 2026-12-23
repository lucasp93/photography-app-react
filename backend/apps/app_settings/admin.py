from django.contrib import admin

from .models import AppSetting


@admin.register(AppSetting)
class AppSettingAdmin(admin.ModelAdmin):
    list_display = ("key", "label", "type", "value_type", "updated_at")
    list_filter = ("type", "value_type")
    search_fields = ("key", "label", "description")
