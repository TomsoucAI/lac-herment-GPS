# Coding Standards

`mattpocock-skills:code-review` reads this file on its Standards axis. It holds judgement calls only: if a linter, type checker or test can catch it, put it in that tool.

## Architecture

- A new service, database, queue, cache, framework, external SaaS, region or auth approach in the diff, with no 3-line ADR in the spec or `docs/adr/`, is a hard violation (Architecture Golden Rule 11).
- Identifiers, stored fields and network payloads use the terms in `GLOSSARY.md`. A synonym for a glossary term is a finding.
- The diff respects the accepted decisions in `docs/adr/`.

## Module design

- A module hides real complexity behind a small interface. These are findings (shallow modules, Golden Rule 5):
  - many thin interfaces over little behaviour
  - an interface with a single implementation, where nothing varies across the seam
- If each caller would configure a behaviour the same way (snap distance, reroute threshold, cue wording), the module holds it as a default.
- Parse external payloads into domain types at the boundary. Raw GPX, Overpass and OSRM responses stay inside the module that fetched them.
- A changed line that does not trace to the ticket (a drive-by refactor, reformat or comment edit) is a finding.
- Speculative code is a finding: a feature, option or setting that the ticket did not ask for, an abstraction with one use, or error handling for a state that the types or the domain make impossible.

## Tests

- Tests exercise the seam that the spec agreed. A mock of a private helper, or an assertion on internal call counts, is a finding.
- Mocks replace external boundaries only (GPS, network, clocks), with deterministic fixtures.

## Retro log

<!-- /retro appends repo-specific judgement calls below -->
