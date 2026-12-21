# Performance OS • Individual programming

A separate player-facing module for individual rehab, strength and development programmes. It shares the familiar Performance OS design direction without changing the existing wellness/RPE application.

## Development direction
1. Keep the existing player UX and the working programme.
2. Separate reusable exercise library, programme templates, specific player assignments and deterministic staff-approved rules.
3. Build a staff-only programme editor, including insertional and midportion Achilles variants; schedule fixed dates around team training and fixtures.
4. Add other clinician-reviewed templates (patellar tendon, adductor-related groin pain, proximal hamstring, rectus femoris) without assuming every condition uses the same protocol.
5. Introduce authenticated staff/player access, assignment snapshots, permissioned adherence reporting and per-player questionnaire switches only after club-approved privacy and access architecture.

This development branch separates data/rules from rendering. The approved-date list gates the proposed schedule. Progression proposals remain inactive until staff review. It does not add a staff editor, accounts or persistence.

## Run locally
Serve this folder with a static HTTP server (e.g. `python3 -m http.server 8080`). Service workers require HTTPS or localhost. See AGENTS.md for checks.

No player identities or personal data belong in this public project. Entries in the prototype are held in page memory only and never sent to staff. Offline support caches only the generic app shell.

## Staff development preview
Run the local server and open `/staff/`. This separate, read-only view contains two versioned Achilles template drafts (insertional and midportion), a source registry with findings and evidence limitations, and an assignment review view derived from the current generic programme. It does not collect player details, apply templates or change approvals. It is not authenticated and must not be used for real clinical records. Do not include the staff folder in a player-only release bundle. Staff pages are excluded from the player PWA cache.
