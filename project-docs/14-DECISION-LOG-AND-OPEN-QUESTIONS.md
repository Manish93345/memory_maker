# 14 --- Decision Log and Open Questions

## Confirmed

-   Preserve existing quotation website.
-   Photo Selection is immediate priority.
-   Customer access by link and code.
-   Configurable selection limit.
-   Original photos currently in Google Drive.
-   Pilot cost ₹0 where feasible; no card/autopay/recurring billing
    without approval.
-   Buy domain after Photo Selection works correctly.
-   Owner-controlled server is a later goal.
-   Avoid unnecessary repetitive testing.

## Proposed

-   Keep Next.js + TypeScript + Tailwind.
-   Keep Django + DRF + PostgreSQL.
-   Modular monolith, not microservices.
-   Provider-neutral object storage for thumbnails.
-   Google Drive originals initially.
-   Offline payment records before gateway.
-   Use `project-docs/` rather than existing ignored `docs/`.

## Open business questions

1.  Legal supplier name/address for invoices?
2.  GST registration and CA-approved tax treatment?
3.  Service categories/packages at launch?
4.  Advance/deposit and due-date policy?
5.  Cancellation/postponement/refund policy?
6.  Selection limit and deadline?
7.  Over-limit/extra-photo pricing?
8.  Included album revision rounds?
9.  Retention period for originals, previews and galleries?
10. Who in studio may access photos?
11. Primary communication channel?
12. Gateway required at launch or offline payments sufficient?
13. Monthly bookings and peak concurrent gallery users?
14. Average original size and annual storage growth?
15. Own server means VPS or physical hardware? Monthly budget after
    pilot?
16. Who maintains server, updates, backups and incidents?

## Open technical questions

-   Which duplicate root app directories are legacy?
-   Which object storage satisfies commercial use, persistence and
    no-card requirements?
-   Which provider supports the whole stack under acceptable terms?
-   Does frontend need Node runtime or can parts be static?
-   Final thumbnail key/version scheme?
-   Export model if free background worker unavailable?
-   Domain/subdomain layout that preserves quotation site?
-   Approved RPO/RTO?

## Decision template

ID / Date / Question / Options / Evidence & constraints / Decision /
Reason / Trade-offs / Owner approval / Review date.
