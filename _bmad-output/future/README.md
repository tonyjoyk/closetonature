# Future versions

## For decision

Planning for two later versions of Close to Nature. It asks you to settle the decisions below before anything is built.

### Summary

- **What:** Plans for a weekly nature digest (a Wednesday WhatsApp message of local events and activities) and for adding Goa after Kerala.
- **For whom:** You, the owner. Coding agents build from the docs linked here, below each doc's divider.
- **Why now:** The plans are written. Capturing them now means you can pick them up later without re-reading everything.
- **Scope:** None of this is part of the current Kerala demo. The Kerala scope locks in `CLAUDE.md` still apply.
- **Biggest risk:** Meta's WhatsApp sign-up and prices are unverified. Setup step 1 checks them first.

| Initiative | Status | Main doc | Read first |
| --- | --- | --- | --- |
| Nature digest | Planned, not started | [prd.md](nature-digest/prd.md) | [brief.md](nature-digest/brief.md) |
| Goa | Planned, not started | [prd-epic.md](goa/prd-epic.md) | [prd-epic.md](goa/prd-epic.md), "For decision" |

### Decisions waiting for you

Every open decision from every doc, 30 in all. Each source doc has the full options and reasons. Owner's call cells are blank on purpose.

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| Take this up after the demo ships ([Brief](nature-digest/brief.md)) | A) Yes, as the next initiative · B) Park it | A: it serves the same goal as the site and costs little to run | |
| Who gets the first version ([Brief](nature-digest/brief.md)) | A) You only for 8 weeks, then friends · B) You and a few friends from day one | A: you learn what a good list looks like before anyone else relies on it | |
| Is the web list public at the start ([Brief](nature-digest/brief.md)) | A) Unlisted link only you have · B) Public page | A: posters carry phone numbers and names (see PRD, INV-6) | |
| Size of the Wednesday list ([PRD](nature-digest/prd.md)) | A) 3 top picks + up to 5 more · B) 5 + 5 · C) No limit | A: eight items read in under a minute | |
| When it arrives ([PRD](nature-digest/prd.md)) | A) Wednesday 7:00 am · B) Wednesday 7:00 pm | A: read with morning tea, book during the day | |
| Days it covers ([PRD](nature-digest/prd.md)) | A) The next 8 days, plus later events whose booking closes this week · B) The next 14 days | A: keeps it about this weekend | |
| Categories ([PRD](nature-digest/prd.md)) | A) The six in section "Shared nouns" · B) Fewer: Outdoors, Help out, Learn | A: matches how you described them; six still fits filter chips on a phone | |
| First version line ([PRD](nature-digest/prd.md)) | A) Epics E01 to E04 · B) E01 and E02 only, message later | A: the Wednesday message is the point | |
| Track what you attended ([PRD](nature-digest/prd.md)) | A) One yes or no question in the next week's message · B) Do not track | A: it is the main measure and costs one tap | |
| How the Wednesday message arrives ([UX](nature-digest/ux.md)) | A) Short notice with a "Show my list" button, then the list · B) Whole list inside the approved template | A: templates cannot hold a free list safely, and one tap keeps the notice calm | |
| Links in the message ([UX](nature-digest/ux.md)) | A) Short links on our own address · B) Raw organiser links | A: every item is the same length and easy to scan | |
| Category shown as ([UX](nature-digest/ux.md)) | A) One plain word before the date · B) An emoji · C) Group headings | A: reads aloud well and matches the site's black-and-white style | |
| Tuesday evening preview ([UX](nature-digest/ux.md)) | A) Off for now · B) On | A: a second weekly message works against "less" | |
| Confirmation for several forwards at once ([UX](nature-digest/ux.md)) | A) One combined reply after a minute of quiet · B) One reply each | A: five posters should not cause five buzzes | |
| Where it runs ([Architecture](nature-digest/architecture.md)) | A) Cloudflare Workers with its database and file store · B) Google Apps Script and a Sheet · C) A small rented server | A: one account, free or about USD 5 a month, receives webhooks properly [prices unverified] | |
| Model for reading posters ([Architecture](nature-digest/architecture.md)) | A) Sonnet 5.5, Opus 5.5 only when unsure · B) Haiku 5.5 for everything · C) Opus 5.5 for everything | A: best accuracy for the money; at your volume all three cost under USD 5 a month | |
| Keep poster images ([Architecture](nature-digest/architecture.md)) | A) Yes, private, deleted 30 days after the event · B) Do not keep; link back only | A: many items have no link, so the poster is the activity | |
| How you sign in to edit ([Architecture](nature-digest/architecture.md)) | A) Private link sent to you in WhatsApp · B) A separate login | A: no password to keep | |
| Monthly spend limit on the model account ([Architecture](nature-digest/architecture.md)) | A) USD 10 · B) USD 25 | A: several times the expected use; stops a runaway | |
| Channel ([Channel ADR](nature-digest/adr-channel.md)) | A) WhatsApp Cloud API, dedicated number · B) Telegram bot · C) Email plus web page · D) Hybrid: Telegram or web in, WhatsApp out | A: it is the only option that keeps both habits in WhatsApp within the rules | |
| If Meta sign-up is blocked for 14 days ([Channel ADR](nature-digest/adr-channel.md)) | A) Run on email plus web page · B) Move to Telegram · C) Wait | A: no new app to install; switch back when the number works | |
| Link a personal number through an unofficial library ([Channel ADR](nature-digest/adr-channel.md)) | A) Never · B) Accept the risk | A: it breaks WhatsApp's terms and a ban would cost your personal WhatsApp | |
| Number for the digest ([Setup](nature-digest/setup.md)) | A) New prepaid SIM · B) A spare SIM you already have that is not on WhatsApp | B if you have one, else A. Never your personal number | |
| Web address ([Setup](nature-digest/setup.md)) | A) The hosting provider's free address · B) Your own domain | A to start: free; change later without losing data | |
| Start before Meta is ready ([Setup](nature-digest/setup.md)) | A) Yes: collect test posters and use the web form first · B) Wait for WhatsApp | A: steps 9 to 12 do not depend on Meta | |
| Which places to include ([Goa epic](goa/prd-epic.md)) | A) 6 core sites · B) 6 core plus Nanda Lake and Carambolim Lake · C) Core plus coastal sites (beaches, dolphins) | A: all 6 have a Wikidata item and coordinates; the lakes lack verified data | |
| Tiger reserve wording for Mhadei ([Goa epic](goa/prd-epic.md)) | A) Say nothing · B) "Proposed tiger reserve. Not notified yet." · C) Say it is a tiger reserve | B (proposed text, see REQ-09): it is proposed, not notified, as of 5 Dec 2026 | |
| Launch order ([Goa epic](goa/prd-epic.md)) | A) Goa after Kerala goes live · B) Goa in parallel with Kerala · C) Goa as test of a state picker first | A: Kerala data and tiles must be proven first | |
| Share animal files across states ([Goa epic](goa/prd-epic.md)) | A) Shared global layer plus per-state layer · B) Copy files per state | A: 27 animals overlap, and photos and IUCN data load once | |
| Goa spotting scores ([Goa epic](goa/prd-epic.md)) | A) Editor estimate, capped for thin-data animals · B) Hide score where data is thin | A: same method as Kerala, with a visible Draft tag | |

### What changed since last version

- First version.

### Open questions

- Each doc lists its own open questions in its "For decision" section; the full entries sit below its divider.

--- Below this line: build details for the coding agent ---

## When you pick this up

1. Start with the nature digest. Goa waits until Kerala is live (Goa epic, launch order).
2. For the digest, read `nature-digest/brief.md`, then `prd.md`, then settle the decisions in `adr-channel.md` and `architecture.md`.
3. Do setup Part A first: read Meta's own pages for price and sign-up rules (`nature-digest/setup.md`, step 1).
4. Start Part B (phone number, Meta account) early, as it has waiting time. Part C (hosting, model account, test posters) can run alongside.
5. Build epics E01 to E04 in order (`nature-digest/prd.md`, Epic map). Then finish setup Part D to go live.

## File map

| Path | What it is |
| --- | --- |
| `nature-digest/brief.md` | Product brief |
| `nature-digest/prd.md` | Requirements and epic map |
| `nature-digest/ux.md` | Message and web list design |
| `nature-digest/architecture.md` | Stack, hosting, data, model choice |
| `nature-digest/adr-channel.md` | Decision record: which messaging channel |
| `nature-digest/setup.md` | Owner setup checklist (15 steps) |
| `nature-digest/research/inputs.md` | Researched facts only, no advice |
| `goa/prd-epic.md` | Goa epic: places, animals, wording, launch order |
| `goa/research/inputs.md` | Researched facts for Goa |
