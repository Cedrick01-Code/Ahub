# AHub Cloudflare Worker API

This is the Cloudflare Workers API for AHub. The React frontend is configured to call this Worker, while Firebase Hosting serves the frontend.

## Latest production deployment

- Worker `ahub-api` deployed on 2026-12-23 from main bundle `50d04a06c8219324ffd977c4a55ca0ac7a941227`.
- Cloudflare deployment ID: `6a1eb95ef0d14a20a7c4fa0547edd693`.
- Production D1 schema changes for Firebase linkage and workflow tables were applied additively; `d1_migrations` bookkeeping now records migrations 0001–0008.
- Firebase project binding `FIREBASE_PROJECT_ID=ahub-e0257` is active. Existing secrets, including `RESEND_API_KEY`, were preserved.
- `EMAIL_FROM` is not yet configured. Resend transactional messages will remain disabled until a sender on a verified Resend domain is provided.
- R2 remains unavailable until enabled in the Cloudflare account and the `ahub-storage` bucket is bound.

## Connected production resources

- Worker: `ahub-api`
- D1 database: `ahub-database`
- D1 binding: `DB`
- KV binding: `CACHE`
- Workers AI binding: `AI`

The Worker uses bcrypt-compatible password hashes, signed JWTs, D1-backed sessions, token-version checks, account status checks and failed-login lockout. Farmer and Customer sessions are issued for 365 days. Email verification, MFA and hierarchy approval are currently paused under the temporary onboarding policy.

## Migrated API domains

- Authentication, account requests, approvals, activation, sessions and suspension
- Farmer production units, crops, livestock and farm activity records
- Marketplace products, favorites, orders, order status, arrangements and messages
- Veterinary cases, visit requests and governance audit events
- Learning courses, assignments, submissions, exams, attempts and notifications
- NSG users, sessions, audit events, incidents, policies, reports and system health
- Sector farmer lists, crop/livestock monitoring, inspections and reports
- Conversations, messages, notifications and announcements
- Gemini-first AI assistant with Workers AI fallback and conversation history
- Open-Meteo current forecasts plus WeatherAPI field agriculture and historical-weather endpoints (the latter require an eligible Business/Enterprise WeatherAPI subscription)

Unsupported legacy collections are retained in `legacy_documents` so that no source records are silently discarded.

## Optional integration configuration

The application API can start with D1 and `JWT_SECRET`. The current optional integrations require their own credentials:

- Firebase Authentication verifies email/password and Google-provider ID tokens at the Worker. Email verification is temporarily paused as a sign-in requirement: users with valid Firebase credentials and an active, linked D1 account can enter their selected portal immediately. The Worker continues to validate Firebase ID tokens and enforce portal linkage, account status, lockout and D1 sessions. Google popup sign-in is available from each portal login screen; users must already have an AHub account for that portal.
- To activate Google sign-in in the Firebase project, open Firebase Console → Authentication → Sign-in method → Google, enable the provider, choose the project support email and save. Under Authentication → Settings → Authorized domains, ensure `ahub-e0257.web.app` and any custom AHub domain are listed. Google provider activation is a Firebase Console setting and cannot be completed by a source-code deployment alone.
- Existing D1 accounts with the same email and no Firebase UID are linked on first successful sign-in. If Firebase already has the same email under a different provider, the user must first authenticate using that existing provider and link Google to the Firebase account.
- MFA and hierarchy approval remain paused under the temporary onboarding policy.
- Google translation: `GOOGLE_TRANSLATE_API_KEY`.
- Media storage: uploads currently use size-limited inline D1 metadata. R2 is not bound to the Worker; Cloudflare requires R2 to be enabled in the account Dashboard before the `ahub-storage` bucket can be connected. Do not treat R2-backed uploads as active.

NSG remains password-only. All officer approval and MFA checks are temporarily paused at the user's request; re-enable the intended hierarchy and official MFA only after the role workflows are verified.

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
