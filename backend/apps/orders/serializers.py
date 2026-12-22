from rest_framework import serializers
from phonenumber_field.serializerfields import PhoneNumberField
from ..orders.models import Order
from ..photos.serializers import PhotoSerializer
from ..photos.models import Photo


class OrderSerializer(serializers.ModelSerializer):
    client_contact = PhoneNumberField()
    order_number = serializers.CharField(required=False)
    photos = PhotoSerializer(many=True, read_only=True)
    photo_ids = serializers.PrimaryKeyRelatedField(
        source="photos",
        many=True,
        queryset=Photo.objects.all(),
        write_only=True,
        required=False,
    )

    status = serializers.ChoiceField(
        choices=Order.STATUS_CHOISES,
        required=False,
        default="pending",
        error_messages={
            "invalid_choice": f"Invalid status. Must be one of: {Order.STATUS_CHOISES}"
        },
    )
    discount_code = serializers.SerializerMethodField()
    discount_percentage = serializers.SerializerMethodField()

    def get_discount_code(self, obj) -> str | None:
        return obj.discount.code if obj.discount_id and obj.discount else None

    def get_discount_percentage(self, obj) -> int | None:
        return obj.discount.percentage if obj.discount_id and obj.discount else None

    def validate_order_number(self, value):
        if not str(value).startswith("ORD-"):
            raise serializers.ValidationError("order_number must start with 'ORD-'.")
        return value

    class Meta:
        model = Order
        fields = [
            "id",
            "user",
            "discount",
            "discount_code",
            "discount_percentage",
            "order_number",
            "client_name",
            "client_email",
            "client_contact",
            "price",
            "photos",
            "photo_ids",
            "status",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "user",
            "discount",
            "discount_code",
            "discount_percentage",
            "created_at",
            "updated_at",
        ]
