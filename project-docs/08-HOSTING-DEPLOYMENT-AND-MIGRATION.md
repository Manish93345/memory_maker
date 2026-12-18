# 08 --- Hosting, Deployment and Migration

## Goals

Preserve existing quotation deployment. Make Photo Selection available
without owner's laptop. Start at lowest practical cost, avoid
card/autopay/recurring billing unless explicitly approved, keep data
persistent/exportable, then move to custom domain and owner-controlled
server after Photo Selection is proven.

## Environments

**Local:** developer machine, synthetic/test photos, Docker
dependencies. **Pilot/staging:** online access; synthetic/consented test
data until terms, persistence, security and restore are checked. Free
sleep/quotas may be accepted for a controlled pilot. **Production:**
custom domain, persistent database/object storage, backups and tested
restore, HTTPS, monitoring, patching and incident response.

## Free-first provider checklist

Verify exact plan permits commercial use; signup does not require card;
no automatic upgrade; sleep/cold start acceptable; DB/media survive
restart/deploy; quotas fit; export/account closure possible;
region/privacy acceptable; worker/scheduled jobs supported or
intentionally redesigned; quota exhaustion behaviour understood. A free
frontend does not make the entire stack free.

## Current local facts

Next.js localhost:3000; Django in Docker host port 8001; PostgreSQL on
host via host.docker.internal; Redis internal to Compose; Celery worker
for exports; Google Drive originals; thumbnails currently local
MEDIA_ROOT; production media persistence unresolved. Django runserver is
not production server. Production secrets, host/CSRF, HTTPS, backups and
monitoring are not hardened.

## Provider-neutral pilot shape

Next.js runtime/static hosting depending on actual feature needs; Django
API on supported Python/Docker service; managed PostgreSQL; persistent
object storage for thumbnails; Redis/worker only if needed; Google Drive
originals. Confirm terms and current plan before provider choice.

## Future own-server shape

Linux VPS or dedicated host: Nginx/TLS, Next.js Node runtime, Django
Gunicorn/ASGI, PostgreSQL only if owner accepts DB operations,
Redis/Celery if needed, monitoring/firewall/SSH keys/patches/backups.
Object storage may remain external. A VPS is not free. Home-hosted
hardware adds power, ISP/static IP, uptime and security
responsibilities.

## Domain

Buy after Photo Selection acceptance, as requested. Domain in owner's
business account; MFA and registrar lock; documented DNS; HTTPS. Decide
subdomain/path layout after reviewing current quotation deployment.

## Deployment gates

A: code acceptance, secrets absent from Git, environment docs. B:
terms/cost verified, persistent DB/media, backup/restore, job behaviour.
C: controlled pilot, mobile/desktop check, expiry/revocation, originals
unchanged, export recovery, owner go-live approval.

## Migration/rollback

Tag known-good release. Backup DB. Export media manifest and verify
counts/checksums. Restore to separate environment. Switch DNS only after
smoke checks. Keep rollback path.
