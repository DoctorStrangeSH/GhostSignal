# Ghost Signal 1.0 — release checklist

This checklist is the finite release gate for the first public version. It does not add features to the 1.0 scope.

## Product scope

- [x] Two playable investigation packages are present: case 001 and case 002.
- [x] Each investigation has authored failed, partial, and perfect outcomes.
- [x] Investigation board, evidence, testimony provenance, NPC dialogue/memory, save/resume, replay, and case history are part of the current product.
- [x] Post-1.0 extension boundaries are documented in [POST_1_0_EXTENSION_GUIDE.md](POST_1_0_EXTENSION_GUIDE.md).
- [ ] Final owner playthrough of both investigations. This is intentionally the last acceptance step.

## Technical and repository readiness

- [x] Package metadata declares version 1.0.0 and Node.js >=20.
- [x] MIT license metadata is declared in package.json.
- [x] MIT license text is present at repository root in LICENSE.
- [x] No tracked test reports, coverage output, temporary logs, or backup files were found in the repository tree during the release-preparation audit.
- [x] Full CI passed on PR #180 commit `049959cc6d7a61175062f312a05017a605b972d7` (all seven workflow runs successful).
- [x] README launch instructions and project status reviewed and aligned with current acceptance state.
- [x] Draft release notes and tag name `v1.0.0` prepared.
- [x] Supported launch command and Node.js 20+ requirement documented; final owner launch confirmation remains part of last acceptance step.

## Release delivery

- [ ] Do not merge PR #180 until the final owner playthrough is accepted.
- [ ] Do not create or publish tag `v1.0.0` before acceptance.
- [ ] Merge the accepted PR into `main`.
- [ ] Verify CI on the resulting `main` commit.
- [ ] Publish GitHub release `v1.0.0` with final release notes and source archive.

## Product delivery format

Ghost Signal 1.0 is a browser game served locally by the included Node.js static server. The supported launch path is:

```bash
npm start
```

Then open `http://127.0.0.1:4173`.

An EXE, desktop installer, or standalone desktop build is not part of the currently documented 1.0 delivery scope.

## Release rule

The project is complete when the checklist above is closed. New cases, large features, optional integrations, and architectural experiments belong to post-1.0 backlog and must not extend this release gate.
