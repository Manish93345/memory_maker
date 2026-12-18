# Memory Maker --- Project Blueprint

Version 1.0 \| Research snapshot: 15 December 2026

## Purpose

Single source of truth for the Memory Maker HD Videography business
platform. Update requirements and decisions before changing code.

## Status labels

-   CONFIRMED: explicitly agreed in project discussions or visible
    implementation.
-   PROPOSED: recommended, awaiting owner approval.
-   OPEN: must be answered before the affected feature ships.
-   DEFERRED: intentionally postponed.
-   VERIFY: re-check provider terms, legal rules, limits or repository
    state.

## Index

1.  Product vision and business model
2.  End-to-end business workflows
3.  Functional requirements
4.  Roles and permissions
5.  Technology and architecture
6.  Database and data model
7.  API and integrations
8.  Hosting, deployment and migration
9.  Security, privacy and retention
10. Payments, invoices and finance
11. Testing and acceptance
12. Operations, backup and maintenance
13. Roadmap
14. Decision log and open questions
15. Risk register
16. References

## Known project facts

-   Existing quotation website is deployed; preserve its behaviour and
    deployment.
-   Immediate priority is customer Photo Selection.
-   Example gallery: around 2,000 wedding photographs; customer may
    select around 230--250. These are examples, not fixed limits.
-   Customer access is intended through a link and access code.
-   Original photographs currently live in Google Drive.
-   Existing local stack: Next.js App Router, TypeScript, Tailwind CSS;
    Django + DRF; PostgreSQL; Redis/Celery; Pillow; Docker Compose.
-   Local selection and synthetic export workflow have been exercised,
    but this is not production readiness.
-   Thumbnails currently use local MEDIA_ROOT. Durable production
    storage is unresolved.
-   Pilot preference: ₹0 where feasible, no card, no autopay, no
    recurring billing without explicit approval.
-   Domain purchase is planned after Photo Selection works correctly; an
    owner-controlled server is a later phase.
-   Booking volume is irregular.

## Important boundaries

-   Free pilot does not mean unlimited storage, guaranteed uptime or
    permanent free service.
-   Do not place real customer photos on an unapproved provider.
-   Google Drive thumbnailLink is short-lived and not intended as a
    direct web-app URL.
-   No provider is approved until commercial-use terms, card
    requirements, persistence, sleep, quotas, billing and data export
    are checked.
-   Tax/legal conclusions require a qualified Indian CA/legal
    professional.

## Change control

1.  Record business reason.
2.  Update requirement and workflow.
3.  Check data/security/payment/deployment impact.
4.  Record decision in document 14.
5.  Define acceptance criteria.
6.  Implement smallest complete increment.
7.  Run only tests that prove criteria or protect a high-risk path.
8.  Update documentation when reality changes.

## Overall definition of success

A customer can enquire, receive a quotation, confirm a booking, pay
according to agreed milestones, attend the shoot, securely access
photos, select them, review an album proof, request revisions, approve
the final album, receive deliverables and get clear payment/invoice
records. The studio can manage this without scattered spreadsheets and
manual folder copying.
