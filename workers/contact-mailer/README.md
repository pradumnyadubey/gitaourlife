# RVSS contact mailer

This Worker handles `POST /api/contact` for the RVSS website.

## Production bindings

- `DB`: Cloudflare D1 database containing the `enquiries` table.
- `EMAIL`: Cloudflare Email Sending binding restricted to the RVSS notification mailbox and approved sender address.

## Consent evidence

The Worker rejects submissions without `consent=yes`. It records the consent flag, notice version (`2026-12-08`), consent language and submission timestamp with each enquiry. The exact notice text is versioned in the website's bilingual Privacy Policy and form markup.

## Retention

A Cloudflare Cron Trigger runs daily at `15 2 * * *` (02:15 UTC). The scheduled handler deletes ordinary enquiry database records older than 12 calendar months from submission. The database cleanup does not delete the separate email copy in the RVSS Gmail inbox; an authorised RVSS team member must review and delete those copies under the same schedule, except where an active enquiry or legal retention requirement justifies keeping them longer.

## Database migration

The consent metadata columns and `created_at` index were applied to the production D1 database on 8 December 2026. The SQL is preserved in `migrations/0001-consent-metadata.sql`.

## Operational items not automated here

- Inbox retention/deletion and any legally required record holds.
- Privacy request identity checks, correction/erasure handling and grievance tracking.
- Incident assessment and legally required breach notifications.
- Verifiable parental/guardian consent where processing a child's personal data is legally subject to that requirement.
- A Cloudflare rate-limiting rule for the public endpoint.
