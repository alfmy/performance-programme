# Performance OS • Individual programming

A separate player-facing module for individual rehab, strength and development programmes. It shares the familiar Performance OS design direction without changing the existing wellness/RPE application.

## Development direction
1. Keep the existing player UX and the working programme.
2. Separate reusable exercise library, programme templates, specific player assignments and deterministic staff-approved rules.
3. Build a staff-only programme editor, including insertional and midportion Achilles variants; schedule fixed dates around team training and fixtures.
4. Add other clinician-reviewed templates (patellar tendon, adductor-related groin pain, proximal hamstring, rectus femoris) without assuming every condition uses the same protocol.
5. Introduce authenticated staff/player access, assignment snapshots, permissioned adherence reporting and per-player questionnaire switches only after club-approved privacy and access architecture.

This development branch separates data/rules from rendering. The approved-date list gates the proposed schedule. Progression proposals remain inactive until staff review. It adds a local draft editor, not accounts, clinical approval controls or persistence.

## Run locally
Serve this folder with a static HTTP server (e.g. `python3 -m http.server 8080`). Service workers require HTTPS or localhost. See AGENTS.md for checks.

No player identities or personal data belong in this public project. The player's day (check-in answers, sets, completed or stopped state) is kept in that phone's browser storage and, when saving is on, sent to a private staff sheet. Offline support caches only the generic app shell.

## Staff development preview
Run the local server and open `/staff/`. The calendar-first workspace combines club days and fixtures with approved and proposed individual sessions. Select a date to inspect one session; January draft doses can be edited in page memory, reverted, and reviewed but cannot be assigned or approved. Two versioned Achilles template drafts and the source registry are available behind disclosures. The player preview supports a guided check-in, one exercise/set at a time and the prescribed rest timer. It does not collect player details, apply templates or change approvals. It is not authenticated and must not be used for real clinical records. Do not include the staff folder in a player-only release bundle. Staff pages are excluded from the player PWA cache.

## Clearing a locked session
Dates in `CLEARANCE_DATES` (`assets/programme.js`) are visible but cannot be started until staff clear the player. After the practitioner confirms, add the date to `CLEARED_DATES`, regenerate the worker, run the checks and publish. Every personal link shares this plan, so clearing a date clears it for everyone.

## Releasing a locked player
Only an urgent answer (sudden severe pain, a pop or loss of push-off) locks every later session on that phone, across tabs and personal links. After any other stop or failed check-in, the next session stays open and its check-in decides. After the practitioner clears the player, copy the Session ID from the private sheet into `RELEASED_HOLDS` (`assets/programme.js`), regenerate the worker, run the checks and publish. IDs are random, so only that session is released. The lock lives in the phone's browser storage, so a new phone, another browser or cleared storage does not have it.

## Exercise media
`assets/media.js` is the shared reference registry and inline playback component. Stable exercise media IDs are independent of prescription. Images remain visible offline and until a clinician-approved video is registered. YouTube embeds are created only after an explicit Play action, use the privacy-enhanced domain and need internet. The third party receives the app's origin as required for embeds; no player records or answers are passed. If an embed is blocked, the user may choose the external YouTube link or close it and use the illustration. Local MP4/WebM video and animations use native controls and may be explicitly included in the offline cache (8 MB per asset, 24 MB total). The service worker supports byte ranges for cached media. The only candidate videos currently exist in `staff/media-candidates.js`; they are not published as player instructions. Review exact equipment, variation, range and tempo, obtain permission for club footage, and add an approved video record before publishing to the player. A full real-device playback test is required on release.

To build the owner-only staff QA Site, run `node scripts/build-staff-preview.mjs /path/to/checkout/dist`. This adds a separate fictional player preview with a test date, no install manifest and no service worker; it is **not the public player release**. For a real player release use the root app, real clock and regenerated service worker only.

## Insertional Achilles release (22 December)
Active Stage 2 HSR: confirmed dates 22, 24, 26 and 28 Dec; 5/10 maximum individual symptom ceiling, flat floor without heel drop, no calf stretching or deep dorsiflexion, and next-morning response no worse. Walking pain, increased symptoms, poor/uncertain recovery or pain above the ceiling trigger hold and staff review; Stage 1 is not automatically substituted. All later stage doses and January sessions remain proposed. The private calendar supports proposed corrections to existing approved sessions and drafts, with copyable change summaries for explicit clinical review and versioned republishing at the same link. No direct publish, storage of records or sharing of patient information.
