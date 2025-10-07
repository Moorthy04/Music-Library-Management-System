from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers
from .models import User, ArtistRequest

class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    username_field = User.USERNAME_FIELD 

    @classmethod
    def get_token(cls, user):
        token = super().get_token(user)
        token['username'] = user.username
        token['role'] = user.role
        return token

    def validate(self, attrs):
        username_or_email = attrs.get("username")
        password = attrs.get("password")

        user = None
        try:
            if "@" in username_or_email:
                user = User.objects.get(email=username_or_email)
            else:
                user = User.objects.get(username=username_or_email)
        except User.DoesNotExist:
            raise serializers.ValidationError("Invalid username/email or password")

        if not user.check_password(password):
            raise serializers.ValidationError("Invalid username/email or password")

        if not user.is_active:
            raise serializers.ValidationError("This account is inactive")

        data = super().validate({"username": user.username, "password": password})

        data["username"] = user.username
        data["role"] = user.role
        data["user_id"] = user.id

        return data

class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True, required=True, validators=[validate_password]
    )
    confirm_password = serializers.CharField(write_only=True, required=True)

    class Meta:
        model = User
        fields = ("username", "email", "password", "confirm_password", "role")

    def validate(self, attrs):
        if attrs["password"] != attrs["confirm_password"]:
            raise serializers.ValidationError(
                {"password": "Password fields didn't match."}
            )
        return attrs

    def create(self, validated_data):
        desired_role = validated_data.get("role", "user")
        # If user requests artist at registration, create as 'user' and file an ArtistRequest
        actual_role = "user" if desired_role == "artist" else desired_role
        user = User.objects.create_user(
            username=validated_data["username"].capitalize(),
            email=validated_data["email"].lower(),
            role=actual_role,
            password=validated_data["password"]
        )
        user.set_password(validated_data["password"])
        user.save()

        if desired_role == "artist":
            ArtistRequest.objects.create(user=user, status="pending")

        return user


class ArtistRequestSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source="user.username", read_only=True)
    email = serializers.EmailField(source="user.email", read_only=True)

    class Meta:
        model = ArtistRequest
        fields = ("id", "user", "username", "email", "status", "reason", "created_at", "updated_at")
        read_only_fields = ("user", "created_at", "updated_at")

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("id", "username", "email", "role", "first_name", "last_name")