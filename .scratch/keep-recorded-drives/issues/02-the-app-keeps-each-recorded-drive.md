# 02: The app keeps each recorded drive and exports all of them

**What to build:** a person drives in with guidance, stops, and starts guidance again for the way back. The recorded drive of the way in is kept. "Exporter mon trajet" gives one file `mon-trajet.gpx` that holds each recorded drive, oldest first, one track per drive, each named with the local date and time of its start. A recording that a phone holds from the app of today is in the next export, with no conversion step. The preview adds no drive and removes none.

The whole path is in this ticket: the function that turns recorded drives into GPX text, in the logic module, with its node test; the kept drives in the phone's storage; the start of guidance; the export button; the new steps of the browser test; the term "Recorded drive" in `GLOSSARY.md` (through `domain-modeling`); the next cache version.

Spec: `.scratch/keep-recorded-drives/spec.md`. The sections "Implementation Decisions" and "Testing Decisions" hold the storage shape, the rules at a start of guidance, the export rules and the two seams. Follow them; do not invent another shape.

**Blocked by:** 01 (The browser test runs on this laptop).

**Status:** done

**GitHub:** https://github.com/TomsoucAI/lac-herment-GPS/issues/19

**Owner verifies:** you run `node --test test/nav.test.js` and `python test/browser.py`, and both pass. The node test shows 14 tests or more with 0 failures (13 today). The browser test shows a new `ok` line that says the exported file holds each drive.

- [x] Node test, red first: two recorded drives go in; the GPX text has two tracks in order, each with its start time as name, and each point keeps its time. An empty list gives a file with no track.
- [x] A real start of guidance with a current recording of 2 points or more adds that recording to the kept drives. A recording with fewer than 2 points is dropped.
- [x] The kept drive is saved before the current recording is emptied.
- [x] The kept drives are there after the app closes and opens with no network.
- [x] The export holds the kept drives, then the current recording if it has 2 points or more. The file name and the file type are the same as today.
- [x] The export button is on when the file would hold one drive or more, and off in the other case.
- [x] Abuse case, test red first: the preview runs → the number of drives in the export is the same before and after.
- [x] Abuse case, test red first: the phone holds a recording in the shape of today and the person starts guidance → that recording is in the next export.
- [x] Abuse case, test red first: the save of the kept drives fails at a start of guidance → guidance starts, and the kept drive is in an export made in the same run of the app.
- [x] The browser test captures the exported file after a reload with the network off, and checks its tracks. The implementer reads the current Playwright documentation through Context7 for the download capture.
- [x] `GLOSSARY.md` has the term "Recorded drive", and the new stored item and the new identifiers use it.
- [x] The cache version goes up by one.
- [x] Both test commands pass, and their real output is shown in the conversation.
- [x] The tests use the made-up grid only. No real coordinate, no GPX of a real place and no place name is in the diff.
- [x] Nothing is pushed to `main`. The deploy is ticket 03.

## Comments

2026-12-24, build (branch `keep-recorded-drives-02`):

- Green: browser test, 23 `ok` lines, 0 `FAIL`, exit code 0. Node test: 15 pass, 0 fail.
- Red before the change: `N.gpxFromRecordedDrives is not a function` (both node tests); `FAIL the exported file holds each drive after a reload, offline: [('Mon trajet', 2)]` (also the phone that holds a recording of today).
- Red against copies with one deliberate fault each, because the app of today cannot fail these checks: the preview, the failed save, guidance that starts when the save fails, the app that closes just after a start, the short recording, the export button.
- The kept drive and the empty current recording go to storage in one transaction, so a phone that stops there holds the drive once.
- Code review: Standards, no hard violation. Spec, nothing missing and no scope creep. Fixed after the review: names in the GPX function, one inexact comment.
- Known gap, allowed by the spec: after a failed save, the kept drive is in memory only. The next recorded drive overwrites its stored copy, so it is lost if the app closes before a later save works.
- Parked: rename `S.trail` in memory to the glossary term. The stored name must stay, or phones lose the recording they hold.
- Owner check, 2026-12-24: passed. Closed.
