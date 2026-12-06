# Close to Nature

Find the animals that live around you, and learn how to spot them.

- **Map on the left** (uses your location), **animal list on the right**.
- Round photo markers show where each animal is really found: national parks, sanctuaries.
- Click an animal for its details: names, risk of extinction, chance of spotting, population trend, food, relatives, other places, and how to spot it.

**MVP:** Kerala and Goa (`in/kerala/`, `in/goa/`; a menu in the header switches state) · mammals, birds, reptiles, amphibians · desktop first · paper UI with one blue accent, a coloured relief map and animal photos in natural colour. Data correctness and usability come first.

**For:** parents with kids, and people planning wildlife trips.

## Status

A working demo: 114 animals in 17 parks and sanctuaries. Every fact is a draft or read from a named source; none is checked by a person yet, so the site stays out of search engines.

- **Live demo:** https://tonyjoyk.github.io/closetonature/
- **Run it:** Node 22, then `npm ci`, `npm run build`, `npm run preview` (http://127.0.0.1:4321/closetonature/). Checks: `npm run check`; browser tests: `npm run test:e2e`.
- **Start reading here:** [docs/feature-map.md](docs/feature-map.md): what exists, where it lives, which tests cover it.

## How we work

- Planning uses the [BMAD Method](https://github.com/bmad-code-org/BMAD-METHOD) (v7.2.0) in Claude Code: brief → PRD → UX spec → architecture → epics/stories.
- Planning docs are decision-first: one page to decide from, build detail below a divider. See [docs/standards/decision-first-docs.md](docs/standards/decision-first-docs.md).
- Agent instructions: [CLAUDE.md](CLAUDE.md). BMAD changes: [docs/bmad-customizations.md](docs/bmad-customizations.md).

## Ideation

- Miro board: https://miro.com/app/board/uXjVEG6W5SQ=/
- Summary, decisions and wireframes: [docs/ideation/README.md](docs/ideation/README.md)
- Audit report (UX, product, architecture): [docs/research/2026-12-04-mvp-audit/README.md](docs/research/2026-12-04-mvp-audit/README.md)
- Final journey and screens: [docs/design/README.md](docs/design/README.md)
- Docs index: [docs/README.md](docs/README.md)

## Licence

- Code: MIT, see [LICENSE](LICENSE). Text, data and illustrations: CC BY 4.0, see [LICENSE-content.md](LICENSE-content.md).
- Third-party data and images keep their own licences: see [NOTICE.md](NOTICE.md).
- The Kerala boundary comes from geoBoundaries (CC BY); the Goa boundary from geoBoundaries (CC BY 2.5 India). Both credits are in NOTICE.md.
