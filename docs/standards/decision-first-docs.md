# Decision-first doc standard

Version 1 · 2026-12-04 · Applies to every planning doc BMAD writes in this repo: brief, PRD, UX spec, architecture, epics, stories.

## For decision

One page to decide from; everything a coding agent needs sits below the divider.

### Summary

- **What:** Every planning doc opens with a short "For decision" section. Build detail goes below a fixed divider line.
- **For whom:** The owner, who decides from the top. Coding agents, who build from the bottom.
- **Why now:** Full BMAD docs took too long to read before a decision could be made.
- **Scope:** Layout and writing style only. BMAD's content, IDs and checks stay, below the divider.
- **Biggest risk:** The top drifts from the bottom. Rule: settle the bottom, build the top from it, update both together.

### Decisions needed

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| How stories use this standard | A) Full top section · B) Short top section (summary + decisions only) · C) Skip for stories | B: stories are small; a full page would be longer than the story | |
| Top-section length limit | A) Guide (~400 words) · B) Hard limit (400 words) | A: tables of options can run a little over | |

### What changed since last version

- First version.

### Open questions

- None yet.

--- Below this line: build details for the coding agent ---

## 1. Layout every planning doc follows

The top section is built from the settled bottom section; the bottom keeps the full BMAD content.

1. Frontmatter (unchanged, as the BMAD template or ticket template sets it).
2. `# Title`.
3. `## For decision`: the first section, before any Table of Contents. Contents, in this order:
   - one line saying what the doc is and what it asks of the owner;
   - `### Summary`: exactly five bullets: **What**, **For whom**, **Why now**, **Scope**, **Biggest risk**;
   - `### Decisions needed`: table `| Decision | Options | Recommendation | Owner's call |`;
   - `### What changed since last version`: bullets; `First version.` on a new doc;
   - `### Open questions`: one line each, with the ID of its full entry below (e.g. `OQ-3`).
4. This exact line on its own, as plain text, not a heading and not inside a code block:

   `--- Below this line: build details for the coding agent ---`

5. The full, standard BMAD content: every section of the template, with requirement IDs, acceptance criteria, NFRs and invariants, data models, technical constraints, verification tables, references and notes. Nothing is cut or shortened to make room for the top.

## 2. Writing rules for the top section

- Plain language. A reader who never saw the BMAD process understands it.
- Bullets and tables, not paragraphs.
- Each section opens with a one-line summary.
- No repetition, within the top or of whole bottom sections. Point to an ID instead.
- No filler: no "this document describes…", no restating the template's purpose.
- No jargon without a one-line explanation in brackets, e.g. "EARS (a fixed sentence pattern for requirements)".
- About 400 words, one printed page. If it is longer, the doc is asking too many decisions at once: split the doc or move settled decisions below the divider.
- Only content already settled in the bottom section or stated by the owner. Unconfirmed claims keep BMAD's `[ASSUMPTION: …]` tag.

## 3. Decisions table rules

- One row per decision the owner must make **now** to move on. Settled decisions go in the bottom section, not here.
- **Options:** two to four, labelled A/B/C, a few words each.
- **Recommendation:** the agent's pick plus one short reason. Always give one.
- **Owner's call:** left blank by the agent. Fill it only with what the owner explicitly said, dated, e.g. `B (owner, 2026-12-05)`. Never infer it.
- When the owner decides, record the decision in the bottom section (decision log, `Decision:` note, or the template's decisions section) and drop the row on the next version.
- No decisions pending: write `None. Ready to build.`

## 4. Bottom section rules

- Keep every BMAD template section and rule: IDs (`OKR-N`, `INV-N`, `CAP-N`, `E01-REQ-01`, `AD-n`, …), EARS requirements, verification matrices, story coverage, references, `Assumption:` / `Open question:` notes.
- The bottom is the source of truth for coding agents. If top and bottom disagree, the bottom wins and the top is corrected.
- Open questions keep their full entry (owner, needed-by, epic) in the template's own open-questions section.

## 5. Per-document notes

| Doc | BMAD source | "For decision" focus |
| --- | --- | --- |
| Product brief | analyst, `brief` template | Is the problem worth it; v1 scope; who it is for |
| PRD | PM, `prd` / `prd-epic` / `prd-program` | Scope in/out, success measures (OKR bands), epic order |
| UX spec | UX designer, `ux-system` / `ux-quick` / `ux-epic` | Layout, key flows, interaction calls (e.g. panel behaviour) |
| Architecture | architect, `arch-spine` / `arch-epic` / `solution-design` | Stack, data source and refresh, hosting, build-vs-buy |
| Epic | PO, epic ticket template | Boundaries, story order, what ships first |
| Story | PO, story ticket template | Short form: one-line summary, five-bullet Summary, decisions (often `None. Ready to build.`); "What changed" and "Open questions" only when not empty |

Other BMAD documents (decision records, launch plans, audits, etc.) follow the same layout.

## 6. Updating a doc

- Update the bottom first, then rebuild the top from it.
- "What changed since last version": three to five bullets of what the owner would care about, newest version only. Older entries are removed (git keeps the history).
- Re-check every row in "Decisions needed": remove settled rows, add new ones.

## 7. Self-check before saving

- [ ] `## For decision` is the first section and has the four parts in order.
- [ ] Summary has exactly five bullets (What, For whom, Why now, Scope, Biggest risk).
- [ ] Every "Owner's call" cell is blank or quotes the owner with a date.
- [ ] The divider line is present once, exactly as written in section 1.
- [ ] Top section is about 400 words or less, with no paragraphs.
- [ ] Everything the BMAD template requires is still present below the divider.
