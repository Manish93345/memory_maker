# 04 --- User Roles and Permissions

## Roles

**Owner/Super Admin:** full business configuration, staff/roles, all
projects/finance/reports, retention and integrations; approves
exceptional reopen/refund/deletion.

**Studio Admin/Operations:** leads, quotes, bookings, galleries,
sessions, export monitoring, album workflow and customer communication.
Owner-only settings remain restricted.

**Photographer/Shoot Team:** assigned event details, shot list, shoot
completion and ingestion status. No unrelated finance/customer access by
default.

**Editor/Album Designer:** assigned assets, approved selections, edited
assets, proofs and revisions. No payment data unless authorised.

**Customer:** own quote/booking, own gallery/session, own selection, own
album proof/comments/approval, own invoice/receipt. No access to other
customers or Drive folders.

**Finance Operator (optional):** payment records/reconciliation and
authorised invoices; no photo selection/album editing.

## Permission principles

-   Deny by default.
-   Enforce permissions in backend APIs, not only UI.
-   Scope customer queries to authenticated session/project.
-   Separate admin and customer auth.
-   Revoke credentials promptly.
-   Audit role changes, exports, session reopen, refunds, deletion and
    approvals.
-   Unique staff accounts; MFA for admin where practical.

## High-level matrix

  --------------------------------------------------------------------------------------------------
  Capability        Owner        Admin        Photographer   Designer   Customer          Finance
  ----------------- ------------ ------------ -------------- ---------- ----------------- ----------
  Users/roles       Full         Limited      No             No         No                No

  Leads/quotes      Full         Yes          No             No         Own view          No

  Projects          Full         Yes          Assigned       Assigned   Own view          Limited

  Create            Yes          Yes          No             No         No                No
  gallery/session                                                                         

  Select photos     Admin        Admin        No             No         Own session       No
                    support      support                                                  

  Submit selection  No           No           No             No         Own session       No

  Export originals  Yes          Yes          No             No         No                No

  Album proof       Full         Yes          No             Assigned   Comment/approve   No

  Payments          Full         Limited      No             No         Own view/pay      Yes

  Invoice           Full         Authorised   No             No         Own view          Yes

  Delete data       Controlled   Request      No             No         Request           No
  --------------------------------------------------------------------------------------------------
