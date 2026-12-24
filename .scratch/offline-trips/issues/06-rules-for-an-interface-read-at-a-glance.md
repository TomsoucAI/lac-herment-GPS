# Rules for an interface read at a glance

Type: research
Status: resolved
GitHub: https://github.com/TomsoucAI/lac-herment-GPS/issues/7

## Question

Which accessibility and driver-safety rules apply to an app that a driver reads at a glance and hears by voice? Sources: the owner's course document on accessibility (a PDF outside the repo; the session that works this ticket gets its path from the owner), WCAG 2.2, and the published guidelines on driver distraction. Give a short list of rules that a screen can be checked against (text size, contrast, target size, glance time, voice, colour use), each with its source. Write the rules in our own words; copy no passage of the course document.

## Answer

Full findings with sources: `docs/research/glanceable-interface-rules.md` on the local branch `research/glanceable-interface-rules` (commit 1552035). Nothing was measured on a phone.

- 25 rules that a screen can be checked against: 18 for "while driving", 7 for "at home".
- While driving, the target is the car-platform guidelines, which are stricter than WCAG: a look of 2 s or less and 12 s in total per task; main text 32 px, second-level text 24 px; touch targets 76 px with 23 px gaps; contrast 4.5:1 for text and icons; light and dark themes; a reaction to each tap within 0.25 s.
- At home, the target is WCAG 2.2 AA plus 44 px touch targets.
- Quebec's SAAQ: a phone used for GPS must be mounted, show only driving information, not block the view, and be easy to use.
- Checks: axe-core and Lighthouse help with 7 rules, in part, and cannot read the map canvas. Small scripts can measure 6 more. A person judges the rest.
- Gaps in the code of today, read from the code: zoom is blocked; cue text is 19 px, the following cue 15 px, bottom labels 13 px; buttons are 48 to 56 px; the start button's contrast is 3.9:1; the theme is changed by hand; the banner is a live region that changes with each position, so a screen reader may talk over the app's voice.
- Not confirmed: that car sizes in dp are right as CSS px on a mounted phone; the status of the NHTSA phone guidelines; the exact text of the Quebec law section; how a screen reader mixes with the app's voice. The first and the last need a test on real phones in a parked car.