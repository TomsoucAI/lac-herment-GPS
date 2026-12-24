# Limits of an installed PWA

Type: research
Status: resolved
GitHub: https://github.com/TomsoucAI/lac-herment-GPS/issues/5

## Question

What do iPhone Safari (iOS 18.4 and later) and Android Chrome allow an installed PWA to do, from primary sources? Cover: how much data it can store and when the system deletes it; position updates with the app in front and with the screen locked; keeping the screen on; what happens when a person taps a link to the app in a messaging app (does it open the installed app, and does the installed app see the data?); sharing a file or a link through the share sheet, both ways. State for each fact whether only a real phone can confirm it.

## Answer

Full findings with sources, and a phone test checklist: `docs/research/installed-pwa-limits.md` on the local branch `research/installed-pwa-limits` (commit 16ba961). Range covered: iOS 18.4 to 27.3, Chrome for Android 160. Nothing ran on a phone.

- Links on iPhone: a tapped link never opens the installed app, and the installed app shares no storage with Safari. A trip must be carried by hand: copy the link and paste it in the app, or import a file. Best fit: the app accepts the pasted link itself.
- Links on Android: the installed app and Chrome share storage, and Chrome hands the link to the app. This fails when the default browser is not Chrome or when the messaging app opens links in its own browser.
- Position: no updates with the screen locked or the app in the background, on both systems. A recorded drive has holes when the screen goes off.
- Screen on: works in the installed iPhone app from iOS 18.4 and in Chrome. The system can refuse it, and `app.js` hides that refusal from the driver.
- Storage: up to about 60% of the disk on both. The installed iPhone app is exempt from the 7-day deletion; a Safari tab is not.
- Sharing: receiving a share works on Android only. Chrome for Android refuses to share a `.gpx` file.
- Possible faults in the code of today, read from sources and not reproduced: a WebKit bug before Safari 27.0 can lose a spoken cue with the cancel-then-speak pattern that `app.js` uses; an open report says speech does not start on an iPhone with the ring switch on silent; an open report says the download link that the trip export uses can trap a person in the installed iPhone app. These go to the checklist of "The app of today on real phones".
- Not confirmed: what iMessage, Messenger and WhatsApp do with a link and their maximum link length; whether a French (Canada) voice ships by default. "A trip in a link" tests these on real phones.