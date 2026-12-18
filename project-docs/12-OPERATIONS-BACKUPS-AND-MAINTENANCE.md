# 12 --- Operations, Backups and Maintenance

## Operations dashboard

New enquiries, upcoming events, quotes awaiting response, payments due,
galleries processing/failed, customers pending selection, failed
exports, album proofs awaiting feedback and deliveries due.

## PostgreSQL backup

Use scheduled `pg_dump` or provider backup. Encrypt and store separately
from DB host. Define retention. Periodically restore to a separate DB
and verify app access/row counts. Back up before migrations.

## Original media backup

Google Drive is current source but a single Drive copy is not a complete
backup strategy. Define independent second copy for high-value
originals. Verify file counts/checksums. Maintain manifest mapping
project/photo/source ID/checksum. Do not erase camera cards/temp copies
until backup policy is satisfied.

## Derived media

Use object storage versioning/backup where affordable. Keep manifest of
object keys/source relations. Thumbnails can be rebuilt only if
originals remain accessible. Preserve final approved album proof and
print-ready files.

## Recovery objectives

Owner approves RPO (maximum acceptable data loss) and RTO (maximum
restore time). Suggested initial target to validate: 24-hour RPO for
business metadata and one business day RTO. Irreplaceable originals need
a stricter independent-copy policy.

## Monitoring

Application health, DB/storage quota, failed jobs, Drive auth/quota,
payment webhook failures, SSL/domain expiry, backup result and repeated
login failures. Never log raw tokens/passwords/payment secrets/private
photo URLs.

## Maintenance

Planned dependency/security updates; review admin accounts; rotate
compromised credentials; review storage/cost; test restore after
infrastructure changes; review retention/privacy when law or provider
terms change.
