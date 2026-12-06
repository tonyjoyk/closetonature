# Close to Nature: project instructions

Helps people find the animals that live around them, and learn how to spot them.

## Product in short

- **Problem:** people love animals but don't know which animals live near them or how to observe them.
- **Users:** parents with kids; people planning wildlife trips. Tone: simple and friendly.
- **Layout:** left half is a map (asks for location access); right half is a list of animals found in the area.
- **Markers:** round, with a pointer arrow and the animal's photo inside. Placed where the animal is actually found in the state (national parks, sanctuaries), not at the user's location.
- **List → map:** hovering a list tile highlights that animal's markers.
- **Detail panel:** clicking a tile opens the animal detail on the right; the list collapses to a sidebar (like an artifact panel squeezing a chat).
- **Animal detail fields:**
  - one image;
  - common name + scientific name, linked to Wikipedia;
  - Risk of extinction, 1–10, from the IUCN Red List;
  - Chance of spotting, 1–10, our own formula; "(how)" jumps to the How to Spot section;
  - Population trend, −2..+2; "(see trend)" jumps to a 5-year trend chart;
  - Favorite food (later: links to food pages);
  - Close relatives (max 5); Other places found (max 5);
  - How to spot.

## MVP scope locks (do not widen without the owner's decision)

- Kerala and Goa.
- Mammals, birds, reptiles, amphibians only.
- Desktop first. Phone visitors get a note and a readable animal page, with no map.
- One image per animal.
- Look: Contour V1 (owner's decision, 5 Dec 2026). Paper UI, one blue accent, the coloured relief map, animal photos and characters in natural colour. Tokens and rules: DESIGN.md.
- Eight signature animals roam the map near the parks where they live, with a budget that stops crowding and a Pause control. They appear from the first zoom step in, not at the view of the whole state, so the big parks keep their photo pins (owner's decision, 6 Dec 2026). Rules: docs/research/2026-12-05-character-study/. No guide characters yet.
- Data correctness and usability come first. Data must be easy to source, populate and refresh over time.
- Non-commercial and open source: MIT for code, CC BY 4.0 for our text, data and art (LICENSE, LICENSE-content.md, NOTICE.md).
- Facts not yet checked by a person show "Draft, not checked yet". The site stays out of search engines until they are checked.
- Every animal is shown at park level, including animals at risk from poaching. Nothing is more precise than park level.
- No scientific names on screen. Nothing works only on hover. English only. No safety tips or kid mode. Venomous snakes carry the one word "Venomous" under their name, as a fact, with no advice (owner's decision, 6 Dec 2026). Riskier ways to see an animal go last, with a short risk note.
- Visitors flag mistakes through "Flag for review". Each flag is saved as a spreadsheet row.
- Final screens: docs/design/README.md. Audit and owner decisions: docs/research/2026-12-04-mvp-audit/README.md. Demo build plan and its decisions: docs/research/2026-12-05-launch-review/.
- Future versions (weekly nature digest) are planned in _bmad-output/future/ and are not part of this build. Goa is part of the build since G6b (6 Dec 2026): `states/goa/`, `in/goa/`.

## Planning docs: Decision-first standard

Every planning doc (brief, PRD, UX spec, architecture, epics, stories) follows [docs/standards/decision-first-docs.md](docs/standards/decision-first-docs.md):

- `## For decision` first: about one page, for the owner. Five-line summary, decisions table (Owner's call left blank), what changed, open questions.
- Then exactly: `--- Below this line: build details for the coding agent ---`
- Then the full BMAD content for coding agents.
- Coding agents build from below the divider. A decision with a blank Owner's call is still open: ask, don't assume.

How this is wired into BMAD, and how to re-apply it after an upgrade: [docs/bmad-customizations.md](docs/bmad-customizations.md).

## BMAD workflow order

BMAD Method 7.2.0 is installed as Claude Code skills in `.claude/skills/`; config in `_bmad/`; planning output in `_bmad-output/`.

1. **Product brief**: analyst (`bmad-agent-analyst`, Mary), `brief` template.
2. **PRD**: PM (`bmad-agent-pm`, John), `prd` template (or `prd-epic` for one capability).
3. **UX spec**: UX designer (`bmad-agent-ux-designer`, Sally), `ux-system` / `ux-quick`.
4. **Architecture**: architect (`bmad-agent-architect`, Winston), `arch-spine`.
5. **Epics and stories**: product owner (`bmad-agent-po`, Sofia), slice the PRD into epics, then stories.
6. Build: developer (`bmad-agent-dev`, Amelia) / `bmad-build`.

Not sure what's next? Ask the BMad Agent (`bmad`). Change BMAD behaviour only through `_bmad/custom/` (the `bmad-customize` skill); never edit `.claude/skills/` (overwritten on update).

## Repo conventions

- Don't commit `node_modules/`, `*.user.toml` or other personal files.
- Keep docs short and plain; follow the Decision-first standard for anything the owner must decide on.

## Keeping the docs alive

- A new chat starts from [docs/feature-map.md](docs/feature-map.md): what exists, where it lives, which tests cover it.
- When a decision is made, add a row to [docs/decisions.md](docs/decisions.md) and record it in the relevant decision-first doc.
- When something fails or surprises you, add an entry to [docs/learnings.md](docs/learnings.md): what happened, why, what we do now.
- When a feature is added or moved, update `docs/feature-map.md` in the same change.
- A blank "Owner's call" is listed under "Still open" in `docs/decisions.md`. Move it to the log when the owner answers.
