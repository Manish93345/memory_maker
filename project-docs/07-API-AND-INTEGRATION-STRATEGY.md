# 07 --- API and Integration Strategy

## API conventions

-   Introduce `/api/v1/` only with compatibility plan; do not break
    existing routes casually.
-   JSON, consistent field validation errors, pagination and explicit
    status codes.
-   Idempotency keys for payments/exports.
-   No secrets/raw tokens in responses or logs.
-   Backend permission checks on every read/write.

## Current known Photo Selection route shapes

-   `GET /api/galleries/{gallery_id}/photos/`
-   `POST /api/selections/` --- admin creates session
-   `GET /api/selections/{session_id}/`
-   `GET/POST /api/selections/{session_id}/photos/`
-   `DELETE /api/selections/{session_id}/photos/{photo_id}/`
-   `POST /api/selections/{session_id}/submit/`
-   `POST /api/selections/{session_id}/export/` --- admin-only
-   `POST /api/selections/exports/{export_id}/execute/` --- admin-only
-   `GET /api/selections/exports/{export_id}/`

These are observed route shapes, not a claim that every route is final.
Verify against repository before changing contracts.

## Google Drive

Use API to list source files, read metadata, download original bytes and
copy selected originals. Use least-privilege scopes. Keep OAuth
secret/refresh token outside Git/browser. Handle revoked credentials and
429/5xx with bounded backoff. Verify size/checksum where feasible. Keep
Drive IDs as source references. Do not rely on thumbnailLink as
permanent web URL.

## Payment gateway (future)

Provider adapter isolates Razorpay/other gateway. Backend creates order.
Verify checkout signature and webhook signature server-side. Deduplicate
event IDs. Reconcile asynchronous state; redirect alone is not proof.
Never store PAN/CVV/bank passwords. Separate customer payment amount,
gateway fee and settlement amount.

## Notifications

Potential channels: email for formal docs; WhatsApp Business for
convenience/reminders; SMS for OTP/critical alerts. Track consent,
preference, template version and delivery status. Avoid sending gallery
links to an incorrect number or repeated marketing without consent.

## Webhook security

Verify cryptographic signature, reject malformed/oversized payloads,
persist event ID, process idempotently, log safe metadata and reconcile
missed events.
