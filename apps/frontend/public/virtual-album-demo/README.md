# Memory Maker — Public Virtual Album Demo

Public route: `/virtual-album`

## What visitors see
- The synthetic 26-page print-format PDF opens automatically.
- The sample follows the Memory Maker print format: 18 × 12 in front/back covers and 36 × 12 in inside spreads.
- Inside spreads are split into two 18 × 12 in physical leaves.
- Desktop two-page view, mobile portrait/landscape behaviour, zoom, pinch, page flip and fullscreen are available.
- WhatsApp shares this public demo URL only.

## Custom PDF testing
Visitors may choose a PDF from their own device. It is rendered in that browser only. It is not uploaded, stored or included in the share link. The WhatsApp share button is disabled for custom local PDFs to avoid implying that the file is shared.

## Data and privacy
- The bundled sample is synthetic test data only.
- No customer photographs or real wedding albums are bundled.
- No backend, database or Google Drive connection is used by this public demo.
- This route is a visual feedback demo, not the production private-album publishing workflow.
- Do not add customer PDFs or private photos to `public/`, Git, or this demo asset directory.

## Real album publishing (not in this demo)
A customer-shareable real album needs a separate owner-authenticated upload to private Google Drive, metadata and hashed share token storage, expiring/revocable customer access, and an authenticated PDF/page delivery endpoint. Do not use a public Drive share link. Complete the Railway provider-terms gate before putting real customer data or customer accounts on Railway.

## Browser requirements
- Current Chrome, Edge or Safari with `DecompressionStream` support.
- Internet access is required for PDF.js and StPageFlip libraries, which are loaded from CDN with fallbacks.
