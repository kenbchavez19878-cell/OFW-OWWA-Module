from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework import status, viewsets
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import authenticate, update_session_auth_hash
from .models import OFWRegistration, OWWAOfficerProfile, UserSettings
from .serializers import (
    OFWRegistrationSerializer,
    OWWAOfficerProfileSerializer,
    LoginSerializer,
    UserSerializer,
    UserSettingsSerializer,
)


class LoginView(APIView):
    """
    POST /api/login/
    Body: { "username": "...", "password": "..." }
    Returns JWT access + refresh tokens.
    """
    authentication_classes = ()
    permission_classes = ()

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = authenticate(
            request,
            username=serializer.validated_data["username"],
            password=serializer.validated_data["password"],
        )

        if user is None:
            return Response(
                {"detail": "Invalid username or password."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if not user.is_active:
            return Response(
                {"detail": "User account is inactive."},
                status=status.HTTP_403_FORBIDDEN,
            )

        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": UserSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )


class OFWRegistrationViewSet(viewsets.ModelViewSet):
    queryset = OFWRegistration.objects.all().order_by("-client_id")
    serializer_class = OFWRegistrationSerializer


class OWWAOfficerProfileViewSet(viewsets.ModelViewSet):
    queryset = OWWAOfficerProfile.objects.all().order_by("client_id")
    serializer_class = OWWAOfficerProfileSerializer


class UserSettingsViewSet(viewsets.ModelViewSet):
    """
    Standard CRUD plus /me/* sub-routes for the authenticated user's settings.
    """
    queryset = UserSettings.objects.all()
    serializer_class = UserSettingsSerializer

    # ── helpers ──────────────────────────────────────────────────────────

    def _get_or_create_settings(self, request):
        """Return (settings_obj, created) for the requesting user."""
        return UserSettings.objects.get_or_create(user=request.user)

    def _ok(self, obj):
        return Response(UserSettingsSerializer(obj).data)

    # ── GET /api/user-settings/me/ ────────────────────────────────────────

    @action(detail=False, methods=["get", "put"], url_path="me",
            permission_classes=[IsAuthenticated])
    def me(self, request):
        settings, _ = self._get_or_create_settings(request)
        if request.method == "PUT":
            s = UserSettingsSerializer(settings, data=request.data, partial=True)
            s.is_valid(raise_exception=True)
            s.save()
            return self._ok(s.instance)
        return self._ok(settings)

    # ── PUT /api/user-settings/me/profile/ ───────────────────────────────

    @action(detail=False, methods=["put"], url_path="me/profile",
            permission_classes=[IsAuthenticated])
    def me_profile(self, request):
        settings, _ = self._get_or_create_settings(request)
        fields = ["full_name", "email", "phone", "department", "position", "address", "bio"]
        for f in fields:
            if f in request.data:
                setattr(settings, f, request.data[f])
        settings.save(update_fields=fields)
        return self._ok(settings)

    # ── PUT /api/user-settings/me/security/ ──────────────────────────────

    @action(detail=False, methods=["put"], url_path="me/security",
            permission_classes=[IsAuthenticated])
    def me_security(self, request):
        settings, _ = self._get_or_create_settings(request)
        if "two_factor_enabled" in request.data:
            settings.two_factor_enabled = request.data["two_factor_enabled"]
        if "session_timeout" in request.data:
            settings.session_timeout = request.data["session_timeout"]
        settings.save()
        return self._ok(settings)

    # ── PUT /api/user-settings/me/password/ ──────────────────────────────

    @action(detail=False, methods=["put"], url_path="me/password",
            permission_classes=[IsAuthenticated])
    def me_password(self, request):
        user = request.user
        current = request.data.get("current_password", "")
        new_pw = request.data.get("new_password", "")

        if not user.check_password(current):
            return Response(
                {"detail": "Current password is incorrect."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if len(new_pw) < 8:
            return Response(
                {"detail": "New password must be at least 8 characters."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        user.set_password(new_pw)
        user.save()
        update_session_auth_hash(request, user)
        return Response({"detail": "Password changed successfully."})

    # ── PUT /api/user-settings/me/notifications/ ─────────────────────────

    @action(detail=False, methods=["put"], url_path="me/notifications",
            permission_classes=[IsAuthenticated])
    def me_notifications(self, request):
        settings, _ = self._get_or_create_settings(request)
        fields = [
            "email_notifications", "push_notifications", "sms_notifications",
            "new_clients", "program_updates", "system_maintenance",
            "emergency_requests", "weekly_reports", "monthly_reports",
        ]
        for f in fields:
            if f in request.data:
                setattr(settings, f, request.data[f])
        settings.save()
        return self._ok(settings)

    # ── PUT /api/user-settings/me/preferences/ ───────────────────────────

    @action(detail=False, methods=["put"], url_path="me/preferences",
            permission_classes=[IsAuthenticated])
    def me_preferences(self, request):
        settings, _ = self._get_or_create_settings(request)
        fields = ["theme", "language", "timezone", "date_format",
                  "items_per_page", "default_dashboard"]
        for f in fields:
            if f in request.data:
                setattr(settings, f, request.data[f])
        settings.save()
        return self._ok(settings)

    # ── PUT /api/user-settings/me/privacy/ ───────────────────────────────

    @action(detail=False, methods=["put"], url_path="me/privacy",
            permission_classes=[IsAuthenticated])
    def me_privacy(self, request):
        settings, _ = self._get_or_create_settings(request)
        fields = ["allow_analytics", "share_for_research",
                  "enable_session_logging", "data_retention", "show_activity_status"]
        for f in fields:
            if f in request.data:
                setattr(settings, f, request.data[f])
        settings.save()
        return self._ok(settings)

    # ── GET /api/user-settings/me/password-history/ ──────────────────────

    @action(detail=False, methods=["get"], url_path="me/password-history",
            permission_classes=[IsAuthenticated])
    def me_password_history(self, request):
        # Placeholder — returns last updated timestamp for now
        settings, _ = self._get_or_create_settings(request)
        return Response({
            "last_updated": settings.updated_at,
            "history": [],
        })
