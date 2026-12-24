# Spec: keep each recorded drive

Status: ready-for-agent
GitHub: https://github.com/TomsoucAI/lac-herment-GPS/issues/17

## What this means for you

**The change.** Today the app keeps one recording of your drive. When you start guidance again, the app erases that recording. After this change, the app keeps each drive. "Exporter mon trajet" gives one GPX file that holds all of them, one track per drive, each named with the date and time of its start.

**What it touches.**

- The start of guidance ("Guide-moi au chalet" and "Trajet du retour").
- The "Exporter mon trajet" button and the file that it makes.
- The data that the app saves on the phone: one new saved item for the older drives.
- The browser test, so it can run on this Windows laptop.
- The offline cache version, so each phone gets the new app.

It does not touch guidance, cues, voice, the map, rerouting, the route, the approach or the forest roads.

**What could break.**

- The export, if the new file has a fault. The proof below reads the exported file.
- A recording that a phone holds today, if the change loses it. The proof below starts from a phone that holds one.
- Each phone gets the new version the next time the app opens with network. This is 4 days before the drive of 2026-12-28, and no real phone tests it before you leave. Do part A of the trip checklist after the deploy.

**The proof that it works.**

- `node --test test/nav.test.js` passes, with a new test: two recorded drives go in, one GPX file with two named tracks comes out.
- `python test/browser.py` passes on this laptop, with new steps: a phone that already holds a recording drives in, stops, drives back, stops, closes and opens the app, then exports. The file must hold all three drives.
- You verify on your phone: two short starts of guidance at home, then one export, and the file shows two tracks.

**Your decisions.**

| Decision | Door |
|---|---|
| Deploy before the trip of 2026-12-28. | Two-way: a revert and a new cache version put the old app back, on each phone that has network. |
| The app keeps all drives and has no delete button. | Two-way: a delete button can come later. |
| One export file for all drives, not one file per drive. | Two-way. |
| Python playwright is installed on this laptop for the browser test. | Two-way: `pip uninstall playwright`. |

**Before and after.**

```mermaid
flowchart LR
  subgraph Before
    A1[Drive in] --> B1[One recording]
    C1[Start the drive back] -->|erases| B1
    B1 --> D1[Export: the last drive only]
  end
  subgraph After
    A2[Drive in] --> B2[Current recording]
    C2[Start the drive back] -->|moves it to| E2[Kept drives]
    C2 --> B2
    B2 --> D2[Export: all drives, one track each]
    E2 --> D2
  end
```

## Problem Statement

A person drives to the cabin with guidance on. The app records the drive. At the cabin, the person presses "Trajet du retour" for the way back, and the recording of the way in is gone. The person did not ask for that and the app did not say it.

The recording matters. The owner needs real recorded drives to measure the road data, and a drive to the cabin happens a few times a year. On an iPhone the export may also fail (an open report, not yet reproduced on a phone). In that case the person must choose between the recording and the guidance back.

How the app behaves today:

- A real start of guidance empties the recording (`app.js:128`). The preview does not touch it (`app.js:124-126`).
- A point enters the recording when the GPS accuracy is under 40 m and the car moved more than 12 m (`app.js:149`).
- The recording is saved on the phone every 20 points (`app.js:149`) and when guidance stops, if it has 2 points or more (`app.js:136`).
- The export writes one track named "Mon trajet" to a file `mon-trajet.gpx` (`app.js:86-87`).
- The export button is off when the recording has fewer than 2 points (`app.js:39`).
- When the app opens, it loads the saved recording (`app.js:274`).

## Solution

A start of guidance never erases a recorded drive. The app moves the recording before it to a list of kept drives, then starts a new recording. The export writes all the kept drives and the current recording to one GPX file, oldest first, one track per drive. Each track is named with the local date and time of the start of the drive.

A recording that a phone holds today stays as it is. It becomes a kept drive at the next start of guidance.

## User Stories

1. As a driver, I want the recording of my drive in to stay when I start the drive back, so that I do not lose it.
2. As a driver, I want each start of guidance to make a new recorded drive, so that the way in and the way back stay apart.
3. As a driver, I want one export that gives me all my recorded drives, so that I do not have to export at the cabin.
4. As a driver, I want each drive in the exported file to have the date and time of its start as its name, so that I can tell the drives apart.
5. As a driver, I want the drives in the file in the order that I drove them, so that the file reads as my trip.
6. As a driver whose export failed, I want to start the guidance back with no loss, so that I can export later at home.
7. As a driver who stops guidance for fuel and starts it again, I want both parts kept, so that the whole way is in the file.
8. As a driver who starts and stops guidance without moving, I want no empty drive in my file, so that the file holds real drives only.
9. As a driver, I want my recorded drives to be there after I close and open the app, so that a closed app loses nothing.
10. As a driver, I want my recorded drives to be there with no network, so that the cabin is not a place where I lose data.
11. As a driver whose phone restarts during a drive, I want the drives before that one intact, and the current one intact up to its last save, so that a restart costs me a short piece at most.
12. As a person who already has a recording in the app of today, I want it to be in my next export after the update, so that the update costs me nothing.
13. As a driver, I want the preview to leave my recorded drives alone, so that a test at home does not add or remove a drive.
14. As a driver, I want the export button to be on when I have one recorded drive or more, so that I know there is something to export.
15. As a driver, I want the export button to be off when I have no recorded drive, as it is today, so that I get no empty file.
16. As a driver, I want the exported file to open in other map tools, so that I can look at my drive.
17. As a driver, I want each point to keep its time in the file, as today, so that a tool can show my speed and my stops.
18. As a driver, I want guidance to start as fast as today, so that keeping the drives does not make me wait.
19. As a driver, I want guidance to start even if the phone cannot save the kept drives, so that a storage fault never blocks my way home.
20. As a friend who uses the app, I want the update to arrive by itself when I open the app with network, so that I do nothing.
21. As the owner, I want the kept drives to stay on my phone only, so that no drive goes to a server or to the public site.
22. As the owner, I want the file name to stay `mon-trajet.gpx`, so that the trip checklist stays true.
23. As the owner, I want the browser test to run on my Windows laptop, so that both tests run before each deploy, as `CLAUDE.md` asks.
24. As the owner, I want the test data to be a made-up grid far from the real area, so that the public repo shows nothing about my route.

## Implementation Decisions

**Domain term.** Add **Recorded drive** to `GLOSSARY.md`: the positions that the app records during one run of guidance, from its start to its stop. Avoid: trail, trace, track. A trip can have many recorded drives. The build uses `domain-modeling` for this edit.

**What is stored.**

- The current recording keeps its saved item and its save rhythm of today (`app.js:149`, `app.js:136`). Its size per save does not grow with the number of drives.
- One new saved item holds the kept drives: a list, oldest first. Each kept drive has its start time and its points. A point keeps the shape of today: latitude, longitude, time (`app.js:149`).
- The start time of a drive is the time of its first point.

**At a real start of guidance.**

- If the current recording has 2 points or more, the app adds it to the kept drives and saves the kept drives. Only then does it empty the current recording.
- If the current recording has fewer than 2 points, the app drops it. This is the rule of today for what is worth saving (`app.js:136`).
- The app does not wait for the save before guidance starts. If the save fails, the kept drive stays in memory for this run of the app, and guidance continues.
- The preview changes nothing here (`app.js:124-126`).

**No migration step.** A phone that holds a recording from the app of today needs no conversion. That recording is the current recording, and the next start of guidance keeps it by the rule above.

**When the app opens.** It loads the kept drives with the other saved data (`app.js:274`). A phone with no kept drives gets an empty list.

**The export.**

- The file holds the kept drives, then the current recording if it has 2 points or more. One track per drive.
- Each track name is the local date and time of the start, as `YYYY-MM-DD HH:mm`.
- Each point keeps its time in UTC, as today (`app.js:86`).
- The file name, the file type and the way the file is handed to the phone do not change (`app.js:87`).
- The button is on when the file would hold one drive or more. It replaces the test of today (`app.js:39`).

**Seams.** Both seams exist. Nothing new varies across them.

- The logic module `nav.js` gets one new pure function on its interface: a list of recorded drives goes in, the GPX text comes out. The GPX text is built in `app.js` today (`app.js:86`); it moves, so that the node test can reach it. `app.js` keeps the storage and the button.
- The whole app, driven by the browser test with a fake GPS and the network off. This seam covers the storage and the start of guidance.

**Browser test on Windows.** The test names a Linux Chrome path and a Linux folder for its screenshots (`test/browser.py:4`, `test/browser.py:21`). Both become values that the machine supplies, with a default that works on this laptop and on Linux. Python playwright is installed on the laptop with pip. It is a development tool for a test that exists; it adds no component to the app.

**Deploy.** The cache version in `sw.js` goes up by one (`sw.js:2`), as `CLAUDE.md` asks for each deploy. A push to `main` is the deploy.

## Testing Decisions

A good test here checks what a person gets: the exported file and the state of the button. It does not check how the app holds the drives in memory or how many times it saves.

- **`nav.js`, node test.** New test for the GPX function: two drives in, one file out with two tracks in order, the right names, the points and their times. One more case: an empty list gives a file with no track. Prior art: the tests in `test/nav.test.js` use a made-up grid and plain asserts (`test/nav.test.js:3-10`).
- **Whole app, browser test.** New steps in `test/browser.py`, after the steps of today:
  1. Before the first start of guidance, the test puts a recording in the phone's storage in the shape of today, to stand for a phone that updates.
  2. The steps of today already start guidance several times (`test/browser.py:35`, `test/browser.py:41`, `test/browser.py:42`). Each start with 2 points or more must add a drive.
  3. The test reloads the page with the network off, then presses the export button and captures the file.
  4. The file must hold the old recording and each drive, in order, and the preview must have added none.
- The fake GPS and the blocked network are the only mocks, as today (`test/browser.py:22-24`).
- The implementer reads the current Playwright documentation through Context7 for the way to capture a downloaded file, before writing that step.
- **Owner verifies:** on your phone, after the deploy: start guidance, walk 30 m outside, stop; start again, walk 30 m, stop; export. The file shows two tracks with two start times.

## Out of Scope

- A button to delete recorded drives. Parked. A recorded drive holds one point per 12 m of road, so about 8 000 points per 100 km; this is small next to the storage that the phone gives the app.
- A fix for the possible export failure on iPhone. Only a real phone can show whether the fault exists. The trip checklist tests it, and a second recorder app is the backup.
- A list of the recorded drives on the screen, or a count on the button.
- A new label for the export button.
- One file per drive.
- Recording with the screen locked. The phone does not allow it.
- The use of a recorded drive to correct a trip. This belongs to the wayfinder map "offline trips to any cabin".
- A warning when the app cannot keep the screen on.

## Further Notes

- The trip checklist is in `.scratch/offline-trips/issues/08-the-app-of-today-on-real-phones.md`. After this change, its warning "export each drive before you start the next one" is no longer needed, but it does no harm. Update the checklist when this change is deployed.
- `CLAUDE.md` says "No new features without asking". The owner asked for this change on 2026-12-24.
- No coordinate, no GPX and no place name enters the tests, the tickets or the commits.
- The node test passed before this spec: 13 tests, 0 failures, on 2026-12-24. The browser test did not run on this laptop: playwright is not installed.

## Security check

No new entry point. One kind of data that exists already is kept for longer.

- **Trust boundaries:** none new. A recorded drive goes from the phone's GPS to the phone's storage, then to a file that the person exports by hand. No recorded drive goes over the network. Control: the app has no code that sends one, and the browser test runs the export with the network off.
- **Personal information:** the recorded drives. They are the positions and times of a person, so they are personal information (Loi 25). The app collects them today; this change keeps all of them, not only the last one.
  - Why: the person exports them, and the owner measures the road data with them.
  - Where: in the app's storage on the person's own phone. Never on a server, never in the repo.
  - How long: until the person removes the app or its data. No delete button yet (see Out of Scope).
  - Who can see them: the person who holds the phone, and each person to whom they send the exported file.
- **Abuse cases:**
  - A person runs the preview → no drive is added and none is removed.
  - A phone holds a recording from the app of today, and the person starts guidance → the old recording is in the next export.
  - The save of the kept drives fails at a start of guidance → guidance starts, and no drive is sent anywhere.
- **Dependency:** Python playwright, a development tool on the owner's laptop. Microsoft maintains it. It drives a local Chrome against local files. The ticket pins its version in the test's run instructions.
- **One-way doors:** none.

## Complexity check

Rules reviewed: all 12 of `~/.claude/rules/architecture-golden-rules.md`.

- **Rule 3 (no extra datastore):** complies. The kept drives go in the store that the app already uses on the phone.
- **Rule 5 (no premature abstraction):** complies. One function moves to the logic module, where a second caller exists: the node test. No new module, no new interface layer.
- **Rule 8 (caching):** complies. Only the version of the existing offline cache changes.
- **Rule 11 (ADR for a new component):** no new component in the app. Python playwright is a development tool that the existing browser test already needs (`CLAUDE.md`, "`test/browser.py` ... needs Python playwright and Chrome").
- **Rule 12 (modular monolith):** complies. Static files, no backend.
- Rules 1, 2, 4, 6, 7, 9 and 10 do not apply: no server, no queue, no plugin system, no region, no auth, no AI at run time.

Exceptions: none.
