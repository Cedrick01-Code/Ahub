# AHub Cloudflare Worker API

This is the Cloudflare Workers API for AHub. The React frontend is configured to call this Worker, while Firebase Hosting serves the frontend.

## Connected production resources

- Worker: `ahub-api`
- D1 database: `ahub-database`
- D1 binding: `DB`
- KV binding: `CACHE`
- Workers AI binding: `AI`

The Worker uses bcrypt-compatible password hashes, signed JWTs, D1-backed sessions, token-version checks, account status checks, failed-login lockout and the existing portal approval hierarchy.

## Migrated API domains

- Authentication, account requests, approvals, activation, sessions and suspension
- Farmer production units, crops, livestock and farm activity records
- Marketplace products, favorites, orders, order status, arrangements and messages
- Veterinary cases, visit requests and governance audit events
- Learning courses, assignments, submissions, exams, attempts and notifications
- NSG users, sessions, audit events, incidents, policies, reports and system health
- Sector farmer lists, crop/livestock monitoring, inspections and reports
- Conversations, messages, notifications and announcements
- Workers AI assistant, public assistant and guide generation
- Weather forecasts through Open-Meteo

Unsupported legacy collections are retained in `legacy_documents` so that no source records are silently discarded.

## Optional integration configuration

The application API can start with D1 and `JWT_SECRET`. These optional integrations require their own credentials:

- Email MFA for sector, district, province and RAB accounts: `EMAIL_MFA_ENABLED=true`, `RESEND_API_KEY`, and a verified `EMAIL_FROM` sender.
- Google translation: `GOOGLE_TRANSLATE_API_KEY`.
- Larger media storage: bind an R2 bucket and move uploads out of inline D1 metadata. Current small uploads are stored inline and should remain size-limited.

NSG remains password-only, matching the existing portal policy. Do not disable officer MFA merely to bypass missing email credentials.

## Legacy MongoDB transfer

The one-time transfer from the existing MongoDB backend completed: all 79 source documents were archived in `legacy_documents`, with supported accounts, approval requests, audit events and security alerts mapped into D1. The original MongoDB database remains intact. The temporary import endpoint was disabled after the transfer by removing `MIGRATION_SECRET`, and the Render startup flag was set to false.

After the final transfer:
1. Set Render `D1_MIGRATION_ON_BOOT=false`.
2. Remove `D1_MIGRATION_TOKEN` and `D1_IMPORT_URL` from Render.
3. Remove the Worker `MIGRATION_SECRET` secret so the import endpoint is closed.

Keep the original MongoDB data intact until the imported accounts and application records have been verified.

## Validation

GitHub Actions runs:

- Worker module syntax checks
- Local D1 migrations
- Authentication, imported-account, production-unit, crop, marketplace, order, notification and messaging integration tests
- Wrangler deployment dry-run
- Live Worker health and public authentication-role smoke tests
- Frontend production build

Run locally:

```sh
npm install
npm run typecheck
node scripts/integration-test.mjs
npx wrangler deploy --dry-run
```
