# Performance OS: Individual programming

## Boundaries
- Work on the separate performance-programme repository. Never modify production Performance OS wellness/RPE, its data, or the live deployment without explicit authorization.
- Preserve the existing player-facing mobile experience: Today, Calendar, Progress; clear prescribed sessions, exercise instructions on demand, set-by-set tracking, familiar brand, accessible touch targets and text zoom.
- This is a public, generic programme. Do not put player identities, medical records, credentials, actual symptom records or confidential staff data into the repository. No persistence or data transmission until club-approved secure access and appropriate clinical permissions are designed.
- Programme dates, doses, pain ceilings and alternatives must be practitioner-approved. No autonomous diagnosis, progression, return-to-play clearance, or unapproved replacement sessions. Never publish provisional prescriptions as assigned sessions.
- All loading dates are fixed. Previewing a future session must not allow starting it. No Achilles check-in on unassigned days. Clearly indicate when staff must be contacted; a stopped session emails the sheet owner once it reaches the sheet; this does not replace direct contact.
- Offline cache contains only public static assets. Do not automatically reload an active session. Regenerate the worker after every public asset edit.

## Development
Use assets/programme.js as the pure data and decision layer; assets/player.js renders the experience. APPROVED_DATES controls which proposed prescriptions are executable. Do not make a later block executable without explicit staff approval. Before a release run:

    node --test tests/*.test.cjs
    node --check assets/programme.js
    node --check assets/player.js
    node scripts/generate-offline-worker.mjs
    node scripts/test-offline.mjs

Test browser and home-screen offline behavior before release. Never assume simulated cache tests prove iOS behavior.

## Evidence and staff preview
`staff/templates.js` holds versioned generic template drafts and a linked evidence registry. Identify the study population and limitations separately from local prescription settings. Do not claim a clinical template has been signed off merely because its references were checked. `staff/` is an unauthenticated development preview only; local draft edits never assign, approve, persist or alter the frozen programme. Never publish it as an actual clinical staff workspace. Exclude it from player-only release bundles and offline caches. No player or confidential staff information.

## Exercise media safety and release
Use stable exercise media IDs plus the shared `assets/media.js` registry. Unreviewed external video candidates belong only in the staff preview; no patient-facing embed, third-party thumbnail, or request until a practitioner has reviewed the exact exercise and the player explicitly selects Play. Do not copy or download YouTube footage. Local approved videos must be permissioned, bounded in size and optionally explicitly cached. Offline must retain the illustration and prescribed wording. Rebuild the worker and test byte-range support after a public asset change. Never package the staff media candidates in the player release.

## UX contract
Default staff view is a calendar with selected-date details and visible status labels. Keep template evidence and progression rationale collapsed on demand. Any editable draft must be clearly separated from approved prescriptions and must never mutate programme.js. The player check-in shows urgent symptoms first, then one question at a time; the session displays one exercise and one actionable set with a prescribed rest timer. Preserve the deterministic approved-date and symptom rules, error prevention, meaningful labels, text zoom, 44px primary controls, reduced motion and initial skeleton. Staff QA build has a fictional clock only; exclude it from the real player deployment.
