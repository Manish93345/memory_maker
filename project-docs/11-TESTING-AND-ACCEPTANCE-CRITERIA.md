# 11 --- Testing and Acceptance Criteria

## Philosophy

Every test must prove a requirement or protect a high-risk path. Do not
repeat the same test without reason.

## Photo Selection acceptance

**Access:** valid link/code opens only assigned session;
invalid/expired/revoked access rejected; failed attempts rate-limited.
**Gallery:** correct photos; pagination beyond first page; thumbnail
failure does not expose originals; mobile usability; changing IDs cannot
access another gallery. **Selection:** select/deselect count;
server-enforced limit including concurrent requests; duplicate selection
prevented; refresh preserves state; explicit submit; lock; audited
authorised reopen. **Export:** only approved selection exported; correct
folder; retry no duplicates; failures visible/retryable;
filename/content/checksum verified where feasible; source unchanged.
**Safety:** no real customer photos on unapproved pilot; no
secrets/tokens/backups/media in Git; DB backup restore proven before
production; rollback to known-good release.

## Minimal layers

-   Unit: selection limit, token validation, money calculations and
    state transitions.
-   API: permissions, pagination, submit/lock and export status.
-   One end-to-end flow: access → browse → select → submit → admin
    export.
-   One representative mobile and desktop browser check.
-   Deployment smoke: health, DB, thumbnail and background-job path.

Do not test every combination at every commit. Test changed code and
high-risk paths.

## Definition of Done

Requirement implemented; acceptance criteria pass; errors handled;
backend permissions enforced; persistence/recovery understood; docs
updated; no critical known defect; owner approves customer workflow.

## Release blockers

Cross-customer photo access, bypassable limit, silent
submitted-selection mutation, duplicate/missing export without visible
error, modified/lost originals, exposed secrets, unrecoverable data, or
hosting terms that prohibit commercial use.
