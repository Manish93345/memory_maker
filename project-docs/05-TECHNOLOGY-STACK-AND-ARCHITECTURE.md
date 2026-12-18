# 05 --- Technology Stack and Architecture

## Principles

1.  Preserve existing quotation experience.
2.  Use one coherent backend/data model.
3.  Keep media bytes outside PostgreSQL.
4.  Abstract storage and payment providers.
5.  Make background jobs retryable/idempotent.
6.  Prefer modular monolith; avoid premature microservices.
7.  No critical customer workflow may depend on owner's laptop uptime.

## Recommended baseline

  -----------------------------------------------------------------------
  Layer                   Technology              Status
  ----------------------- ----------------------- -----------------------
  Frontend                Next.js App Router +    Existing local stack
                          TypeScript + Tailwind   

  Backend                 Python + Django + DRF   Existing local stack

  Database                PostgreSQL              Existing local stack

  Jobs                    Celery + Redis where    Existing local stack
                          needed                  

  Image processing        Pillow/WebP derivatives Existing local stack

  Originals               Google Drive initially  Existing

  Thumbnails              Durable object          Open
                          storage/shared          
                          persistent storage      

  Local environment       Docker Compose          Existing

  Own-server proxy        Nginx or equivalent     Future

  App server              Gunicorn/ASGI as        Future
                          appropriate             

  Monitoring              Logs, error tracking,   To select
                          uptime/backup alerts    
  -----------------------------------------------------------------------

Do not add another language/framework without a concrete requirement.

## Backend domain modules (logical boundaries)

Accounts; customers; leads; quotations; projects/bookings; galleries;
photos; selections; albums; payments; invoicing; notifications; audit.
These do not need separate deployable services.

## Media design

**Originals:** Keep camera originals in controlled Google Drive folder
initially. Store Drive file ID, folder ID, filename, MIME type, size,
checksum where available and ingestion status. No public Drive sharing
for private originals.

**Thumbnails/previews:** Generate WebP derivatives. Store object key,
dimensions, format, size, checksum, generation version and source-photo
relation in PostgreSQL. Serve through authenticated endpoint or
short-lived signed URL. Google Drive thumbnailLink is short-lived and
not a permanent app URL.

**Provider-neutral interface:** put_object, get_object, delete_object,
create_temporary_access_url, head_object, copy/export original. Business
logic must not hard-code provider URL format.

## Processing pipeline

Discover Drive files → validate metadata → idempotently create Photo
record → queue thumbnail → authenticated download → EXIF
orientation/resize/encode → upload durable derivative → verify → mark
READY → bounded retry → show permanent errors to admin. Do not generate
thumbnails during customer page request.

## Data flow

Browser → Next.js → Django API → PostgreSQL. Thumbnail request →
authenticated endpoint or short-lived signed URL → object storage.
Export service/worker → Google Drive API → destination folder.

## Performance/scaling

Support 2,000+ photos with pagination, stable ordering, lazy loading,
bounded image processing and batch export. Add indexes on
project/gallery/session/status/time. No Kubernetes, microservices or
event streaming until justified.
