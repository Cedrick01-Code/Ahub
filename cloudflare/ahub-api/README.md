# AHub Cloudflare Worker migration

This directory is an isolated Cloudflare Workers deployment target. It does not replace the existing backend or frontend.

## Current stage

- Worker health endpoint is deployed independently.
- No user-facing AHub API routes have been switched.
- MongoDB, authentication, portal APIs, uploads, Gemini, Resend, scheduled jobs and real-time messaging still require migration and tests.
- Keep Firebase Hosting and the existing backend unchanged until parity tests pass.

## Local deployment

```sh
npm install
npx wrangler login
npm run deploy
```

Configure production secrets only after the corresponding modules are implemented. Never commit credentials.
