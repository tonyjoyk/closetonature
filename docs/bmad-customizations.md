# BMAD customizations

What we changed in BMAD Method 7.2.0 to apply the [Decision-first doc standard](standards/decision-first-docs.md), and how to re-apply it after an upgrade.

## Summary

- **Installed:** `bmad-method` 7.2.0 (Core Tools + BMad Method modules) as Claude Code skills in `.claude/skills/`. Skill versions are pinned in `skills-lock.json`.
- **Changed:** only files under `_bmad/custom/` (BMAD's upgrade-safe override folder) and `_bmad/config.toml` (`project_name`). No shipped skill or template in `.claude/skills/` was edited.
- **Watch on upgrade:** the two PO ticket templates are project copies, so they don't get upstream changes. Re-diff them (see below).

## How BMAD 7 produces planning docs

- Analyst, PM, UX designer and architect write every document through one engine, `bmad-facilitate`, filling a template from `.claude/skills/bmod-method/doc-templates/`.
- The product owner (`bmad-agent-po`) writes epics and stories from its own ticket templates in `.claude/skills/bmad-agent-po/assets/`.
- Overrides in `_bmad/custom/` merge over each skill's `customize.toml`: `rules.toml` < `<skill>.toml` < `*.user.toml` (personal, gitignored). Arrays append; scalars replace.

## What each file does

| File | Applies to | What it does |
| --- | --- | --- |
| `_bmad/custom/bmad-facilitate.toml` | Every facilitated doc (brief, PRD, UX, architecture, and all other templates) | Loads the standard as a persistent fact on every run; adds it to `doc_standards`, which runs at Finalize in every depth tier, with the self-check |
| `_bmad/custom/facilitate-templates/<id>-decision-first.md` (10 files) | Templates `brief`, `prd`, `prd-epic`, `prd-program`, `ux-quick`, `ux-system`, `ux-epic`, `arch-spine`, `arch-epic`, `solution-design` | Template extensions (`extends: <id>`): add a `## For decision` section (built last, placed first) ending with the divider line, plus `writing` and `done when` rules. Template sections are untouched |
| `_bmad/custom/rules.toml`: `decision-first-planning-agents` | Agents analyst, PM, UX designer, architect, PO | Persistent fact (the standard file) and one principle |
| `_bmad/custom/rules.toml`: `decision-first-dev-agent`, `decision-first-build-workflows` | Dev agent; `bmad-build`, `bmad-build-auto`, `bmad-code-review` | Build from below the divider; a blank "Owner's call" means the decision is still open |
| `_bmad/custom/bmad-agent-po.toml` | PO (epics, stories) | Persistent facts; swaps `epic_ticket_template` and `story_ticket_template` to the project copies; adds a `checks.ticket` validation check for the layout |
| `_bmad/custom/bmad-agent-po-epic-decision-first-template.md` | Epics | Shipped `epic-template.md` + `## For decision` section + divider, rest unchanged |
| `_bmad/custom/bmad-agent-po-story-decision-first-template.md` | Stories | Shipped `story-template.md` + short-form `## For decision` + divider, rest unchanged |
| `_bmad/config.toml` | All | Setup answers: `project_name = "Close to Nature"`, `design_system = ""`, `repo_topology = "monorepo"` |

Templates without an extension (e.g. `decision-record`, `launch`) still get the standard through the `bmad-facilitate` persistent facts and `doc_standards`.

Known limit: `tickets.py pull` writes a story stub in a fixed layout, not from the template. The `## For decision` section is added when the story is refined, and the `checks.ticket` check flags a story that lacks it.

--- Below this line: build details for the coding agent ---

## Re-apply after a BMAD upgrade

1. Update: say `bmad update` to the BMad Agent, or run `npx bmad-method update`. Then let the BMad Agent run setup (`bmad setup`) to refresh `_bmad/scripts`.
2. `_bmad/custom/` is never overwritten by updates. Check that the overrides still resolve:

   ```sh
   for s in bmad-facilitate bmad-agent-analyst bmad-agent-pm bmad-agent-ux-designer bmad-agent-architect bmad-agent-po bmad-agent-dev bmad-build bmad-build-auto bmad-code-review; do
     uv run _bmad/scripts/resolve_customization.py --skill ".claude/skills/$s" --project-root "$PWD" --check
   done
   ```

   Expect `"ok": true` with no errors or warnings. A warning `unmatched-rule-key` means a skill renamed or dropped a key: fix `rules.toml`.
3. Check the template extensions still attach (no `orphaned`, no `order_problems`):

   ```sh
   R=.claude/skills
   for t in brief prd prd-epic prd-program ux-quick ux-system ux-epic arch-spine arch-epic solution-design; do
     uv run _bmad/scripts/list_templates.py --libraries-of "$R/bmad-facilitate" "$R/bmad-facilitate/assets" \
       --project-root "$PWD" --root "$PWD/$R" --template "$t"
   done
   ```

   A template id that was renamed or retired leaves its extension `orphaned`: rename the `extends:` value or delete the file. A new planning template: copy any extension and change `extends:`.
4. Re-diff the PO ticket templates against the new shipped ones and carry upstream changes into the copies, keeping only the `## For decision` block and the header comment as our additions:

   ```sh
   diff .claude/skills/bmad-agent-po/assets/epic-template.md  _bmad/custom/bmad-agent-po-epic-decision-first-template.md
   diff .claude/skills/bmad-agent-po/assets/story-template.md _bmad/custom/bmad-agent-po-story-decision-first-template.md
   ```

   Also check that `bmad-agent-po/customize.toml` still has the keys `epic_ticket_template`, `story_ticket_template` and `checks.ticket`.
5. Moving to a new major version (e.g. 8): read its customization docs (`.claude/skills/bmad-customize/`) first; the mechanisms above may change.

## Re-apply from scratch (fresh install)

```sh
npx bmad-method@7.2.0 install -d . -m method -t claude-code -y --no-telemetry
```

Then say `bmad setup` to the BMad Agent (or run `.claude/skills/bmad/scripts/setup.py` as its `references/setup.md` describes) and restore `_bmad/custom/` and `docs/standards/` from git.

## Why no core files were edited

Every part of the standard fit an override hook: persistent facts, principles, `doc_standards`, template extensions, ticket-template swaps and validation checks. Editing `.claude/skills/` would be lost on the next update (each `customize.toml` says "DO NOT EDIT -- overwritten on every update").
