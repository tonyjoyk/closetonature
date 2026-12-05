# Docs index

Where everything lives. Planning docs follow the [decision-first standard](standards/decision-first-docs.md): decide from the top, build from below the divider.

| Folder | What is in it | Status |
| --- | --- | --- |
| [feature-map.md](feature-map.md) | Where each feature lives: source, data, scripts, tests and rules. Start here in a new chat | Living |
| [decisions.md](decisions.md) | Dated decision log, newest first, and what is still open | Living |
| [learnings.md](learnings.md) | What failed or surprised us, and what we do now | Living |
| [ideation/](ideation/README.md) | First exploration: Miro board summary, 13 decisions, all wireframe options (v1) | Done, superseded by `design/` for screens |
| [research/](research/) | Audits and research, one dated folder per piece of work | Living |
| [research/2026-12-04-mvp-audit/](research/2026-12-04-mvp-audit/) | UX, product and architecture audit of the ideation, plus the combined report | Current |
| [design/](design/README.md) | Finalized journey and screens, ready for the UX spec | Current |
| [design/branding/](design/branding/README.md) | Six branding concepts (brand sheet and one restyled screen each) | For review |
| [standards/](standards/) | How we write docs (decision-first standard) | Living |
| [bmad-customizations.md](bmad-customizations.md) | How BMAD is customized in this repo and how to re-apply after upgrades | Living |
| [../_bmad-output/future/](../_bmad-output/future/README.md) | Future versions: weekly nature digest and Goa. Planned, not started | Planned |

BMAD planning output (brief, PRD, UX spec, architecture, epics, stories) goes to `_bmad-output/`, as configured in `_bmad/config.toml`.

## Conventions

- Dated folders for research: `research/YYYY-MM-DD-topic/`.
- Each folder has a `README.md` or a clear main file.
- HTML wireframes have a PNG preview in a `previews/` folder so they can be viewed on GitHub.
- Example data in wireframes is labelled as such; real data lives only in the data pipeline.
