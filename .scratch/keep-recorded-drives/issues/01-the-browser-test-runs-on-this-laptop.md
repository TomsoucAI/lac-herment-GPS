# 01: The browser test runs on this laptop

**What to build:** the owner runs `python test/browser.py` on the Windows laptop and the full drive runs in Chrome, with the fake GPS and the network off. The same command still runs on Linux. Today the test names a Linux Chrome path and a Linux folder for its screenshots, and Python playwright is not installed on the laptop. The machine supplies both values, with defaults that work on Windows and on Linux. Playwright is installed at a pinned version, and the run instructions of the test name that version. The app does not change in this ticket.

Spec: `.scratch/keep-recorded-drives/spec.md`, "Browser test on Windows" and "Security check" (dependency).

**Blocked by:** None (can start immediately).

**Status:** done

**GitHub:** https://github.com/TomsoucAI/lac-herment-GPS/issues/18

**Owner verifies:** you run `python test/browser.py` in the repo. Each line starts with `ok`, no line starts with `FAIL`, and the command ends with exit code 0.

- [x] `python test/browser.py` ends with exit code 0 on the Windows laptop, and its real output is shown in the conversation.
- [x] The Chrome path and the screenshot folder come from the machine. No path of one system is the only choice in the test.
- [ ] The command still runs on Linux with no argument.
- [x] The run instructions of the test name the pinned playwright version and the install command.
- [x] The steps and the checks of the test of today are the same: no check is removed or weakened.
- [x] No file of the app changes (`index.html`, `app.js`, `nav.js`, `sw.js`).
- [x] The implementer reads the current Playwright documentation through Context7 before a change to a Playwright call.

## Comments

2026-12-24, build:

- Red before the change: `ModuleNotFoundError: No module named 'playwright'`, then, with playwright installed, `executable doesn't exist at /usr/bin/google-chrome`.
- Green after, on the Windows laptop: 12 `ok` lines, 0 `FAIL`, exit code 0. Node test: 13 pass, 0 fail.
- Linux: not run. The Ubuntu systems on the laptop have no Chrome, and its install needs the owner's password. The playwright 1.66.1 source looks for Chrome at `/opt/google/chrome/chrome` on Linux.
- Code review: Standards, no findings. Spec, no code defects; the Linux run is the one open item.
- Owner check, 2026-12-24: passed. Closed with the Linux run still not done.
