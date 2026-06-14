# -*- coding: utf-8 -*-
# This migration copies data from the legacy core_profiles_ofwfullprofile table
# into core_profiles_ofwregistration. On a fresh database the source table does
# not exist, so we skip it silently.
from django.db import migrations


def forwards_func(apps, schema_editor):
    from django.db import connection
    with connection.cursor() as cursor:
        # Check whether the legacy table exists before attempting the copy.
        cursor.execute("""
            SELECT EXISTS (
                SELECT 1 FROM information_schema.tables
                WHERE table_schema = 'public'
                AND   table_name   = 'core_profiles_ofwfullprofile'
            );
        """)
        exists = cursor.fetchone()[0]

    if not exists:
        # Fresh database — nothing to migrate.
        return

    # --- Legacy data migration (runs only when upgrading from old DB) ---
    def map_gender(sex):
        if sex == 'F':
            return 'Female'
        elif sex == 'M':
            return 'Male'
        return 'Other'

    def map_relationship(rel):
        if not rel:
            return 'Others'
        r = rel.lower()
        mapping = {'spouse': 'Spouse', 'parent': 'Parent',
                   'sibling': 'Sibling', 'child': 'Child'}
        return mapping.get(r, 'Others')

    OFWRegistration = apps.get_model('core_profiles', 'OFWRegistration')
    db_alias = schema_editor.connection.alias

    with connection.cursor() as cursor:
        cursor.execute("""
            SELECT client_id, first_name, middle_name, last_name, suffix, sex,
                   date_of_birth, place_of_birth, civil_status, nationality,
                   email, contact_number, present_address, province, city,
                   postal_code, worker_type, country_of_deployment,
                   occupation_position, recruitment_agency, date_of_deployment,
                   expected_return, owwa_membership_status, owwa_membership_id,
                   owwa_membership_date, owwa_expiry_date, emergency_contact_name,
                   emergency_relationship, emergency_contact_number,
                   created_at, updated_at, created_by_id, legacy_ofw_reg_id,
                   updated_by_id
            FROM core_profiles_ofwfullprofile
        """)
        rows = cursor.fetchall()

    for row in rows:
        (client_id, first_name, middle_name, last_name, suffix, sex,
         date_of_birth, place_of_birth, civil_status, nationality, email,
         contact_number, present_address, province, city, postal_code,
         worker_type, country_of_deployment, occupation_position,
         recruitment_agency, date_of_deployment, expected_return,
         owwa_membership_status, owwa_membership_id, owwa_membership_date,
         owwa_expiry_date, emergency_contact_name, emergency_relationship,
         emergency_contact_number, created_at, updated_at, created_by_id,
         legacy_ofw_reg_id, updated_by_id) = row

        OFWRegistration.objects.using(db_alias).create(
            client_id=client_id,
            first_name=first_name or "",
            last_name=last_name or "",
            birth_date=date_of_birth,
            gender=map_gender(sex),
            civil_status=civil_status or "",
            nationality=nationality or "Filipino",
            phone_number=contact_number or "",
            email=email or "",
            address=present_address or "",
            worker_type=worker_type or "",
            country_of_deployment=country_of_deployment or "",
            occupation_position=occupation_position or "",
            recruitment_agency=recruitment_agency or "",
            contract_start=date_of_deployment,
            contract_end=expected_return,
            owwa_membership_status=owwa_membership_status or "",
            membership_number=owwa_membership_id or "",
            issue_date=owwa_membership_date,
            validity_date=owwa_expiry_date,
            emergency_contact_name=emergency_contact_name or "",
            relationship=map_relationship(emergency_relationship),
            emergency_contact_number=emergency_contact_number or "",
        )


def reverse_func(apps, schema_editor):
    OFWRegistration = apps.get_model('core_profiles', 'OFWRegistration')
    OFWRegistration.objects.using(schema_editor.connection.alias).all().delete()


class Migration(migrations.Migration):

    dependencies = [
        ('core_profiles', '0016_remove_password_change_history'),
    ]

    operations = [
        migrations.RunPython(forwards_func, reverse_func),
    ]
