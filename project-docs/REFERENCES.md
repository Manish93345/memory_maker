# References and Research Notes

Research snapshot: 15 December 2026. Provider plans, pricing, law and
commencement dates can change; re-check before deployment.

## Technical

1.  Next.js deployment:
    https://nextjs.org/docs/app/getting-started/deploying Supports
    Node.js server, Docker and static export; static export has limited
    feature support.
2.  Next.js production checklist:
    https://nextjs.org/docs/app/guides/production-checklist
3.  Next.js self-hosting:
    https://nextjs.org/docs/pages/guides/self-hosting Recommends reverse
    proxy for self-hosting.
4.  Django 6.1 deployment checklist:
    https://docs.djangoproject.com/en/6.1/howto/deployment/checklist/
    Includes `check --deploy`, secret handling, DEBUG, ALLOWED_HOSTS,
    HTTPS, backups, media and production server guidance.
5.  Django security:
    https://docs.djangoproject.com/en/6.1/topics/security/
6.  PostgreSQL backup/restore:
    https://www.postgresql.org/docs/current/backup.html

## Google Drive

7.  Drive API quotas:
    https://developers.google.com/workspace/drive/api/guides/quotas
8.  Download/export:
    https://developers.google.com/workspace/drive/api/guides/manage-downloads
9.  File metadata/thumbnails:
    https://developers.google.com/workspace/drive/api/guides/file-metadata
10. Files resource:
    https://developers.google.com/workspace/drive/api/reference/rest/v3/files
    `thumbnailLink` is short-lived (typically hours) and not intended as
    a direct web-app URL.

## India finance and privacy

11. CBIC GST invoice rules:
    https://cbic-gst.gov.in/gst-invoice-rules.html
12. DPDP Act 2023 (MeitY/Gazette):
    https://www.meity.gov.in/static/uploads/2024/06/2bf1f0e9f04e6fb4f8fef35e82c42aa5.pdf
13. DPDP Rules 2025 (MeitY):
    https://www.meity.gov.in/documents/act-and-policies/digital-personal-data-protection-rules-2025-gDOxUjMtQWa
    Commencement is phased; verify provisions in force at launch.
14. Razorpay pricing: https://razorpay.com/pricing/ Candidate only;
    verify current offer, fees, GST, KYC and settlement terms.

## Interpretation

Technical docs support framework capabilities and controls; they do not
prove a particular free plan is commercially suitable. Gateway pricing
is not total cost of accepting payments. Tax requirements depend on
actual registration and transactions. Privacy docs are a design
baseline, not legal advice. No hosting provider is approved in this
blueprint.
