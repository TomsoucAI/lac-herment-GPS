# The app of today on real phones

Type: task
Status: claimed
GitHub: https://github.com/TomsoucAI/lac-herment-GPS/issues/9

## Question

Does the app of today work on a real Android phone and a real iPhone? The owner runs the "Not verified yet" list of `CLAUDE.md` from a precise checklist: GPS, voice, screen staying on, GPX import, offline reopening, trip export. The answer records pass or fail per item and per phone, with the phone model and the system version.

## Comments

### Checklist for the drive of 2026-12-28

One drive answers two tickets: this one, and "Real recorded drives". Write **pass**, **fail** or **not tested** for each numbered item, per phone, with a few words on what you saw. Write no place name and no coordinate in this file.

Phones: write the model and the system version of each phone (Android: Settings, About phone. iPhone: Settings, General, About).

Three facts about the app of today decide the order of the steps:

- The app records your drive only while guidance runs ("Guide-moi au chalet" or "Trajet du retour"), and only with the screen on and the app in front.
- The app keeps each recorded drive. One export gives one file with all of them, one track per drive, named with its start date and time.
- The export can fail on a phone (item 16). Thus a second recorder runs on each drive.

#### A. At home, with internet (do this 1 or 2 days before)

1. Install: the app is on the Home Screen and opens from its icon. On iPhone, do all the next steps in the installed app, not in Safari.
2. GPX import: "Ajouter" takes the GPX from Files (iPhone) or Downloads (Android). The row shows a distance and a number of turns.
3. "Chemins forestiers autour", "Enregistrer": the row gets its green mark.
4. "Route d'ici à l'entrée", "Enregistrer", done at the place you leave from: green mark.
5. "GPS", "Tester": write the accuracy in metres that the row shows.
6. Offline reopening: airplane mode on, close the app fully, open it again. The 4 saved rows are still green.
7. Voice offline: still in airplane mode, volume up, "Aperçu du trajet". You hear French turn instructions to the end. Write if the voice is Quebec French, France French, or another language.
8. iPhone only: repeat item 7 with the ring switch on silent. Do you still hear the voice?
9. Short cues: in the preview, when two turns are close together, are both spoken?
10. Second recorder: install a GPS recorder app that exports GPX and works with no network, on the phone or on a second device. Record a 5-minute walk and export it, to prove that it works before the trip. This is the backup, not part of the test.

#### B. On the drive in (a passenger writes the notes, or you write them at the cabin)

Before you leave: phone plugged in, on a mount, volume up. Start the second recorder first. Then press "Guide-moi au chalet".

11. Real GPS: the position follows the car on the map, on the highway and on the forest roads. Write where it jumped or stopped, in words such as "under heavy trees", with no place name.
12. Voice on the road: each turn is spoken early enough. Write each turn that was late, missing or wrong. If the phone is on the car's Bluetooth, write that too.
13. Screen stays on: the screen never turns off by itself during the whole drive. Write the drive time. Write if battery saver or Low Power Mode was on.
14. Lock test, once, on a straight and safe part (the passenger does it): lock the screen for one minute, then unlock. Do the position and the voice come back? The recording will have a hole there; write the time of day.
15. No network: when the signal is gone, the map, the position and the voice continue.
16. Arrival: the app says that you arrived, at the right place.

#### C. At the cabin

17. Press "Arrêter", then "Exporter mon trajet". Does a file `mon-trajet.gpx` arrive in Files or Downloads? On iPhone, write if the app gets stuck on a blank page or a page with no way back. If the export fails, you can still start the drive back: the app keeps the recorded drive, and you can export it later. Stop the second recorder and export its file too.
18. Rename the file so the route and the direction are clear (for example `route1-in-android.gpx`). The file holds each recorded drive on the phone, the short test walks included. Keep it on the phone. Do not send it to a public place.

#### D. On the drive back

Start the second recorder, then "Trajet du retour". Repeat items 11 to 15, then:

19. The return cues: write each instruction that was wrong or missing. The return trip uses computed cues only.
20. At the end: "Arrêter", "Exporter mon trajet", rename (for example `route1-in-and-out-android.gpx`).

#### E. Back home

21. Copy all the GPX files (the app's and the second recorder's) to one folder outside the repo, and give the folder path in the chat. This resolves "Real recorded drives".

Open point for the owner: the map names route 1 and route 2 in zec A. One trip in and out gives one route, or two if the way back takes the other route. Decide before the trip which route each direction takes, and who drives the second phone type if a friend comes.
