# 02: The app keeps each recorded drive and exports all of them

**What to build:** a person drives in with guidance, stops, and starts guidance again for the way back. The recorded drive of the way in is kept. "Exporter mon trajet" gives one file `mon-trajet.gpx` that holds each recorded drive, oldest first, one track per drive, each named with the local date and time of its start. A recording that a phone holds from the app of today is in the next export, with no conversion step. The preview adds no drive and removes none.

The whole path is in this ticket: the function that turns recorded drives into GPX text, in the logic module, with its node test; the kept drives in the phone's storage; the start of guidance; the export button; the new steps of the browser test; the term "Recorded drive" in `GLOSSARY.md` (through `domain-modeling`); the next cache version.

Spec: `.scratch/keep-recorded-drives/spec.md`. The sections "Implementation Decisions" and "Testing Decisions" hold the storage shape, the rules at a start of guidance, the export rules and the two seams. Follow them; do not invent another shape.

**Blocked by:** 01 (The browser test runs on this laptop).

**Status:** ready-for-agent

**GitHub:** https://github.com/TomsoucAI/lac-herment-GPS/issues/19

**Owner verifies:** you run `node --test test/nav.test.js` and `python test/browser.py`, and both pass. The node test shows 14 tests or more with 0 failures (13 today). The browser test shows a new `ok` line that says the exported file holds each drive.

- [ ] Node test, red first: two recorded drives go in; the GPX text has two tracks in order, each with its start time as name, and each point keeps its time. An empty list gives a file with no track.
- [ ] A real start of guidance with a current recording of 2 points or more adds that recording to the kept drives. A recording with fewer than 2 points is dropped.
- [ ] The kept drive is saved before the current recording is emptied.
- [ ] The kept drives are there after the app closes and opens with no network.
- [ ] The export holds the kept drives, then the current recording if it has 2 points or more. The file name and the file type are the same as today.
- [ ] The export button is on when the file would hold one drive or more, and off in the other case.
- [ ] Abuse case, test red first: the preview runs → the number of drives in the export is the same before and after.
- [ ] Abuse case, test red first: the phone holds a recording in the shape of today and the person starts guidance → that recording is in the next export.
- [ ] Abuse case, test red first: the save of the kept drives fails at a start of guidance → guidance starts, and the kept drive is in an export made in the same run of the app.
- [ ] The browser test captures the exported file after a reload with the network off, and checks its tracks. The implementer reads the current Playwright documentation through Context7 for the download capture.
- [ ] `GLOSSARY.md` has the term "Recorded drive", and the new stored item and the new identifiers use it.
- [ ] The cache version goes up by one.
- [ ] Both test commands pass, and their real output is shown in the conversation.
- [ ] The tests use the made-up grid only. No real coordinate, no GPX of a real place and no place name is in the diff.
- [ ] Nothing is pushed to `main`. The deploy is ticket 03.
