# AHub feature-parity audit

Audit basis: AHub repository branch `implementation/portal-completion-firebase-resend`, Worker and frontend source, D1 migrations, and CI results observed on 2026-12-23. This is a code and automated-integration audit; real-user journeys and external-provider delivery still need production verification.

## Overall assessment

**The core marketplace and several authority workflows are now implemented and integration-tested. AHub is not yet fully feature-complete.** Firebase Authentication is integrated as the credential/identity provider, and the Worker validates Firebase ID tokens before creating AHub sessions. Resend is integrated for transactional notifications, subject to a verified sender address. New D1 tables cover offers, delivery tracking and official prices.

## Portal status

| Portal | Implemented in this branch | Remaining gaps |
|---|---|---|
| Farmer | Firebase email/password registration and login; 365-day AHub session; farms/production units, crops, livestock, activities, tasks, product listings, favorites-compatible marketplace data, orders, demand offers, delivery status, veterinary reports, weather, AI assistant, notifications and push. | Full expense/cost accounting, production-cycle analytics, PDF/Excel reports and R2-backed media. |
| Customer | Firebase registration/login; product search and filters; favorites; demand requests; farmer offers; accept/reject; accepted-offer-to-order conversion; order list/detail/messages; delivery status; notifications. | Payment-provider integration, refunds, full delivery-provider integration and report exports. Payment is not marked paid without provider confirmation. |
| Sector Veterinary | Region-scoped overview, farmer and production visibility, case reporting, assignment visibility, case history, escalation to district, visits, inspections and vaccination campaigns. | Full clinical decision support, vaccine inventory/stock management and complete field-visit reporting exports. |
| District Veterinary | District-scoped overview, case assignment to sector officers, case history, escalation to province, closure/reopen and vaccination campaign management. | Full officer workload planning, campaign coverage analytics and complete reporting exports. |
| Province Veterinary | Province-scoped overview, case assignment to district officers, escalation to RAB, case closure/reopen and campaign management. | Advanced disease-spread analytics, outbreak modelling and complete surveillance exports. |
| RAB Administration | National dashboard; region records; officer assignment updates; agricultural catalogue; agricultural programs; effective-dated official prices; two-person price approval; immutable published price records and audit events. | Full administrative hierarchy validation/seed-data management, advanced standards/catalogue governance, comprehensive national analytics and PDF/Excel layouts; scoped CSV/JSON exports are available for farmer, production, marketplace, veterinary, price and NSG incident records. |
| NSG Security | User/session controls, audit event endpoints, security policies, incident create/update, evidence references and incident history. | Verified disaster-recovery backup/restore, tamper-evident audit storage, richer monitoring and automated incident response. |

## Authentication and email

- Firebase Authentication is used for email/password registration, sign-in, email verification links and password-reset links.
- The Worker verifies Firebase ID tokens using Google's Secure Token public keys, expected project audience and issuer. Firebase UID is linked to the D1 user record.
- D1 continues to own AHub roles, portal state, regional scope, sessions and authorization. Firebase authentication does not grant a role by itself.
- Existing D1 accounts can be linked to Firebase after a verified identity is presented through the supported registration/login flow.
- Farmer and Customer AHub sessions remain long-lived; explicit logout revokes the server-side session. Legacy phone login remains available for existing D1-only accounts.
- Email verification is active. MFA and hierarchy approval remain paused as previously requested.
- Resend uses the existing Cloudflare `RESEND_API_KEY` for welcome and transactional workflow emails. **Cloudflare does not currently have an `EMAIL_FROM` binding**, so Resend delivery remains inactive until an address on a Resend-verified domain is supplied and configured. Firebase verification mail itself is delivered by Firebase.

## Workflow behaviour

- **Demand:** customer request → region-matched farmer offers → customer accept/reject → accepted offer creates an order; unaccepted offers are rejected when an offer is accepted.
- **Delivery:** a farmer starts tracking after accepting an order; status transitions are validated; the customer confirms collection/receipt; the order becomes completed.
- **Official prices:** RAB creates a draft with product, unit, price, region and effective dates. A different RAB administrator must approve it before publication. Published values cannot be silently edited; create a new record for a new price.
- **Veterinary cases:** jurisdiction-aware assignment, sector→district→province→RAB escalation, case history, closure and reopening.
- **Vaccination campaigns:** officers create campaigns within their jurisdiction; matching farmers receive notifications.
- **NSG incidents:** create, severity/status changes, evidence references and audit history.

## Infrastructure and remaining external dependencies

- **D1:** migrations `0007_firebase_auth.sql` and `0008_market_workflows.sql` add Firebase linkage, demand offers, delivery records and official-price approval fields. These migrations must be applied to production before deploying the new Worker bundle.
- **R2:** the intended `ahub-storage` bucket is not bound. Cloudflare previously reported that R2 must be enabled in the account Dashboard. Enabling a storage service and any usage-based billing must be authorized by the account owner. Media remains limited to current inline-D1 handling until R2 is enabled and bound.
- **Resend:** `RESEND_API_KEY` exists in the Worker. `EMAIL_FROM` is missing and must be a sender on a verified Resend domain.
- **Translation:** Google Translation remains dependent on its API key and live testing; translation is intended only when a user requests it.
- **Weather:** Open-Meteo forecast and general derived indicators remain available. WeatherAPI field agriculture/history integration is present in the prior feature branch but requires an eligible subscription and production verification.
- **AI:** Gemini and Workers AI integration remain configured; response quality and rate-limit handling still need live usage tests.
- **Backups:** NSG incident and audit workflows do not constitute a disaster-recovery backup. A real backup/restore process needs a verified external backup destination or Cloudflare-supported backup/export automation and a tested restore procedure.

## Automated validation

The Cloudflare/frontend workflow passed on the latest tested implementation revision:
- Worker syntax/typecheck, including the new workflow module.
- Local D1 migrations and integration tests for demand offers, order conversion, delivery transitions, effective-dated official prices with independent RAB approval, RAB regions/catalogue/programs, vaccination campaigns and veterinary assignment/escalation.
- Wrangler deployment dry-run.
- Existing deployed Worker smoke checks.
- Frontend production build.

The full repository CI also runs the legacy backend test suite. Automated tests do not prove that Firebase email delivery, Resend delivery, WeatherAPI subscription access, R2, or every real portal journey works in production.

## Production rollout order

1. Merge the reviewed implementation after all required CI checks pass.
2. Apply D1 migrations 0007 and 0008 to the production `ahub-database`.
3. Build and deploy the Worker bundle, then verify `/health` reports the new tables and Firebase project integration.
4. Configure `EMAIL_FROM` with the user's verified Resend sender and test an email to a controlled recipient.
5. Test Firebase registration, email verification, login, password reset and explicit logout with test accounts.
6. Test each portal's regional permissions, demand-to-order flow, delivery, case escalation, campaign and RAB price approval.
7. Enable R2 only after account-owner authorization; then bind the bucket, migrate media storage and test access controls.
8. Complete a real backup/restore exercise and portal-by-portal phone/desktop usability tests before claiming full production readiness.
