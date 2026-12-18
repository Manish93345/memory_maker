
import hashlib
import secrets

from django.db import migrations, models


def backfill_access_token_hashes(apps, schema_editor):
    SelectionSession = apps.get_model("selections", "SelectionSession")
    database = schema_editor.connection.alias

    sessions = (
        SelectionSession.objects.using(database)
        .filter(access_token_hash__isnull=True)
    )

    for session in sessions.iterator():
        random_token = secrets.token_urlsafe(32)
        token_hash = hashlib.sha256(
            random_token.encode("utf-8")
        ).hexdigest()

        session.access_token_hash = token_hash
        session.save(
            using=database,
            update_fields=["access_token_hash"],
        )


class Migration(migrations.Migration):

    dependencies = [
        ("selections", "0002_selectionsession_access_token_hash_and_more"),
    ]

    operations = [
        migrations.RunPython(
            backfill_access_token_hashes,
            reverse_code=migrations.RunPython.noop,
        ),
        migrations.AlterField(
            model_name="selectionsession",
            name="access_token_hash",
            field=models.CharField(
                max_length=64,
                unique=True,
            ),
        ),
    ]
