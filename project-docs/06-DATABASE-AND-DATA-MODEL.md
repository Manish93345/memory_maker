# 06 --- Database and Data Model

## Rules

-   PostgreSQL is source of truth for business metadata/workflow.
-   Media bytes live in storage, not database.
-   UUID internal IDs; separate human-readable quote/invoice numbers.
-   UTC timestamps, local display timezone.
-   Money uses integer paise or fixed-precision decimal, never float.
-   Important records have created/updated/status history.
-   Financial records/audit events are corrected by reversal/new
    records, not silent deletion.

## Core entities

**Customer:** name, phone, email, contact preference, status. **Lead:**
customer, source, event type/date, venue, requirements, status, owner,
follow-up. **Service/Package:** configurable name, description,
deliverables, price and version. **Quotation:** number, customer,
revision, dates, status, totals, tax fields, terms snapshot, acceptance
and PDF key. **QuotationItem:** description/price/tax snapshot and line
total. **Booking/Project:** project code, customer, accepted quote,
event, venue, package snapshot, status, team and delivery target.
**PaymentSchedule:** project, milestone, amount due, due date, status.
**PaymentAttempt/Transaction:** provider IDs, amount/currency,
status/method, timestamps and idempotency key. **FinancialLedgerEntry:**
append-only payment/refund/adjustment entry and reversal link.
**Invoice/Receipt:** number, financial year, type, supplier/customer
snapshot, line items, tax, dates, PDF key. **Gallery:** project, name,
source folder and status. **Photo:** gallery, source provider/file ID,
filename, MIME, size, checksum, dimensions, capture time, thumbnail
key/status. **SelectionSession:** project/gallery, token hash,
access-code hash, limit, expiry, submission and lock status.
**SelectionItem:** session/photo, selected timestamp; unique(session,
photo). **ExportJob/Item:** session, destination, status, item status,
checksum, retries and idempotency key.
**Album/Version/Page/Comment/Approval:** layout versions, page order,
comments and approval tied to exact immutable proof version.
**ConsentRecord:** purpose, notice version, affirmative action,
timestamp and withdrawal. **AuditEvent:** actor, action, target,
timestamp, correlation ID and safe metadata.

## Integrity constraints

-   Accepted quote version is preserved.
-   Quote/invoice numbers unique per series/financial year.
-   Payment webhook event ID unique per provider.
-   One selection row per session/photo.
-   Submitted session immutable unless authorised audited reopen.
-   Album approval references exact proof version.
-   Export idempotent.
-   Every customer-facing query is session/project scoped.
-   Deletion follows retention/legal hold policy.

## Indexes

Lead status/follow-up; project event date/status; gallery project; photo
gallery/order; unique selection session/photo; export status/time;
payment provider IDs/status; invoice number/year.

## Migration rules

Commit migrations with dependent code. Back up before destructive
changes. Prefer additive migrations and batched backfills. SQLite backup
is not a PostgreSQL backup. Test restore.
