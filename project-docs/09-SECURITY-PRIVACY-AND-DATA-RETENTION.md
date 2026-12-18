# 09 --- Security, Privacy and Data Retention

## Data categories

Contact, event, financial, media, access/session and consent records.
Wedding photos can be highly personal; treat galleries as private by
default.

## Privacy principles

Collect only necessary data for defined purpose. Provide clear privacy
notice. Separate service delivery from optional portfolio/social
publication consent. Payment does not imply marketing permission.
Provide contact route for access/correction/deletion requests as
applicable. Define retention. Restrict staff access. Review DPDP
Act/Rules commencement and obligations with qualified counsel.

## Customer gallery controls

-   High-entropy session token; store only token hash.
-   Hash access code; never plaintext.
-   Rate-limit failed attempts.
-   Expiry and revocation.
-   Secure HttpOnly SameSite cookies over HTTPS.
-   Do not leak token in analytics/referrer/error logs.
-   Scope every API request to authenticated session/project.
-   Prevent IDOR by checking permissions for every photo/export.
-   Private originals never public bucket.
-   Admin can revoke access immediately.

## Admin security

Unique staff accounts, strong passwords, MFA where practical, least
privilege, session revocation, audit privileged actions. Protect
SECRET_KEY, DB credentials, Drive OAuth secrets and gateway secrets. Use
environment/secret manager, never Git. Production DEBUG=False, valid
ALLOWED_HOSTS, HTTPS, secure cookies, CSRF configuration and
`manage.py check --deploy`. Do not run Django runserver in production.
Keep DB/cache private. Patch dependencies and OS.

## Media security

Validate file type/size, store uploads outside executable web root, use
random object keys, short-lived signed URLs/authenticated proxy, no
permanent public photo URLs. Separate original, edited, preview and
print-ready assets. Customer selection must never modify original bytes.

## Retention policy --- owner approval required

  -----------------------------------------------------------------------
  Data                                Suggested policy shape
  ----------------------------------- -----------------------------------
  Unconverted enquiries               Delete/anonymise after approved
                                      inactive period

  Active project records              While project active

  Financial records                   CA-confirmed legal/accounting
                                      period

  Original photos                     Contract-defined archive period

  Customer gallery access             Expire after selection/delivery
                                      window

  Thumbnails/previews                 Remove when no longer needed under
                                      archive policy

  Album proofs                        Retain final approved proof and
                                      required history

  Security logs                       Limited security-relevant period

  Marketing consent                   Retain evidence while relied upon;
                                      honour withdrawal
  -----------------------------------------------------------------------

Do not implement automatic deletion until owner approves periods and
recovery/legal-hold process.

## Incident response

Revoke sessions/links, disable compromised credentials, preserve logs,
identify affected data, notify owner, seek legal advice on notification
duties, rotate secrets, restore safe service and document prevention.
