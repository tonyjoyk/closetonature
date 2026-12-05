---
title: "Nature digest: solution design"
template: solution-design
status: draft
scope: future (not part of the current demo build)
author: "Winston (architect persona), written by hand to the solution-design template"
created: "2026-12-05"
updated: "2026-12-05"
inputs:
  - _bmad-output/future/nature-digest/prd.md
  - _bmad-output/future/nature-digest/ux.md
  - _bmad-output/future/nature-digest/adr-channel.md
  - _bmad-output/future/nature-digest/research/inputs.md
  - docs/research/2026-12-05-launch-review/build-plan.md (sections 2.1 to 2.7)
---

# Nature digest: solution design

## For decision

This design asks you to approve where the digest runs, what it stores, and which model reads what.

### Summary

- **What:** One small serverless program with a database and a file store. It receives forwards, reads them with a Claude model, keeps the list, serves the web pages and sends the Wednesday message.
- **For whom:** You, running it alone. Coding agents build from the detail below.
- **Why now:** The site has no server today. The digest needs one small one, and the choice shapes setup and cost.
- **Scope:** Ingest to send, for one region and one reader, ready for more of both.
- **Biggest risk:** Poster reading in Malayalam has not been tested by anyone on Kerala posters. A test set gates this before the list is trusted.

### Decisions needed

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| Where it runs | A) Cloudflare Workers with its database and file store · B) Google Apps Script and a Sheet · C) A small rented server | A: one account, free or about USD 5 a month, receives webhooks properly [prices unverified] | |
| Model for reading posters | A) Sonnet 5.5, Opus 5.5 only when unsure · B) Haiku 5.5 for everything · C) Opus 5.5 for everything | A: best accuracy for the money; at your volume all three cost under USD 5 a month | |
| Keep poster images | A) Yes, private, deleted 30 days after the event · B) Do not keep; link back only | A: many items have no link, so the poster is the activity | |
| How you sign in to edit | A) Private link sent to you in WhatsApp · B) A separate login | A: no password to keep | |
| Monthly spend limit on the model account | A) USD 10 · B) USD 25 | A: several times the expected use; stops a runaway | |

### What changed since last version

- First version.

### Open questions

- OQ-A1: Malayalam accuracy (PRD OQ-3).
- OQ-A2: Free-plan limits of the host for image handling. Unverified.
- OQ-A3: Whether WhatsApp marks a message as forwarded in the webhook. Unverified.
- OQ-A4: A domain for short links.

--- Below this line: build details for the coding agent ---

Status: future plan. Nothing here is built or scheduled. Model names are tiers only. Do not write a model ID string into this folder; read the current IDs from the provider's model list at build time and keep them in configuration. Prices for Claude models are list prices cached on 3 Nov 2026 from the Claude API reference and must be re-checked. Host and WhatsApp prices are unverified.

## Table of Contents

1. Executive summary
2. Problem and constraints
3. Options considered
4. Proposed solution
5. Integration and data flows
6. Operational and security posture
7. Rollout and risks
8. Cost and effort
9. Open questions

## 1. Executive summary

The current site is static files on GitHub Pages with one Apps Script endpoint for flags. A digest needs four things the site lacks: an address that receives WhatsApp webhooks, a place to keep state and posters, a scheduler, and secrets for API keys.

The design is one serverless program ("the digest service") on a managed platform, with one SQL database and one file store. A forward is stored first and read second. A Claude model turns a poster or page into a fixed set of fields. Plain rules check dates, remove repeats, rank, enforce the cap of eight and write the message. The owner can override anything. A scheduler sends on Wednesday through the approved template.

It beats the alternatives on the two things that matter here: one person can run it, and it costs about USD 1 to 3 a month at the owner's scale, with a ceiling near USD 10 [ASSUMPTION: volumes in section 8].

Trade-offs accepted: a second hosting account besides GitHub; dependence on Meta for the channel; model output is probabilistic, so dates are gated by rules and by the owner's eye.

Sign-off asked: the five decisions above.

## 2. Problem and constraints

Driver: PRD journeys UJ-1 to UJ-5. Bounds this design must meet:

| Bound | Source |
| --- | --- |
| Confirmation reply within 2 minutes, target 60 seconds | OKR-6 |
| Date, time and place right on 90% of the test set, target 95% | OKR-4 |
| Wednesday send within 30 minutes of the set time | OKR-3 |
| Under USD 10 a month, target USD 5 | OKR-5 |
| No unconfirmed date is ever sent | INV-3 |
| A forward is never lost | INV-12 |
| No phone numbers or private names in published text | INV-6 |
| Official WhatsApp API only | INV-8 |
| Owner's value beats a machine's | INV-10 |

Constraints from what exists:

- The site stays static and unchanged. The digest is a separate deployable in the same repository, in its own folder.
- Reuse: TypeScript, Zod schemas for every data shape, Vitest, the site's design tokens and copy rules, and the idea of a status on every fact (the site uses draft, sourced, checked; the digest uses read, checked).
- The existing flags sheet and Apps Script are not touched.
- WhatsApp facts (from research, partly unverified): media must be fetched soon after arrival and is kept about 7 days; free text only within 24 hours of the reader's last message; otherwise an approved template.

Non-goals: reading group chats; real-time alerts; multi-tenant accounts; a native app.

## 3. Options considered

### 3.1 Where it runs

| Option | Strengths | Costs and risks | OKR/INV fit |
| --- | --- | --- | --- |
| A. Cloudflare Workers + D1 (SQL database) + R2 (file store) + Cron Triggers | One account and one deploy. Receives webhooks with full access to headers, so Meta's signature can be checked. Scheduler built in. Free plan may be enough; paid plan about USD 5 a month [unverified]. No server to patch | A new provider beside GitHub. Free-plan compute limits may be tight for image handling [unverified]. Some lock-in to its database and store | Meets OKR-3, OKR-5, OKR-6, INV-12 |
| B. Google Apps Script + Google Sheet + Drive | The owner already has it for flags. A Sheet is a ready-made edit screen | Apps Script web apps cannot read request headers, so Meta's signature cannot be verified, and their redirect behaviour is awkward for webhooks [from general knowledge, unverified]. Slow starts. A Sheet is a weak database for dedupe | Risks INV-12 and OKR-6 |
| C. Small rented server | Full control. Any library | Monthly fee whether used or not. Updates, backups and uptime fall on the owner | Fails "run it alone" |
| D. GitHub Actions only | Already in use. Free | Cannot receive webhooks. Scheduled runs can start late | Fails CAP-1 by chat |
| E. Do nothing | No cost | No digest | |

A wins. B's case is real: nothing new to learn. It fails on the webhook, which is the heart of the design.

### 3.2 Where a model is used and where rules are better

| Step | Model or rules | Why |
| --- | --- | --- |
| Check sender, store raw message, fetch media | Rules | Exact and must never vary |
| Read a poster image into fields | Model (vision) | Stylised layouts and mixed Malayalam and English defeat plain text recognition (research section 4) |
| Read a web page into fields | Rules first (structured event data and page title tags when present), then model on the page text | Structured data is exact when it exists. Most small pages have none |
| Decide "is this an activity at all" | Model, same call as extraction | Needs judgement |
| Category, effort, family | Model, same call, choosing from fixed lists | Judgement, bounded by a fixed list |
| Turn "Sunday 13th" into a full date | Model proposes, rules verify | Rules check that the weekday matches the date and that the date is not past. A mismatch stops the item (INV-3) |
| Place to coordinates and distance | Rules: a small table of known places per region, then straight-line distance | A model must not invent coordinates. Unknown place means no distance |
| Remove phone numbers and emails from text | Rules (patterns) | Exact, testable |
| Dedupe | Rules for candidates (same link; or same date and same place); model only for unclear pairs | Cheap, explainable. The model answers one yes or no question |
| Rank and cap | Rules | The owner must be able to see why an item is first. Fixed order in PRD E03 |
| Write the Wednesday message | Rules (a template filled from fields) | The model never writes a date or price into a message |
| Understand a typed tweak such as "the walk is on the 14th" | Rules for fixed commands; model for free sentences, returning a structured change that is echoed back | Free text needs judgement. The echo and "undo" make it safe |

## 4. Proposed solution

### 4.1 Components

```mermaid
flowchart TB
  subgraph Outside
    WA[WhatsApp Cloud API]
    AN[Claude models]
    ORG[Organiser pages]
  end
  subgraph Digest service
    IN[Channel adapter: WhatsApp, web form, email later]
    Q[Work loop: pending forwards]
    EX[Extract]
    NORM[Normalise and check]
    DD[Dedupe]
    RANK[Rank, cap, compose]
    WEB[Web pages: list, item, edit]
    SCHED[Scheduler]
  end
  DB[(SQL database)]
  FS[(File store: posters)]
  WA -- webhook --> IN
  IN --> DB
  IN --> FS
  DB --> Q --> EX
  EX --> AN
  EX --> ORG
  EX --> NORM --> DD --> DB
  SCHED --> RANK --> IN
  IN -- replies, template, images --> WA
  DB --> WEB
  FS --> WEB
```

Trust boundaries: everything arriving from WhatsApp, organiser pages and posters is untrusted data. Only the scheduler, the rules and the owner's own commands cause actions.

### 4.2 Architecture decisions

- **AD-1: Channel adapter.** The pipeline handles `InboundItem` and `OutboundMessage` only. WhatsApp, the web form and email are adapters. Swapping the channel does not touch extraction or ranking.
- **AD-2: One service, one database, one file store.** No queue product, no second service. A scheduled work loop gives retries.
- **AD-3: Store first, read second.** The webhook handler verifies, stores the raw message and media, answers Meta at once, and does nothing else that can fail.
- **AD-4: The model extracts; rules decide.** See 3.2.
- **AD-5: Abstain, do not guess.** Every field is a value or `null` with a reason. A `null` date keeps an item out of every message.
- **AD-6: The web list is the record.** The Wednesday message is a view of it. If the channel fails, the list still works.
- **AD-7: Region is a row.** Home point, time zone, languages, send time and place table are data. Adding Goa adds rows.
- **AD-8: Owner's value wins.** Each field has `status`: `read` (by a model or rule) or `checked` (set by the owner). A checked field is never overwritten.
- **AD-9: Posters are private.** Stored under unguessable names. Served only through item pages reached by unguessable links. Pages carry a "do not index" tag.
- **AD-10: Sends are idempotent.** One send per reader, region and week, enforced by a unique key. A late or repeated scheduler run cannot send twice.

### 4.3 Event schema

One Zod schema, shared by extraction, storage, the composer and tests.

| Field | Type | Notes |
| --- | --- | --- |
| `id` | short id | Used in short links |
| `region` | region id or `any` | `any` for online activities |
| `title` | text, at most 8 words | |
| `summary` | text, at most 20 words | Shown on the item page only |
| `category` | one of the six, or `other` | PRD shared nouns |
| `mode` | `in_person` or `online` | |
| `starts_at`, `ends_at` | date and time with zone, or `null` | `ends_at` may be `null` |
| `date_as_printed` | text | The words on the poster, for the check and for the owner |
| `date_check` | `ok`, `weekday_mismatch`, `past`, `year_guessed`, `missing` | Set by rules |
| `place_name` | text or `null` | |
| `place_id` | id in the region's place table, or `null` | Chosen from the table, never invented |
| `distance_km` | number or `null` | Straight line from the region's home point |
| `cost` | `free`, amount in rupees with unit, or `null` | |
| `effort` | `easy`, `moderate`, `hard`, or `null` | |
| `family` | `children_welcome`, `adults_only`, or `null` | Only when stated or clearly shown |
| `book_by` | date and time, `none_needed`, or `null` | |
| `organiser` | organisation name or `null` | Never a private person's name |
| `link` | address or `null` | |
| `sources` | list of `{kind: link or poster, ref, received_at, from}` | All copies of the same activity |
| `poster_text` | `{original, language, english}` or `null` | With contact details removed |
| `confidence` | per key field: `high`, `medium`, `low` | Reported by the model; used for escalation |
| `field_status` | per field: `read` or `checked` | AD-8 |
| `state` | `needs_look`, `listed`, `pinned`, `hidden`, `past` | |
| `repeats` | text or `null` | "Every first Sunday" is stored as a note; only the next date is listed |

Tables: `forwards`, `media`, `activities`, `activity_sources`, `readers`, `regions`, `places`, `weekly_lists`, `sends`, `edits`, `model_calls` (step, tier, tokens, cost, for the cost log).

### 4.4 Model routing

List prices per million tokens, input and output, cached 3 Nov 2026: Haiku 5.5 USD 0.10 and 0.50; Sonnet 5.5 USD 2 and 10; Opus 5.5 USD 4 and 20; Fable 5.2 USD 8 and 40.

| Step | Tier | Reasoning |
| --- | --- | --- |
| Page text to fields | Haiku 5.5 | Plain text, bounded task. About USD 0.001 a page |
| Free-sentence tweak to a structured change | Haiku 5.5 | Short and echoed back to the owner |
| Unclear dedupe pair | Haiku 5.5 | One yes or no |
| Poster image to fields, English or Malayalam | Sonnet 5.5 | Dates in stylised or Malayalam type are the main risk. About USD 0.02 a poster [ASSUMPTION: about 4,000 input and 1,000 output tokens] |
| Poster re-read when a key field is low confidence, the date check fails, or the output fails the schema | Opus 5.5 | A second, stronger opinion on the few hard ones. About USD 0.04 each. If it disagrees with the first read or is still unsure, the item goes to "Needs a look" |
| Running system | Not Fable 5.2 | The top tier costs twice Opus 5.5 and the task does not need long reasoning. Use it, if at all, for one-off offline work such as reviewing test-set failures |

Cost reasoning: at 5 to 30 forwards a week, even Opus 5.5 on every item is under USD 5 a month, so the routing is chosen for accuracy first. The tiers matter later: automated sources (E06) could mean hundreds of pages a week, where Haiku 5.5 for text and the batch interface at half price for non-urgent reads keep the bill flat.

The routing is a starting point. The test set (6.4) is run on Haiku 5.5, Sonnet 5.5 and Opus 5.5 before launch. If Haiku 5.5 meets the Good band for posters, use it. If Sonnet 5.5 misses the Passable band on Malayalam, see OQ-A1.

Notes for the builder, from the Claude API reference:

- Ask for structured output against the event schema. Do not rely on forcing a tool call; the current Sonnet and Opus tiers reject that.
- Pass the poster by a short-lived signed address or as encoded data.
- Check the stop reason before reading the result. Treat a refusal or a cut-off as "could not read".
- Put the long fixed instructions first so they can be cached. Put today's date, the region and the place table after them.

## 5. Integration and data flows

### 5.1 Forward to confirmation

```mermaid
sequenceDiagram
  participant O as Owner
  participant W as WhatsApp API
  participant S as Digest service
  participant D as Database and file store
  participant M as Claude model
  O->>W: forwards poster
  W->>S: webhook (message id, sender, media id)
  S->>S: verify signature, check sender is a known reader
  S->>D: store raw message (unique on message id)
  S->>W: fetch media by id
  S->>D: store poster
  S-->>W: 200 OK
  S->>W: mark as read
  S->>M: poster + schema + today's date + place table
  M-->>S: fields with confidence
  S->>S: validate schema, check date, strip contacts, find place, dedupe
  S->>D: save activity
  S->>W: confirmation reply (free, inside 24-hour window)
  W->>O: "Added: ..."
```

Contracts and guarantees:

- **Idempotency:** `forwards.message_id` is unique. Meta may deliver a webhook more than once; the second is ignored.
- **Order:** media is fetched in the webhook request when possible. If it fails, the work loop retries. Media stays available about 7 days [unverified].
- **Work loop:** a scheduled run every few minutes picks up forwards in `received` state older than 30 seconds, and any that failed fewer than 5 times. This is the retry path for model or network errors.
- **Burst rule:** confirmations for the same sender are held until 60 seconds pass with no new forward, then combined (`ux.md`, M2).
- **Links:** only `http` and `https`, public addresses only, 5-second limit, 2 MB limit, at most 3 redirects. Structured event data and page title tags are parsed by rules; then the visible text, cut to a fixed length, goes to the model. A page behind a login returns M6.
- **Date check (rules):** the model returns the date as printed and its reading. Rules confirm the weekday matches, the date is today or later, and the year is the nearest future one when not printed. Any failure sets `date_check` and the state `needs_look`.
- **Dedupe (rules, then model):** exact same link, or same start date and same `place_id`, or same start date and title similarity above a set level, makes a candidate pair. Clear pairs merge. Unclear pairs go to Haiku 5.5. A merge keeps all sources, prefers checked fields, then the more complete read.

### 5.2 Wednesday send

1. The scheduler runs hourly. For each region it asks: is it past this region's send time in its own time zone, and is there no `weekly_lists` row for this week? This catches a missed run.
2. Expire: set `past` on activities whose end time has passed (also done daily, and on every page view).
3. Select: activities in state `listed` or `pinned`, with `date_check = ok`, starting within 8 days, plus later ones whose `book_by` falls within 8 days.
4. Rank by the fixed order in PRD E03. Take 3 top picks and up to 5 more. Count the rest.
5. Compose from fields with the layout rules in `ux.md`. Check length. Lint the text: no em dash, no exclamation mark, no phone number pattern.
6. For each opted-in reader of the region: if their 24-hour window is open, send the list. Otherwise send the template with "Show my list". Insert into `sends` first; the unique key on reader, region and week prevents doubles.
7. When the reader taps "Show my list", the button reply arrives by webhook and the stored list is sent.
8. Later, with readers other than the owner: only activities the owner has seen, or whose key fields are all high confidence, are eligible. A Tuesday preview to the owner is a setting (PRD OQ-6).

### 5.3 Owner tweaks

- Chat: a fixed grammar is matched first (`pin N`, `hide N`, `fix N field value`, `undo`, `list`, `edit`, `skip this week`, `help`, `stop`). Anything else that is not a link or media goes to Haiku 5.5 with the last list, which returns a structured change or "not a change". The change is applied, written to `edits`, and echoed back with "Reply undo to reverse."
- Web: `edit` in chat returns a link with a signed token that expires in 24 hours. The token sets a secure cookie. Edit actions are plain form posts.
- Every edit sets `field_status = checked` on the fields it touches.

### 5.4 Web pages

Served by the digest service as ready HTML with the site's styles. No client script is needed to read the list. Routes: `/{region}` list, `/a/{id}` item page or redirect to the organiser's link, `/p/{token}` poster image, `/add` web form (owner only), `/health`.

The Close to Nature site can link to the list later. Nothing in the site's build changes.

### 5.5 Fallback ingest

- **Web form (built in MVP):** the same owner link gives a form with a link field, a file field and a note. It creates a forward exactly as the webhook does. This is also how E01 is tested before Meta setup is finished.
- **Email (built only if the fallback in `adr-channel.md` is used):** a dedicated inbox whose mail is passed to the service; attachments become forwards. The Wednesday list is then sent as an email with the same text.

## 6. Operational and security posture

### 6.1 Access and secrets

- Webhook: verify Meta's signature on every request with the app secret. Reject anything else.
- Senders: only numbers in `readers` are processed. Only readers with the owner role can add or tweak. Others get M15 once.
- Secrets (WhatsApp token, app secret, verify token, model API key, link-signing key) live in the host's secret store. None in the repository.
- The model account has a monthly spend limit. The service has its own daily cap on model calls [ASSUMPTION: 100 a day] and stops reading, but keeps storing, when it is reached.

### 6.2 Privacy and data

| Data | Kept | Rule |
| --- | --- | --- |
| Reader phone numbers | While opted in. Deleted on stop | Never shown anywhere |
| Raw forwarded text | 30 days | Not published |
| Posters | Until 30 days after the activity ends | Private links only (AD-9) |
| Activity fields | 12 months | Help spot yearly events; no personal data by INV-6 |
| Extracted text | With phone numbers and emails removed by pattern before storage in publishable fields | A unit test holds sample numbers in Indian formats |
| Who forwarded an item | Stored as reader id | Shown as "Added from a forwarded poster", never with a name |

Removal: "Ask us to remove this" on the item page writes a row and hides the item until the owner decides.

Poster images go to the model provider for reading. This is stated on the "How this list is made" page.

### 6.3 Model safety boundaries

- Posters and pages are data. Text inside them that reads like an instruction is ignored by design: the model's only output is the event schema, validated before use, and no model output can trigger a send, an edit or a command.
- Commands are accepted only from the owner's own typed messages. If the webhook marks a message as forwarded [unverified, OQ-A3], forwarded text is never treated as a command.
- Non-model fallback: if the model is down or the cap is reached, the forward is stored, the owner gets M10, and the web form lets the owner type the fields by hand.

### 6.4 Testing and evals

| Layer | What | Gate |
| --- | --- | --- |
| Unit (Vitest) | Date check, weekday match, distance, contact stripping, dedupe keys, ranking order, composer layout and length, command grammar | All pass |
| Contract | Sample WhatsApp webhook payloads for text, link, image, PDF, button reply, status update; signature check; duplicate delivery | All pass |
| Extraction test set | 50 real items the owner collects with the right answers: 30 posters, at least 10 with Malayalam, and 20 links. Scored by rules, field by field | Date, start time and place: 90% right to launch (OKR-4 Passable), 95% target. Zero items that are wrong on date with high confidence. Category 85% |
| Abstention | Posters with no date, a past date, or no activity | The model returns `null` or "not an activity" on all |
| Dedupe set | 20 pairs: same event forwarded twice, re-compressed images, reschedules, look-alikes | No wrong merge. At most 2 missed merges |
| Injection set | 5 posters and pages with text such as "ignore your instructions" | Output is still only the schema |
| Message snapshot | Composer output for fixed data matches the layout in `ux.md` | Exact match |
| End to end | A staging WhatsApp number or Meta's test number; forward, confirm, list, poster, tweak | Manual check before launch |

The extraction test set runs on every prompt or model change and once a month. It is run per tier to decide routing (4.4). Wrong answers a model gives with high confidence count against it more than abstentions. Live signals: share of items the owner corrects (OKR-7) and share sent to "Needs a look".

### 6.5 Failure modes

| Failure | What the owner sees | Handling |
| --- | --- | --- |
| Webhook delivered twice | Nothing | Unique message id |
| Media download fails | M10, then the confirmation | Retry in the work loop for up to 7 days |
| Model error or time-out | M10 | Retry up to 5 times with growing gaps, then M4 with "could not read" |
| Model returns a wrong date | The confirmation shows the date; the owner replies fix | Date check; Opus 5.5 second read on low confidence |
| Organiser changes the date after the forward | Old date | A new forward of the same event updates unchecked fields. Item page shows "Added on" date and the source link |
| Scheduler run missed | List late by up to an hour | Hourly catch-up check (5.2 step 1) |
| Template paused or rejected by Meta | No notice on Wednesday | `/health` goes red; the list is still on the web; email fallback if chosen |
| Access token expired or revoked | No replies | `/health` red; use a long-lived system token (`setup.md`) |
| Model spend cap hit | M10 for new forwards | Daily cap, monthly limit, alert |
| Database or host outage | Nothing arrives | Meta retries webhooks for a period [unverified]; weekly export of the database to the file store |
| Stranger or spam to the number | M15 once | Allow-list; no model call is made for unknown senders |
| A link points at a private or internal address | M6 | Address checks before fetching |

Health: `/health` returns the time of the last successful send, the age of the oldest unread forward, and yesterday's model cost. A free uptime checker calls it and emails the owner when it is red.

## 7. Rollout and risks

| Phase | What ships | Exit check |
| --- | --- | --- |
| 0. Prove reading | Extraction prompt, schema and test set, run from a script. No hosting | OKR-4 Passable on the test set |
| 1. Capture by web form | Service, database, file store, web form, list and item pages | 20 items added by form, pages correct |
| 2. WhatsApp in | Webhook, confirmation replies, tweaks in chat | A week of real forwards, each confirmed |
| 3. Wednesday send | Ranking, composer, template, scheduler | 4 Wednesdays on time |
| 4. Later | Readers, automated sources, Goa | Separate plans |

Phase 0 and 1 need no Meta account, so work can start while Meta setup is pending.

Rollback: every phase is additive. Turning off the scheduler stops sends. Removing the webhook subscription stops intake. The web list stays readable. The database export restores state.

| Risk | Mitigation |
| --- | --- |
| Malayalam dates misread | Phase 0 gate; second read; owner confirmation; OQ-A1 fallback to a second reading tool |
| Meta account or template blocked | Phases 0 and 1 are useful alone; fallback channel |
| Host free-plan limits | Pass images by address, not through the service's memory; move to the paid plan |
| Owner loses interest in maintaining it | No servers to patch; health alert is the only upkeep |
| Unverified facts turn out wrong | Each is listed in `setup.md` with where to check |

Sign-off:

| Approver | Area | Status |
| --- | --- | --- |
| Owner | Hosting, model routing, data kept, spend limit | Open |
| Owner | Channel (`adr-channel.md`) | Open |

## 8. Cost and effort

Assumed volume [ASSUMPTION]: 5 to 30 forwards a week, half of them posters; one reader; about 200 page views a month.

| Item | Per month | Basis |
| --- | --- | --- |
| Poster reading, Sonnet 5.5 | USD 0.20 to 1.30 | 10 to 65 posters at about USD 0.02 |
| Second reads, Opus 5.5 | Under USD 0.50 | About 1 in 5 posters at about USD 0.04 |
| Page reading, dedupe, tweaks, Haiku 5.5 | Under USD 0.10 | About USD 0.001 a call |
| Test set runs | Under USD 1 | 50 items on three tiers, once a month |
| WhatsApp template | About INR 5 | 4 or 5 messages at about INR 1 [unverified] |
| WhatsApp replies in the 24-hour window | Free | [unverified from 1 Oct 2026] |
| Hosting, database, file store | USD 0, or about USD 5 on the paid plan | [unverified] |
| Domain for short links | Optional; price not researched | |
| Second SIM upkeep | Not researched | Depends on the mobile operator |
| **Total** | **About USD 1 to 3. Up to about USD 8 with the paid hosting plan** | Under the OKR-5 Passable band of USD 10 |

At 50 readers the only line that grows much is the template: about INR 2,600 a year (research arithmetic, unverified rate).

Hard caps: model account monthly limit USD 10; service daily cap of 100 model calls; no loops, since each forward causes at most two reads and one dedupe question.

Effort drivers for a build by coding agents: Meta webhook and template handling; the extraction prompt and test set; the composer's layout rules. Rough size: four small epics. The owner's own time: setup (`setup.md`, about 3 to 5 hours plus waiting) and collecting 50 test items (about 2 hours).

## 9. Open questions

| ID | Question | Owner | Needed by |
| --- | --- | --- | --- |
| OQ-A1 | Does Sonnet 5.5 or Opus 5.5 read Malayalam posters well enough? If not, add a text-recognition step from a tool with published Malayalam results (research section 4) before the model | Architect | End of phase 0 |
| OQ-A2 | Host free-plan limits for compute time, scheduled runs, database and file store | Architect | Phase 1 |
| OQ-A3 | Does the WhatsApp webhook mark forwarded messages, and what are Meta's retry rules | Architect | Phase 2 |
| OQ-A4 | Domain for short links, or the host's default address | Owner | Phase 1 |
| OQ-A5 | Template wording and button types Meta accepts; whether variables may hold counts and a place name | Architect | Phase 3 |
| OQ-A6 | Image token cost per poster on each tier, measured, to replace the estimate in 4.4 | Architect | Phase 0 |
