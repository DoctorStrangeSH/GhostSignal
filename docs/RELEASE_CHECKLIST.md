# Ghost Signal 1.0 — release checklist

This checklist is the finite release gate for the first public version. It does not add features to the 1.0 scope.

## Product scope

- [x] Two playable investigation packages are present: case 001 and case 002.
- [x] Each investigation has authored failed, partial, and perfect outcomes.
- [x] Investigation board, evidence, testimony provenance, NPC dialogue/memory, save/resume, replay, and case history are part of the current product.
- [x] Post-1.0 extension boundaries are documented in [POST_1_0_EXTENSION_GUIDE.md](POST_1_0_EXTENSION_GUIDE.md).
- [ ] Final approval of the tested candidate before the public 1.0 release.

## Technical and repository readiness

- [x] Package metadata declares version 1.0.0 and Node.js >=20.
- [x] MIT license metadata is declared in package.json.
- [x] MIT license text is present at repository root in LICENSE.
- [x] No tracked test reports, coverage output, temporary logs, or backup files were found in the repository tree during the release-preparation audit.
- [ ] Verify all six checks on the exact candidate commit in [PR #180](https://github.com/DoctorStrangeSH/GhostSignal/pull/180) before merging. Prior commits do not count for this gate.
- [x] Both cases were played through all authored endings. The regression audit checks all six collection cards after reload and verifies that failed endings remain readable in older saves.
- [x] README launch instructions and project status reviewed and aligned with current acceptance state.
- [x] Draft release notes and tag name `v1.0.0` prepared.
- [x] Supported launch command and Node.js 20+ requirement documented; final owner launch confirmation remains part of last acceptance step.

## Release delivery

- [ ] Merge PR #180 only after the current candidate passes the technical and playthrough checks and the repository owner approves merging.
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
