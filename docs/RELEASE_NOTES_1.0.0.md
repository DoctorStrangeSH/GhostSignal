# Ghost Signal 1.0.0 — release notes (draft)

> Draft for the first release. Publish only after the final owner acceptance and merge of PR #180.

## Overview

Ghost Signal is a noir detective game about investigations, testimony, evidence provenance, and the consequences of seeking the truth.

## Included in 1.0.0

- Two investigation packages: Case 001 and Case 002.
- Branching conversations and interrogations with character memory and reactions.
- Evidence inspection, documents, testimony provenance, and an investigation board for building and checking hypotheses.
- Narrative consequences, promises, relationships, and authored failed, partial, and perfect outcomes for both cases.
- Local save/resume, interrupted-dialogue restoration, replay, and case history.
- Responsive browser interface with desktop and mobile acceptance coverage.

## Technical

- Requires Node.js 20 or newer.
- Start locally with `npm start`.
- Open `http://127.0.0.1:4173` in a modern browser.
- No third-party npm dependencies are required for the local launch path.

## Verification

The PR #180 release candidate at `049959cc` (full SHA: `049959cc6d7a61175062f312a05017a605b972d7`) passed all seven registered GitHub Actions workflow runs, including quality checks, modal UX, responsive audit, Thomas promise acceptance, visual smoke, build/tests, and browser persistence.

## Known delivery boundary

Version 1.0.0 is a browser game served locally by the included Node.js server. An EXE, desktop installer, or standalone desktop build is not included in this release.

## Release status

Not yet published. Final owner playthrough of both investigations is the last acceptance gate. The release tag is planned as `v1.0.0`.
