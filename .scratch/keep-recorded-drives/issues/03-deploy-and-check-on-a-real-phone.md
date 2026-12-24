# 03: Deploy and check on a real phone

**What to build:** the new app is on the public site and on the owner's phone, the owner has seen two recorded drives in one exported file on that phone, and the trip checklist matches the new behaviour. A push to `main` is the deploy, so the agent asks the owner for a yes before the push.

Spec: `.scratch/keep-recorded-drives/spec.md`, "Deploy" and "What this means for you".

**Blocked by:** 02 (The app keeps each recorded drive and exports all of them).

**Status:** ready-for-human

**GitHub:** https://github.com/TomsoucAI/lac-herment-GPS/issues/20

**Owner verifies:** on your phone, in the installed app, with network once so the update arrives: start guidance, walk 30 m outside, stop. Start again, walk 30 m, stop. Export. The file shows two tracks with two start times. Then do part A of the trip checklist.

- [ ] Both test commands pass on the commit that goes to `main`, and their real output is shown.
- [ ] The staged diff is scanned for keys, coordinates and place names before the commit.
- [ ] The owner says yes to the push in the conversation. Then the push to `main` is done.
- [ ] The public site serves the new cache version.
- [ ] The owner's phone shows two tracks in one exported file (the **Owner verifies** line).
- [ ] If the phone check fails: the agent reverts the change and raises the cache version again, after the owner's yes, while the phone still has network.
- [ ] The trip checklist in `.scratch/offline-trips/issues/08-the-app-of-today-on-real-phones.md` no longer says that a new start of guidance erases the recording. The second recorder stays in it.
