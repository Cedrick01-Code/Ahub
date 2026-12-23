# AHub feature-parity audit

Audit basis: repository `main` at `f75b8a108c55983426533e8a7f530b08b55ec596`, the deployed Worker architecture read on 2026-12-23, and the current implementation branch `fix/portal-feature-parity-security`. This is a code/configuration audit, not a claim that every live user journey has been tested.

## Overall assessment

**AHub is partially implemented, not yet feature-complete.** The current production Worker is deployed and has D1, Workers AI and KV bindings. The D1 database contains the core account, production, marketplace, veterinary, learning, messaging, notification and security tables. CI has passed on the existing main revision. However, several advertised workflows are partial or absent; the existence of a route, table, secret or dashboard card does not establish end-to-end functionality.

## Portal status

| Portal | Implemented in the current code | Important gaps |
|---|---|---|
| Farmer | D1-backed sign-in, long-lived session, production units, crop and livestock records, activities, tasks, product listings, orders, veterinary reports/visits, weather forecast, AI assistant, notifications and push subscriptions. | Full production-cycle/expense/reporting coverage and robust field-media storage remain incomplete. Weather agriculture metrics are currently general Open-Meteo estimates, not the requested WeatherAPI crop-specific integration. |
| Customer | Product browsing/search, favorites, normalized order list/detail/create responses, order messages, account session, notifications and conversation endpoints. | Demand requests only support a basic request/interest lifecycle. Farmer offers, customer offer acceptance, order conversion and independent delivery tracking are not complete. |
| Sector Veterinary | Sector overview, farmer list, production visibility, tasks/review, visits, inspections, veterinary cases, announcements and learning workflows. | Case escalation/assignment/closure lifecycle and vaccination campaign management are partial. |
| District Veterinary | Shared jurisdiction-aware staff routes and dashboard aggregation are present. | Dedicated district case coordination, officer workload, campaign management and full reporting workflows remain partial. |
| Province Veterinary | Shared jurisdiction-aware staff routes and dashboard aggregation are present. | Dedicated province surveillance, district supervision, vaccination campaigns and escalation workflows remain partial. |
| RAB Administration | National access, course review, announcements, basic official-price records and aggregate reporting endpoints. | Full region hierarchy management, officer administration, catalog/standards, effective-dated price approvals, programs and complete exports are not implemented end-to-end. |
| NSG Security | User listing/status changes, sessions, audit logs/events, incidents, policies, basic health and report endpoints. | Backup endpoint records a request; it does not perform or verify a backup/restore. Incident evidence workflow, audit immutability and full security monitoring remain partial. |

## Shared services and infrastructure

- **Authentication:** D1-backed password hashes, signed JWTs, server-side sessions, lockout, revocation and 365-day Farmer/Customer tokens are implemented. The current Worker does not verify Firebase ID tokens or use Firebase Authentication as the identity authority; Firebase is currently used for frontend hosting. Email verification, MFA and hierarchy approval are intentionally paused by the current onboarding policy.
- **AI:** Gemini is configured as the primary provider in Worker code, with Workers AI fallback and conversation history. The AI/chatbot request parser and conversation IDs were corrected in merged PR #32. The secret name is present in Worker configuration; secret values are not exposed in this audit.
- **Weather:** The deployed baseline calls Open-Meteo for current conditions and forecasts and derives general GDD/ET0/water-balance/spray/disease indicators. This implementation branch ports WeatherAPI field-level agriculture and historical-weather endpoints into the current Worker and adds a field-specific panel to the Farmer Weather page. The secret name is present in Cloudflare, but the Agriculture API and full historical ranges require an eligible WeatherAPI Business/Enterprise subscription; this must be confirmed with a live test.
- **Notifications:** D1 notification records, announcement receipts, push-subscription storage and VAPID delivery code exist. Browser permission, device support and delivery-provider responses still require real-device end-to-end tests.
- **Media:** Current Worker uploads can be stored inline as base64 in D1. The intended R2 bucket is not bound to the Worker. Cloudflare returned an account-level instruction to enable R2 in the Dashboard before bucket APIs can be used; do not claim R2-backed uploads are active.
- **KV:** The Worker has a KV binding. Its presence alone does not establish that cache invalidation or application caching is implemented.
- **Translation:** The frontend has language resources and a translation API path; Google Translation still depends on the configured secret and requires live request testing.
- **PWA:** Install prompt and service-worker support are present in the frontend.
- **Guide generation:** The obsolete Guide Me/book-generation interface and its generator are removed in this implementation branch. The AI Assistant and chatbot remain.
- **Health endpoint:** The implementation branch strengthens health checks to verify the core D1 tables and explicitly reports that API feature parity is partial. D1 connectivity must not be confused with completion of every portal workflow.

## Current implementation changes in this branch

1. Fail-closed region checks for province, district and sector records; missing officer scope no longer acts as a wildcard.
2. Announcement visibility now checks audience portal and region. Province, district and sector authors cannot widen delivery beyond their own jurisdiction. Announcement push notifications are sent only to active users matching the audience filters.
3. RAB, province, district and sector overview/dashboard queries aggregate at the caller's proper hierarchy instead of querying blank region fields. Customer dashboard counts are separated from staff metrics.
4. Worker health verifies core D1 schema presence rather than only executing `SELECT 1`.
5. Email/MFA status now reports the requested pause accurately; it does not imply Resend is the active provider.
6. Guide Me/book generation navigation, page, generator and Worker endpoint are removed.
7. Integration tests cover announcement audience isolation and hierarchy-level dashboard aggregation in addition to existing registration, session, production, marketplace order, notifications and messaging tests.

## Remaining work before calling AHub fully functional

1. Complete the customer-demand lifecycle: region matching, farmer offers, customer offer acceptance, conversion to an order and notifications.
2. Implement official prices with validation, regional scope, effective dates, approval/publication history and immutable order price snapshots.
3. Add independent delivery records and validated delivery-state transitions tied to existing orders.
4. Port the WeatherAPI field agriculture/history routes onto the current Worker branch and test plan/credential errors and crop-specific outputs.
5. Integrate Firebase Authentication token verification when email verification is re-enabled; do not silently substitute Resend.
6. Enable R2 in the Cloudflare Dashboard, then bind `ahub-storage` and move images/documents out of D1 with authenticated access controls.
7. Complete dedicated RAB/province/district management, veterinary escalation/campaign workflows, backup/restore and report exports.
8. Run full portal-by-portal browser tests on phone and desktop with representative accounts in different regions, including explicit logout, app close/reopen, denied permissions, offline/network failure and unauthorized cross-region access.

## Verification rule

Do not merge or deploy this branch until the Worker typecheck, local D1 integration suite, Wrangler dry-run, frontend production build and deployed Worker smoke tests pass. After deployment, test representative real accounts in each portal. No production database rows were changed by this code audit.
