# AHub Cloudflare Worker migration

This directory is an isolated Cloudflare Workers deployment target. It does not replace the existing backend or frontend.

## Current migration stage

The Worker now has a D1-backed authentication slice:

- Portal role discovery: `GET /api/auth/roles`
- Registration: `POST /api/auth/register`
- Login: `POST /api/auth/login`
- Email MFA verification: `POST /api/auth/login/verify-mfa`
- Current user: `GET /api/auth/me`
- Logout/session revocation: `POST /api/auth/logout`
- Account request listing, approval, activation-code renewal and activation
- Account suspension and email-provider configuration status

Authentication uses bcrypt password hashes, signed JWTs, D1-backed sessions, token-version checks, account status checks, failed-login lockout and the existing portal approval hierarchy. Official portal MFA uses Resend email; NSG remains password-only as in the existing application.

The D1 migration `0002_authentication.sql` adds account-request and MFA-challenge storage. The two tables were also created in the connected `ahub-database` so the deployed database schema can be brought into line without deleting existing data.

## Required Worker secrets

Set these in the Cloudflare Worker secret settings (never commit values):

- `JWT_SECRET`: a random secret of at least 32 characters
- `EMAIL_MFA_ENABLED`: `true` when Resend email MFA is ready
- `RESEND_API_KEY`: Resend API key
- `EMAIL_FROM`: a verified Resend sender, for example `AHub <security@your-verified-domain>`

D1 binding `DB` and KV binding `CACHE` are configured in `wrangler.jsonc`.

## Legacy data transfer

The one-time MongoDB transfer archives every source collection in `legacy_documents` and maps supported records into the operational D1 tables. The migration endpoint is protected by the `MIGRATION_SECRET` Worker secret and is not part of the public application API. The Render transfer runner is controlled by `D1_MIGRATION_ON_BOOT` and should be disabled after the final import.

## Not yet migrated

The remaining production API areas still need their D1 repositories and route implementations: production units, marketplace/orders/payments, governance and veterinary cases, learning/exams, NSG security administration, messaging/workflows, sector production monitoring, AI, weather, uploads and integrations.

The Worker health response deliberately reports `apiReady: false` while those groups remain incomplete. Unmigrated routes return HTTP 503. Do not switch the live frontend to this Worker or remove the MongoDB/Firebase systems until parity tests pass.

## Validation and deployment

```sh
npm install
npm run typecheck
npx wrangler deploy --dry-run
```

Deploy only after the Worker checks pass and the required secrets are configured. Keep Firebase Hosting and the existing backend unchanged until the complete API and portal workflows have been verified.
