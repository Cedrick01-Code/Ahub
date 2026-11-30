# AHub Announcements — Complete Logic and Acceptance Specification

## 1. Purpose

Announcements are AHub's official, role-aware communication channel for agricultural advisories, operational instructions, public notices, outbreak warnings, training notices, and other verified updates. They are not ordinary farmer posts: every announcement has an accountable publisher, an authorized geographic audience, a publication lifecycle, and a traceable history.

The same announcement service must power the staff publishing screens and the read-only Updates experience used by farmers and customers.

## 2. Roles and publishing scope

The server derives the publisher's role and geographic assignment from the authenticated account. The client must never be trusted to choose a wider audience than the publisher is authorized to reach.

| Role | Maximum publishing scope | Audience |
|---|---|---|
| RAB Admin | National | All eligible AHub users in Rwanda |
| Province Vet | Assigned province | Users in that province and its districts/sectors |
| District Vet | Assigned district | Users in that district and its sectors |
| Sector Vet | Assigned sector | Users in that sector |
| Farmer | None | Read eligible announcements |
| Customer | None | Read eligible public/customer notices |
| NSG Security | Not currently enabled in the announcement publisher UI | Add only through an explicit security-notice policy |

The current frontend implements the first four publisher roles in its management UI. NSG should not inherit publishing permission simply because it is a staff portal; that requires an explicit policy and backend permission.

A publisher may target their own level or a narrower descendant level only if the backend explicitly supports that audience selector. They may never publish upward or across a peer jurisdiction. For example, a District Vet cannot target another district or an entire province.

## 3. Announcement record

Recommended canonical record:

- `_id`: immutable record identifier.
- `title`: required, trimmed, bounded length.
- `body`: required full announcement text.
- `category`: advisory, disease/outbreak, vaccination, weather, market, training, policy, emergency, or general.
- `priority`: `normal`, `high`, or `urgent`.
- `status`: `draft`, `scheduled`, `published`, `archived`, or `expired`.
- `publisherId`, `publisherNameSnapshot`, and `publisherRole`: authenticated publisher identity and audit snapshot.
- `scopeLevel`: sector, district, province, or national.
- `provinceId`, `districtId`, and `sectorId`: normalized audience scope identifiers; unused levels are null.
- `publishAt`: requested publication time.
- `publishedAt`: actual publication time, set by the server when publication occurs.
- `expiresAt`: optional expiry time.
- `archivedAt`, `archivedBy`, `archiveReason`: archive metadata.
- `attachments[]`: secure metadata for uploaded files (storage key, original name, MIME type, size, uploader); never trust a client-provided storage URL.
- `createdAt`, `updatedAt`.
- `revision` and/or immutable `history[]`: prior versions, actor, timestamp, and changed fields.

The current staff form already collects title, body, priority, draft/published status, publish time, and expiry time. The older workspace publisher also sends a `level`. These inputs need to converge on the same server-owned schema.

## 4. Lifecycle and transitions

1. **Draft** — created and editable by authorized publisher(s) within their scope. Not visible to recipients and must not generate recipient notifications.
2. **Scheduled** — valid future `publishAt`; not visible before that time. A trusted backend scheduler changes it to published when due.
3. **Published** — visible to eligible recipients while not expired or archived. Set `publishedAt` server-side and create recipient notification records idempotently.
4. **Archived** — removed from active recipient feeds. Retain the record, publisher, revisions, notifications, and audit trail. Restore only to draft or another valid state after revalidation.
5. **Expired** — no longer shown in active feeds after `expiresAt`. Keep it in authorized history; do not physically delete it.

Allowed transitions should be explicit: draft → scheduled/published; scheduled → draft/published/archived; published → archived; archived → draft (restore); published → expired (system); scheduled → expired only if its expiry is reached before publication. Reject invalid transitions with a clear 4xx response.

Date validation:
- `publishAt` must be a valid date.
- `expiresAt`, when present, must be later than the effective publication time.
- A scheduled item must not appear in a recipient feed early.
- Store timestamps consistently (UTC); render them in the viewer's local timezone.
- A schedule worker must be safe to retry and must not publish or notify twice.

## 5. Create and publish workflow

1. Publisher opens the Announcements page.
2. Server returns only records the publisher is allowed to manage.
3. Publisher enters title, body, category, priority, audience, optional attachment, publication time, and optional expiry.
4. Frontend performs usability validation; backend repeats every validation.
5. Save Draft persists a private draft.
6. Publish Now sets the record to published on the server.
7. Schedule sets status to scheduled and records `publishAt`; the backend worker publishes it when due.
8. On successful publication, create an audit event and fan out notifications to the eligible recipient set.
9. Refresh the publisher's list and show the resulting status and publication timestamp.

Do not treat a client-supplied `status: "published"` as sufficient authorization. The server must authorize the transition and set publication metadata itself.

## 6. Audience resolution and recipient visibility

Resolve audience from stable geographic IDs, not free-text names:

- National: all eligible active farmer/customer accounts in Rwanda.
- Province: matching `provinceId`.
- District: matching `districtId` and the parent province.
- Sector: matching `sectorId`, district, and province.

For each request to read announcements, the backend must:
- authenticate the caller;
- derive their role and assigned geographic IDs from the account;
- return only published, not-yet-expired, non-archived announcements matching their scope and audience eligibility;
- apply pagination and server-side search;
- avoid exposing drafts, scheduled items, internal publisher notes, or other jurisdictions to farmers/customers.

Staff management queries may include drafts, scheduled, published, archived, and expired records, but only within the publisher's authorized scope. RAB may inspect nationwide records; lower-level staff may not inspect peer or parent jurisdictions.

## 7. Notifications, unread state, and acknowledgement

On publication, generate in-app notification entries for eligible recipients (or use a scalable audience fan-out strategy with the same semantics). Each notification should reference the announcement ID and recipient ID, and carry created/read timestamps.

- Use a unique constraint or idempotency key on (announcement, recipient, notification type) to prevent duplicate notifications.
- Urgent notices should be visually prominent, but never bypass authorization or user notification preferences.
- The notification bell's unread count must reflect unread notification records, not a frontend-only counter.
- Opening an announcement should mark its notification read; a separate acknowledgement action is required only when the publisher marks the notice as requiring acknowledgement.
- Acknowledgement records should include recipient, announcement, timestamp, and optional response.
- Republishing an edited announcement should notify again only when the server's policy says the revision is materially important; do not blindly duplicate every recipient notification.

The repository already has a notification bell that calls `/notifications`. Confirm the backend notification model and read endpoint before treating delivery/read/acknowledgement as complete.

## 8. Editing, archiving, restoring, and deletion

- Drafts can be edited directly by an authorized publisher.
- Editing a published announcement must create a revision record. If the edit changes critical instructions, audience, or priority, require a reason and generate a correction/update notification.
- Do not allow a publisher to change scope to a jurisdiction they do not control.
- Archive is a reversible visibility change, not physical deletion.
- Restore returns an archived record to draft by default; republishing requires a fresh authorization and valid dates.
- Avoid hard-delete in normal UI. If legal retention requires removal, use a restricted, audited retention workflow rather than a generic Delete button.
- Every create, edit, publish, schedule, archive, restore, expiry, and privileged read/export action should be auditable.

## 9. Search, filters, and list behavior

Publisher workspace:
- Search title/body and approved metadata within the publisher's scope.
- Filter by status, category, priority, scope, publisher, created date, publication date, scheduled date, and expiry date.
- Show pagination totals and loading/empty/error states.
- Display created, scheduled, published, and expiry timestamps clearly.
- Provide a preview of the exact recipient-facing content before publication.

Farmer/customer Updates:
- Show only eligible active published announcements.
- Sort urgent first, then newest publication time.
- Show title, priority, category, publisher identity/authority, publication time, expiry (if useful), and full body.
- Support search, pagination, and a clear empty state.
- Never show draft, scheduled, archived, or expired content in the active feed.

## 10. API contract to standardize

The repository currently has two frontend patterns: the newer staff page uses `PATCH /announcements/:id` with a status payload; the older workspace panel uses `POST /announcements/:id/publish` and `POST /announcements/:id/archive`. Consolidate these into one canonical contract, retaining old routes temporarily as compatibility aliases if the backend already exposes them.

Recommended contract:

- `GET /api/announcements` — role-scoped list; recipients receive active published items only.
- `POST /api/announcements` — create draft or authorized publication/schedule request.
- `GET /api/announcements/:id` — scope-checked detail.
- `PATCH /api/announcements/:id` — edit permitted fields or request a valid state transition.
- `POST /api/announcements/:id/publish` — explicit publish action (optional compatibility/action endpoint).
- `POST /api/announcements/:id/archive` — explicit archive action.
- `POST /api/announcements/:id/restore` — restore archived record to draft.
- `POST /api/announcements/:id/read` — mark recipient notification/read state.
- `POST /api/announcements/:id/acknowledge` — record required acknowledgement.
- `GET /api/announcements/:id/history` — authorized revision/audit history.

All routes require authentication. Authorization and scope checks belong in backend middleware/service logic, not just React navigation.

## 11. Security and reliability requirements

- Derive publisher identity, role, and geographic scope from the authenticated token/database record.
- Validate every input on the server; trim strings and enforce length/content limits.
- Prevent mass assignment of `publisherId`, `publishedAt`, `scopeLevel`, geographic IDs, status, and audit fields.
- Validate attachment size, MIME type, extension, and storage access; scan uploads where supported.
- Sanitize rendered content and prevent stored XSS.
- Rate-limit create/update/publish endpoints.
- Use transactions or reliable outbox/queue processing so publication and notification fan-out cannot silently diverge.
- Make scheduler and notification jobs idempotent.
- Log actor, action, record, timestamp, old/new state, and request correlation ID.
- Keep internal drafts and private recipient data out of public API responses.

## 12. Acceptance tests

1. Sector Vet can publish only to their assigned sector.
2. District Vet cannot publish to another district or a whole province.
3. Province Vet cannot publish nationally.
4. RAB Admin can publish nationwide.
5. Farmer and Customer cannot create, edit, publish, archive, or restore announcements.
6. Farmer receives only active published notices matching their registered location.
7. A scheduled notice is invisible before `publishAt` and becomes visible once due.
8. An expired or archived notice disappears from the active feed but remains in history.
9. Invalid expiry/publication dates are rejected.
10. Repeated scheduler runs do not duplicate publication or notifications.
11. Editing a published notice creates a revision and an audit entry.
12. A user cannot read an announcement by guessing its ID outside their scope.
13. Notification unread counts and read/acknowledgement state remain correct after refresh and on another device.
14. Search, filters, and pagination never leak records outside the caller's scope.

## 13. Notification delivery implementation added in this branch

The backend now has a shared service at `backend/src/services/announcementNotifications.js`:

- Resolves active farmer/customer recipients and authorized staff in the target jurisdiction or its descendant jurisdictions (e.g. province notices flow to district/sector staff) against the same geographic visibility rules used by announcement detail access.
- Excludes the publisher and NSG accounts from ordinary agricultural announcement delivery.
- Writes in-app notification records with `entityType: "announcement"` and the announcement ID as `entityId`.
- Uses a stable `dedupeKey` per announcement/recipient and MongoDB upserts so retrying publication does not create duplicate notifications.
- Prefixes urgent notice titles with "Urgent announcement".
- Sends notifications when an announcement is created as published, explicitly published, or saved/updated in published state. Re-saving a published announcement safely retries a previous failed fan-out.
- Adds an expiry filter to the farmer/customer active feed.
- Uses the same geographic visibility check for announcement detail access, preventing staff from reading another jurisdiction's unpublished records merely by guessing an ID.

The Notification model now has a sparse unique index on `dedupeKey`. Existing notification documents without that field remain valid.

The frontend `NotificationBell` already polls `GET /api/operations/notifications` every 30 seconds and supports read, unread, delete, and mark-all-read actions. Once the backend creates an announcement notification, it appears in that bell on the next poll (or refresh).

Automated tests were added at `backend/test/announcementNotifications.test.js` for sector/national recipient selection, inactive and out-of-region exclusion, urgent formatting, stable idempotency keys, and the notification bulk-write path using injected model doubles.

**Not yet implemented or proven by this change:** a background queue/outbox with automatic retries, scheduled publication, email/SMS/push delivery, announcement revision history, and a live production-database/browser end-to-end run. The current delivery is synchronous in the publish request and creates in-app notifications only. Production verification still requires a successful CI run and a controlled test announcement with test accounts in and outside the target region.

## 14. Current frontend observations

- `Frontend/src/pages/staff/AnnouncementsPublishPage.tsx` is the newer staff publishing UI. It has title/body, priority, draft/published status, publish/expiry dates, status/search/date filters, and edit/publish/archive/restore/delete actions.
- `Frontend/src/pages/FarmerFullPages.tsx` contains the Updates reader and an older shared announcement manager. Farmers/customers are read-only in that panel; staff roles sector/district/province/RAB receive management controls.
- `Frontend/src/PortalWorkspace.tsx` contains another legacy announcement panel with a `level` audience field and publish/archive action routes.
- The two management UIs use different endpoint/state patterns. Backend route/model behavior must be inspected and unified before claiming scheduled delivery, audience fan-out, acknowledgements, revision history, or full audit behavior is complete.


CI validation mirror: this branch carries the same frontend and backend implementation as PR #18 so the repository push workflow can run against the full change set.
