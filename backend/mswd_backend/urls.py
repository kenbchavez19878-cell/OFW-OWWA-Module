from django.contrib import admin
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from core_profiles.views import (
    OFWRegistrationViewSet,
    OWWAOfficerProfileViewSet,
    UserSettingsViewSet,
    LoginView,
)


def home_redirect(request):
    from django.shortcuts import redirect
    return redirect('/admin/')


router = DefaultRouter()
router.register(r'ofw-registrations', OFWRegistrationViewSet)
router.register(r'officer-profiles', OWWAOfficerProfileViewSet)
router.register(r'user-settings', UserSettingsViewSet)

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/login/', LoginView.as_view(), name='login'),
    path('api/', include(router.urls)),
    path('api/auth/', include('dj_rest_auth.urls')),
    path('', home_redirect, name='home'),
]
