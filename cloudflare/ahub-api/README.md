# AHub Cloudflare Worker migration

This directory is an isolated Cloudflare Workers deployment target. It does not replace the existing backend or frontend.

## Implemented in this migration branch

- Service-account JWT assertion and Google OAuth token exchange using Worker secrets.
- Read-only Firestore default-database metadata health check. Health reports `connected` only after Google returns a successful database metadata response.
- Initial Firestore-backed authentication routes:
  - `GET /api/auth/roles`
  - `POST /api/auth/register` (active Farmer and Customer registration)
  - `POST /api/auth/login` (password-only portals; official MFA portals are deliberately blocked until email MFA is migrated)
  - `POST /api/auth/refresh`
  - `POST /api/auth/logout`
  - `GET /api/auth/me`
- NSG public registration is disabled. Official-account approval workflows are not silently bypassed.

## Required Worker secrets

Existing Firebase secrets:
- `FIREBASE_PROJECT_ID`
- `FIREBASE_CLIENT_EMAIL`
- `FIREBASE_PRIVATE_KEY` (PEM; escaped newlines are supported)

Add one additional secret before authentication can issue tokens:
- `JWT_SECRET`: a cryptographically random value of at least 32 characters.

Generate a value locally with `openssl rand -base64 48`, then add it in the Cloudflare dashboard under Workers & Pages → ahub-api → Settings → Variables and Secrets as a Secret named `JWT_SECRET`. Never commit or paste the value into GitHub/chat.

The service account must have permission to read Firestore database metadata and read/write the collections `users` and `sessions`. The default Firestore database `(default)` must exist.

## Important migration boundaries

- This is a staged implementation, not full backend parity. Existing MongoDB data is not copied or modified.
- The Worker currently stores new auth records in Firestore collections `users` and `sessions`; it does not import existing MongoDB users.
- Official account request/approval and Resend email MFA workflows remain to be migrated. Official MFA login is rejected rather than bypassed.
- Do not switch Firebase Hosting or the production frontend to this API until integration, security, and role/region authorization tests pass.
- Keep the existing backend and production data unchanged during this stage.

## Local validation and deployment

```sh
npm install
npm run typecheck
npx wrangler login
npm run deploy
```

Configure secrets in the Worker environment before testing. Never commit credentials.
