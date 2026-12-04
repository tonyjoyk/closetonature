---
tracker_id: ""   # with remote (url): set by `tickets.py mirror`; cut on the repo store
id: 0   # tickets.toml entry id, or the folder's next_id if none
type: story
title: "[What works when done]"
parent: ""   # epic folder name, or initiative folder when there are no epics; cut on standalone backlog/ story
covers: []   # parent epic E0X-REQ-xx / REQ-NN IDs, initiative CAP-N IDs when no epics exist, or legacy R<n>; cut on standalone backlog/ story
okrs: []   # OKR-N IDs this story advances or measures
invariants: []   # binding INV-N IDs enforced by this story
context: []   # {project-root}-relative paths to DESIGN.md, EXPERIENCE.md, arch-epic, contract.yaml, etc.
after: []   # prerequisites only: sibling id, "<epic id>.<entry id>", or epic-<slug>
assignee: ""   # tracker assignee via `tickets.py mirror`; cut on the repo store
# status, assignee, blocked_at, blocked_reason live in the plan beside this file, not here
refined: false   # true once the user approves Requirements and Verification
hitl: false   # true when a person executes part of the work
risk: [low|medium|high]
---

<!-- Project copy of the shipped bmad-agent-po assets/story-template.md (bmad-method 7.2.0) with the Decision-first `## For decision` section added above Description. Everything else is the shipped template, unchanged. Re-diff after each BMAD update: see docs/bmad-customizations.md. -->

<!-- Refined Story: flat atomic EARS clauses citing verbatim parent `E0X-REQ-xx` / `REQ-NN` and `(OKR-N)` measurement IDs, binding `INV-N`, and compact verification. Standalone `backlog/` stories use local `REQ-01..` IDs. Leave done or dropped tickets unchanged. -->

# [Title]

## For decision

<!-- Decision-first doc standard, short form for stories ({project-root}/docs/standards/decision-first-docs.md). Build this section last, from the settled sections below. Plain language, bullets and tables. "What changed" and "Open questions" only when not empty. -->

[One line: what works when this story is done.]

### Summary

- **What:** [The change, in user terms.]
- **For whom:** [Who sees it.]
- **Why now:** [Why this story is next in the epic.]
- **Scope:** [In and out, one line.]
- **Biggest risk:** [One line.]

### Decisions needed

<!-- Owner's call stays blank unless the owner stated it (quote it, with the date). No decisions: replace the table with "None. Ready to build." -->

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| [Decision] | [A) … · B) …] | [Pick + one-line reason] | |

--- Below this line: build details for the coding agent ---

## Description

[1–2 outcome sentences explaining how this story advances the epic without duplicating parent spec prose.]

## Requirements

<!-- Flat atomic EARS clauses (one `shall` per item, active voice, named subject, <= 25 words, zero vague qualifiers). Cite parent `E0X-REQ-xx` / `REQ-NN` verbatim and tag OKR measurement lines with `(OKR-N)`. Include `IF ... THEN` failure paths. Pulled unrefined stories hold `Verify:` until refined. -->

- **E01-REQ-01 — [Short handle]:** WHEN [trigger], [the system] shall [observable response].
- **E01-REQ-02 — [Failure handle]:** IF [unwanted condition], THEN [the system] shall [observable error or fallback].
- **E01-REQ-03 (OKR-1) — [Measurement handle]:** WHEN [flow finishes], [telemetry] shall record [metric event].

## Invariants & Boundaries

<!-- Binding `INV-N` IDs inherited from the epic plus adjacent behavior this story must not alter. Cut local lines if none beyond the epic. -->

- Binding invariants: `INV-1` ([short handle])
- Must not change: [Adjacent behavior or contract.]

## Verification

| Case / ID | Input / Condition | Expected Observable Output | Check Method |
| --- | --- | --- | --- |
| [E01-REQ-01] | [Valid input] | [Expected output/state] | [Automated test / CLI] |
| [E01-REQ-02] | [Invalid/failure input] | [Error response / unchanged state] | [Negative test] |

Verify: [One concrete end-to-end check a non-builder can observe or run.]

## References

<!-- `type — location, section`, using `{project-root}`-relative paths or URLs verified open. -->

- parent — [path/to/epic.md, section Requirements]
- [design — path/to/DESIGN.md, path/to/EXPERIENCE.md#section]
- [architecture — path/to/arch-epic.md (AD-n), path/to/contract.yaml]

## Notes

<!-- Local unsettled items only (`Assumption:`, `Open question:`, `Unknown:`, `Decision:`, `Dropped:`). Cut if empty. -->

- Assumption: [Unconfirmed local choice; once confirmed, move to a dated Decision.]
