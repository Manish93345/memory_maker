# 03 --- Functional Requirements

Priority: P0 current Photo Selection launch; P1 core studio operations;
P2 expansion; P3 optional.

## Public website and quotation

-   WEB-01 Preserve existing quotation site behaviour (P0).
-   WEB-02 Responsive services, portfolio, about, contact pages (P1).
-   WEB-03 Enquiry form, validation and spam protection (P1).
-   QUO-01 Configurable packages and quotation items (P1).
-   QUO-02 Unique quote number, revision, expiry and status (P1).
-   QUO-03 Itemised charges, discount and tax fields (P1).
-   QUO-04 Customer accept/reject/revision request (P1).
-   QUO-05 Accepted quote immutable; revision creates version (P1).
-   QUO-06 PDF/shareable quote (P1).

## Customer/project

-   CRM-01 Customer profile and contact preference (P1).
-   CRM-02 Lead source/status/notes/follow-up (P1).
-   CRM-03 Convert accepted quote to booking (P1).
-   PRJ-01 Event/date/venue/package/deliverables/status (P1).
-   PRJ-02 Timeline and checklist (P1).
-   PRJ-03 Staff assignment (P2); PRJ-04 calendar/conflict warnings
    (P2).

## Photo Selection

-   SEL-01 Admin creates session linked to project/gallery (P0).
-   SEL-02 Secure link + access code (P0).
-   SEL-03 Session scoped to intended project/gallery (P0).
-   SEL-04 Paginated thumbnails (P0).
-   SEL-05 Preview/select/deselect (P0).
-   SEL-06 Server-side configurable selection limit (P0).
-   SEL-07 Selected/remaining count (P0).
-   SEL-08 Explicit final submission (P0).
-   SEL-09 Lock after submission; authorised reopen audited (P0).
-   SEL-10 Export selected originals (P0).
-   SEL-11 Per-item export status, retry and duplicate prevention (P0).
-   SEL-12 Resume after refresh/relogin (P0).
-   SEL-13 Expire/revoke session (P0).
-   SEL-14 Clear search/pagination semantics (P1).
-   SEL-15 Mobile usability (P0).
-   SEL-16 Admin progress/submission visibility (P1).

## Album

-   ALB-01 Album from approved selection (P1).
-   ALB-02 Page/spread preview (P1).
-   ALB-03 Layout stored separately from originals (P1).
-   ALB-04 Multiple templates (P2).
-   ALB-05 Page-specific comments (P1).
-   ALB-06 Versioned proof and explicit approval (P1).
-   ALB-07 Revision-round tracking (P1).
-   ALB-08 Print-ready export specifications (P2).

## Finance

-   FIN-01 Payment schedule per booking (P1).
-   FIN-02 Offline payment records and receipt (P1).
-   FIN-03 Gateway with server verification (P2).
-   FIN-04 Append-only payment/refund ledger (P1).
-   FIN-05 Balance and due dates (P1).
-   FIN-06 Receipt generation (P1).
-   FIN-07 Invoice numbering/PDF (P1).
-   FIN-08 Tax fields after CA review (P1).
-   FIN-09 Settlement reconciliation (P2).
-   FIN-10 Refund/credit-note workflow as applicable (P2).

## Admin

-   ADM-01 Dashboard for pending tasks/events (P1).
-   ADM-02 Search customers/projects/bookings (P1).
-   ADM-03 Backend role-based permissions (P1).
-   ADM-04 Audit trail for sensitive actions (P1).
-   ADM-05 Operational reports (P2).
-   ADM-06 Email/WhatsApp templates (P2).
-   ADM-07 Retention/deletion workflow (P1).

## Non-functional requirements

Security, privacy, persistence, portability, mobile-first performance,
accessible controls, pagination, error visibility, tested backups and
recovery. Do not load thousands of full-resolution originals in one
request.
