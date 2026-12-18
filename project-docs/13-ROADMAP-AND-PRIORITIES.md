# 13 --- Roadmap and Priorities

## Phase 0 --- Baseline

Protect quotation deployment; confirm active Django app structure and
Git ignore rules; document local run; keep project-docs as source of
truth. Do not delete duplicate-looking directories without checking
references.

## Phase 1 --- Photo Selection MVP (highest priority)

Finish session lifecycle, gallery, server-side selection limit,
submit/lock, audited reopen, reliable export, persistent thumbnails,
admin visibility and mobile experience. Controlled customer pilot.
**Exit:** customer independently selects and studio retrieves exact
original files selected.

## Phase 2 --- Reliable hosted pilot

Verify commercial-use terms and no-card/no-autopay constraints. Deploy
frontend/backend/DB/storage. HTTPS and secrets. Persistence,
backup/restore, monitoring and job reliability. **Exit:** works without
laptop uptime and recovers from restart/failure.

## Phase 3 --- Business operations

Customer/lead records, booking lifecycle, package catalogue, quotation
versions, payment schedule/offline records, CA-reviewed invoice/receipt
workflow, admin dashboard.

## Phase 4 --- Album viewer and approval

Album from approved selection, page/spread preview, versioned proofs,
page comments, revisions and explicit approval.

## Phase 5 --- Payments and automation

Gateway only if useful, webhook verification/reconciliation,
email/WhatsApp notices, finance reports.

## Phase 6 --- Own-server migration

Select VPS/dedicated hardware by workload/budget; domain/DNS/TLS;
migrate runtime and PostgreSQL; migrate or retain object storage; verify
manifests/checksums; DNS cutover after acceptance; rollback plan.

## Phase 7 --- Advanced (only when justified)

Staff scheduling, PWA/mobile enhancements, assisted album layout,
e-signature, analytics, multi-studio capability, referrals and marketing
automation.

## Priority discipline

P0 Photo Selection and reliable delivery. P1 core studio operations. P2
automation/scale. P3 optional. New idea must be classified before
entering active work.
