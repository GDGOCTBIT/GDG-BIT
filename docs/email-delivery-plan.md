# Certificate delivery and member email plan

## Current state

Certificate issuance saves records in MongoDB. The browser renders the images and ZIP, so a background worker cannot currently produce the same attachment. SMTP is used for authentication messages. The application is deployed as a Vercel serverless function; a process-local queue cannot reliably continue after a request ends.

## Proposed implementation

1. Reuse the existing browser certificate renderer to create each PDF immediately before it is sent. This preserves the designer's fonts, positioning and verification QR code.
2. Add persistent batches and per-recipient delivery records. Validate the CSV and show a review with invalid rows before issuing or sending. Record certificate IDs and use stable idempotency keys so retries do not create duplicate certificates.
3. Use Gmail SMTP for delivery, one recipient at a time, with a conservative configurable rate. For a free Vercel deployment, use a MongoDB-backed queue driven by the open admin page: each request claims and processes one recipient, and the page requests the next. Persist attempts, errors and status, and let an administrator resume interrupted batches and retry failures. Sending pauses when the page is closed; Vercel Hobby does not provide a continuously running worker. SMTP acceptance can be ambiguous after a connection failure, so exactly-once delivery cannot be guaranteed.
4. Add an admin batch screen for progress, failed recipients and retry. Keep the existing ZIP download available. Protect worker endpoints with service identity and admin endpoints with existing authorization.
5. Build a separate member-mail composer with saved drafts, a constrained block editor, escaped merge fields, plain-text fallback, test sends and recipient preview. Reuse the delivery queue with recipient snapshots and rate limits. Include unsubscribe and suppression handling for non-transactional mail, and avoid exposing recipient addresses to one another.
6. Document deployment, service accounts, secrets, SMTP limits, monitoring and recovery. Test validation, retry/idempotency, authorization, rendering and SMTP errors before enabling live sends.

## Using the current implementation

Configure SMTP and Cloudinary in the existing environment variables. In Admin → Email → Templates, create a template; upload images directly or insert an HTTPS image URL. Use `{{name}}`, `{{email}}`, and `{{verify_url}}` as placeholders. In Send, choose the template and select verified members, upload a CSV with `name,email` headers, or choose a certificate design and select issued certificates. Review the resulting batch, then start sending. Certificate recipients receive their own PDF. Leave the page open; batches can be reopened and resumed later. Only SMTP acceptance is recorded, not inbox delivery. For uncertain results, check the recipient's inbox or sender's Sent folder before choosing Retry; retries can duplicate mail. If a request is interrupted while marked sending, wait five minutes before resolving it.

The member picker currently loads at most 1,000 verified members and the certificate picker at most 2,000 certificates for a design. Each batch can contain at most 2,000 recipients. Gmail's sending limits still apply. Certificate PDFs are generated from the current design when sending, so avoid editing or deleting that design during a batch.

## Decisions before deployment

Use Gmail SMTP and PDF certificate attachments. Confirm the sender identity and which member messages are transactional versus optional. Gmail imposes account sending limits, including mail sent outside this application. Never store SMTP credentials in templates or queue payloads.
