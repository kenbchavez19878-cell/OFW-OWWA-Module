from django.contrib import admin
from django.contrib.auth.models import Group
from rest_framework.authtoken.models import TokenProxy
from allauth.account.models import EmailAddress
from allauth.socialaccount.models import SocialAccount, SocialApp, SocialToken

from .models import OFWRegistration, OWWAOfficerProfile, UserSettings

# Unregister unnecessary models from admin to keep it clean
admin.site.unregister(Group)
admin.site.unregister(TokenProxy)
admin.site.unregister(EmailAddress)
admin.site.unregister(SocialAccount)
admin.site.unregister(SocialApp)
admin.site.unregister(SocialToken)

@admin.register(OFWRegistration)
class OFWRegistrationAdmin(admin.ModelAdmin):
    list_display = ('client_id', 'worker_type', 'country_of_deployment', 'owwa_membership_status', 'emergency_contact_name')
    search_fields = ('client_id', 'emergency_contact_name', 'occupation_position', 'first_name', 'last_name')
    list_filter = ('worker_type', 'country_of_deployment', 'owwa_membership_status')

@admin.register(OWWAOfficerProfile)
class OWWAOfficerProfileAdmin(admin.ModelAdmin):
    list_display = ('client_id', 'first_name', 'last_name', 'role_position', 'specialty_focus_area', 'assigned_region', 'assigned_province', 'assigned_city', 'employment_status', 'start_date')
    search_fields = ('client_id', 'first_name', 'last_name', 'email', 'assigned_city', 'assigned_province', 'assigned_region')
    list_filter = ('role_position', 'specialty_focus_area', 'employment_status', 'assigned_region')
    fieldsets = (
        ('Identification', {
            'fields': ('client_id', 'first_name', 'last_name'),
            'description': 'Client ID is the unique identifier. First and Last Name are shown in the officer table and profile view.',
        }),
        ('Personal Information', {
            'fields': ('email', 'office_phone', 'mobile_phone'),
            'description': 'Contact details of the officer.',
        }),
        ('Position Details', {
            'fields': ('role_position', 'specialty_focus_area', 'employment_status', 'start_date'),
        }),
        ('Assignment Details', {
            'fields': ('assigned_region', 'assigned_province', 'assigned_city'),
        }),
        ('Office & Notes', {
            'fields': ('office_address', 'additional_information'),
        }),
    )

@admin.register(UserSettings)
class UserSettingsAdmin(admin.ModelAdmin):
    list_display  = ('user', 'full_name', 'position', 'theme', 'language', 'two_factor_enabled', 'updated_at')
    search_fields = ('user__username', 'full_name', 'email', 'position')
    list_filter   = ('theme', 'language', 'two_factor_enabled', 'data_retention')
    readonly_fields = ('updated_at',)

