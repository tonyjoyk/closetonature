---
title: "Nature digest: PRD"
template: prd
label: "Initiative PRD"
status: draft
scope: future (not part of the current demo build)
author: "John (PM persona), written by hand to the prd template"
created: "2026-12-05"
updated: "2026-12-05"
inputs:
  - _bmad-output/future/nature-digest/brief.md
  - _bmad-output/future/nature-digest/research/inputs.md
---

# Nature digest: PRD

## For decision

This PRD asks you to agree what the first version includes, how short the weekly list must stay, and how success is judged.

### Summary

- **What:** A weekly WhatsApp list of nature activities, a running web list, and a way to add items by forwarding them.
- **For whom:** You first, then friends and families. Kochi area first, built so Goa can be added as a setting.
- **Why now:** It follows the demo. It needs none of the demo's code to change.
- **Scope:** First version is four small pieces: capture, web list, Wednesday message, owner tweaks. Other readers, automated sources and Goa come later.
- **Biggest risk:** A wrong date in the list. One bad Saturday morning ends trust. Rule INV-3 keeps unconfirmed dates out.

### Decisions needed

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| Size of the Wednesday list | A) 3 top picks + up to 5 more · B) 5 + 5 · C) No limit | A: eight items read in under a minute | |
| When it arrives | A) Wednesday 7:00 am · B) Wednesday 7:00 pm | A: read with morning tea, book during the day | |
| Days it covers | A) The next 8 days, plus later events whose booking closes this week · B) The next 14 days | A: keeps it about this weekend | |
| Categories | A) The six in section "Shared nouns" · B) Fewer: Outdoors, Help out, Learn | A: matches how you described them; six still fits filter chips on a phone | |
| First version line | A) Epics E01 to E04 · B) E01 and E02 only, message later | A: the Wednesday message is the point | |
| Track what you attended | A) One yes or no question in the next week's message · B) Do not track | A: it is the main measure and costs one tap | |

### What changed since last version

- First version.

### Open questions

- OQ-1: Home area and largest distance for top picks.
- OQ-2: May posters be shown on a public page later, and under what rule?
- OQ-3: Is Malayalam poster reading accurate enough? Needs the test set (`architecture.md`, section 6.4).
- OQ-4: How friends join and who checks the list before it goes to them.

--- Below this line: build details for the coding agent ---

Status: future plan. A blank "Owner's call" above is an open decision. Facts marked unverified come from `research/inputs.md`.

## Table of Contents

1. Problem and users
2. OKRs
3. Scope and non-goals
4. Invariants
5. Shared nouns and seams
6. Journeys
7. Capabilities Matrix
8. Epic map
9. Deferred decisions and risks

## Problem and users

Readers: the owner, the architect, coding agents. Builds on `brief.md` and `research/inputs.md` in this folder.

Nature activities near Kochi are announced as posters in WhatsApp groups and as links on scattered pages. The owner sees some, forgets most, and takes part rarely. The owner wants one short weekly list that makes each activity a yes or no decision, and a way to feed it by forwarding what they find.

- **Primary user:** the owner. Jobs: plan the weekend on Wednesday; add a find in two taps; fix or drop an item; open a poster quickly.
- **Later users:** friends and families (read only at first), organisers (credited, can ask for removal).
- **Non-users:** people who want every event; organisers who want ticketing.

This is a new product next to the existing site. It shares the site's tone, copy rules and "flag" habit. It needs a small server, which the site does not have today.

## OKRs

Proposed by the PM for the owner to adjust. Each key result has three bands.

**O1. The owner takes part in nature more often.**

| ID | Key result | Passable | Good | Great | How measured |
| --- | --- | --- | --- | --- | --- |
| OKR-1 | **Attended.** Activities the owner attended from the list, per month, by week 8 | 1 | 2 | 4 | Owner's "yes" to the weekly "Did you go?" line (CAP-12) |
| OKR-2 | **Scan time.** Time to read the Wednesday message and decide | 90 seconds | 60 seconds | 30 seconds | Owner times one read a month; proxy: message length in characters |

**O2. The list can be trusted and costs almost nothing to run.**

| ID | Key result | Passable | Good | Great | How measured |
| --- | --- | --- | --- | --- | --- |
| OKR-3 | **On time.** Wednesdays sent within 30 minutes of the set time, over 8 weeks | 7 of 8 | 8 of 8 | 8 of 8 with no manual step | Send log |
| OKR-4 | **Right facts.** Date, start time and place correct on the test set | 90% | 95% | 98% | Extraction test set, scored by rules |
| OKR-5 | **Cost.** Running cost per month at one reader | USD 10 | USD 5 | USD 2 | Provider bills |
| OKR-6 | **Fast reply.** Time from forward to confirmation reply | 2 minutes | 60 seconds | 20 seconds | Timestamps in the store |
| OKR-7 | **Few fixes.** Share of added items the owner had to correct | 30% | 15% | 5% | Edit log |

**O3 (later). Others get closer to nature through it.**

| ID | Key result | Passable | Good | Great | How measured |
| --- | --- | --- | --- | --- | --- |
| OKR-8 | **Stay.** Friends who joined and are still subscribed after 8 weeks | 50% | 70% | 85% | Subscriber records |

## Scope and non-goals

**In now (MVP, epics E01 to E04)**

- Forward a link, a poster image or a PDF poster to the digest's WhatsApp number. Web form as a second way in.
- Confirmation reply for every forward.
- Extraction of the decision fields, in English and Malayalam.
- Dedupe, categories, past-date expiry.
- Running web list for the Kochi region, unlisted, with a page per item that shows the poster.
- Wednesday message: at most 8 items, ranked, sent through an approved template.
- Owner tweaks in chat and on the web: pin, hide, correct, undo.
- Privacy and attribution rules below.
- Region as data, with one region filled in.

**Later, and what would bring it in**

| Later item | Brought in when |
| --- | --- |
| Friends and families subscribe (E05) | Owner has used it for 8 weeks and OKR-4 is at Good |
| Public list page (E05) | OQ-2 is decided |
| Automated sources: feeds and pages from the research list (E06) | Owner's forwards miss events the owner later hears about |
| Goa region (E07) | Goa plan is approved; a second home point and Konkani and Marathi test posters exist |
| Reminders, calendar file, map | Owner asks after using it |
| Recurring events as a series | More than a few repeats a month appear |

**Never**

- Reading the owner's group chats through an unofficial WhatsApp library.
- More than one unprompted message a week.
- Selling, sponsoring or ranking by payment. The project is non-commercial and open source.
- Booking or payment handling.

**Relation to the current product**

| Stays as it is | Added | Must not change |
| --- | --- | --- |
| The static site, its data and its scope locks | A small server, a database, a poster store, a scheduler | The demo's scope, routes and build |
| "Flag for review" to a Google Sheet | The same idea for activities: "Report a mistake" on an item | The flag endpoint |
| Copy rules: plain words, no em dashes, no exclamation marks, Indian spelling | The same rules for chat messages | |

## Invariants

Pass or fail rules every epic inherits.

- **INV-1: One a week.** The digest shall start at most one conversation per reader per week.
- **INV-2: Hard cap.** The Wednesday message shall list at most 8 activities and shall not exceed 2,000 characters.
- **INV-3: No unconfirmed dates.** IF an activity has no date, or its date failed the date check and the owner has not confirmed it, THEN the digest shall not include it in any message to any reader.
- **INV-4: Nothing past.** The digest shall not show an activity in a message or in the current list after its end time has passed.
- **INV-5: Once only.** The digest shall show an activity once, however many times it was received.
- **INV-6: No personal contact details in text.** The digest shall not publish a phone number, personal email address or private person's name as text in a message or on a page. Organiser organisation names are allowed.
- **INV-7: Credit and source.** Every activity shown shall name its organiser when stated, and link to its source or show its poster.
- **INV-8: Official routes only.** The digest shall send and receive WhatsApp messages only through Meta's official API.
- **INV-9: Not stated, not guessed.** IF a field is not stated in the source, THEN the digest shall store it as not stated and shall not fill it from general knowledge.
- **INV-10: Owner wins.** A value the owner set shall not be overwritten by a later automatic read.
- **INV-11: Opt-in.** The digest shall message only readers who asked for it in writing, and shall stop when a reader says stop.
- **INV-12: Never lose a forward.** IF a forward arrives and any later step fails, THEN the digest shall keep the original and tell the owner it could not be read.
- **INV-13: Posters private by default.** A poster image shall be reachable only through an unguessable link until the owner decides OQ-2.

## Shared nouns and seams

### Nouns

| Noun | What it is | States | Record held in |
| --- | --- | --- | --- |
| Forward | One thing the owner sent in: text, link, image or PDF | received, read, failed | Digest store |
| Activity | One real-world or online event or call for help | needs a look, listed, pinned, hidden, past | Digest store |
| Source | A link or poster that an activity came from. One activity can have several | kept, deleted (posters after 30 days past the event) | Digest store, poster store |
| Category | One of: Walks and outings; Counts and surveys; Clean-ups and planting; Volunteer calls; Talks and workshops; Camps and festivals. "Other" when none fits | fixed list | Config |
| Mode | In person or Online | fixed list | Config |
| Region | A named area with a home point, a time zone, languages and a send time. First: Kochi (Kerala). Later: Goa | active, planned | Config table |
| Reader | A person who gets the Wednesday message. The owner is a reader with edit rights | invited, opted in, paused, stopped | Digest store |
| Weekly list | The ranked, capped set for one region and one week | building, sent | Digest store |
| Top pick | One of at most 3 activities ranked highest | | Part of the weekly list |
| Tweak | An owner action: pin, hide, correct, undo | applied, undone | Edit log |

### Decision-ready item format

Every activity carries these fields. The same order is used in the message and on the web.

| Field | Rule | In the message when missing |
| --- | --- | --- |
| What | Title, at most 8 words, plus the category word | Never missing |
| When | Day, date, start and end time, Indian Standard Time | Item is not sent (INV-3) |
| Where | Place name, and "about N km" from the region's home point, or "Online" | Place: item is not a top pick. Distance: left out |
| Cost | "Free", or "Rs N per person" | Left out |
| Effort | Easy, Moderate or Hard, from stated duration and terrain | Left out |
| Family | "Good for children" or "Adults only", only when the source says or clearly shows it | Left out |
| Deadline | "Book by day date", or "No booking" | Left out |
| Link or poster | Link to the activity when there is one, otherwise a link to the poster page | Never missing |
| Organiser | Organisation name | Left out of the message; "Not stated" on the page |

On the item page, a missing field reads "Not stated".

### Seams

| Outside system | What crosses | Owner of the other side |
| --- | --- | --- |
| WhatsApp Cloud API (Meta) | In: messages and media. Out: replies, template, images | Meta |
| Model provider (Anthropic) | Out: poster image or page text. In: fields as structured data | Anthropic |
| Organiser pages | Out: one fetch per forwarded link | Each organiser |
| The Close to Nature site | A link to the list page. Shared styles and copy rules | This project |

```mermaid
flowchart LR
  O[Owner on WhatsApp] -->|forwards| W[WhatsApp Cloud API]
  W --> D[Digest service]
  F[Web form] --> D
  D -->|image or text| M[Vision and text model]
  D -->|fetch| P[Organiser page]
  D --> L[Web list and poster pages]
  D -->|Wednesday template and list| W
  W --> O
```

## Journeys

- **UJ-1: Add a find.** The owner sees a poster in a group, forwards it to the digest number, and within a minute gets a reply stating what was understood. (E01)
- **UJ-2: Plan on Wednesday.** At 7:00 am the owner gets a short notice, taps "Show my list", reads three top picks and a few more, taps one link to book. (E03)
- **UJ-3: See the poster.** The owner replies with an item's number and receives the poster in the chat, or opens the item page. (E02, E03)
- **UJ-4: Tweak.** The owner replies "hide 4" or opens the edit link and fixes a date. The list updates at once. (E04)
- **UJ-5: Look mid-week.** On Saturday the owner opens the web list to see what is on tomorrow. Past items are gone. (E02)
- **UJ-6 (later): A friend joins.** A friend sends "join" to the number, picks a region, and gets the next Wednesday message. (E05)

## Capabilities Matrix

| ID | Capability | MVP or later | Owning Epics | OKRs Moved |
| --- | --- | --- | --- | --- |
| CAP-1 | **Forward to add.** Accept links, images and PDFs in chat; accept the same on a web form | MVP | E01 | OKR-6 |
| CAP-2 | **Read and structure.** Turn a link or poster into the item format, English and Malayalam, with "not stated" for gaps | MVP | E01 | OKR-4, OKR-7 |
| CAP-3 | **Confirm.** Reply with what was understood, or with what is missing | MVP | E01 | OKR-6, OKR-7 |
| CAP-4 | **Dedupe.** Merge repeats of the same activity and keep every source | MVP | E01 | OKR-2 |
| CAP-5 | **Running list.** Web list by region with categories, expiry of past dates and a page per item that shows the poster | MVP | E02 | OKR-1 |
| CAP-6 | **Wednesday message.** Rank, cap at 3 top picks plus 5, compose and send through an approved template | MVP | E03 | OKR-1, OKR-2, OKR-3 |
| CAP-7 | **Poster in chat.** Send the poster and full details when the owner replies with a number | MVP | E03 | OKR-2 |
| CAP-8 | **Owner tweaks in chat.** Pin, hide, correct, undo, pause a week | MVP | E04 | OKR-7 |
| CAP-9 | **Owner tweaks on the web.** The same actions on an edit page, plus preferences: distance, categories, send time | MVP | E04 | OKR-7 |
| CAP-10 | **Privacy and credit.** Strip contact details from text, keep posters unlisted, name the organiser, allow removal requests | MVP | E01, E02 | |
| CAP-11 | **Region.** Region as data: home point, languages, time zone, send time | MVP (one region), later (Goa) | E01, E07 | |
| CAP-12 | **Attendance check.** One "Did you go?" line for items the owner marked as going | MVP | E03 | OKR-1 |
| CAP-13 | **Readers.** Join, opt in, pause, stop; owner review before send | Later | E05 | OKR-8 |
| CAP-14 | **Automated sources.** Read feeds and pages on a schedule into the same pipeline | Later | E06 | OKR-1 |
| CAP-15 | **Health.** Alerts when a send fails or forwards pile up; test set run on each change | MVP | E01, E03 | OKR-3, OKR-4 |

## Epic map

First epic: **E01**. It proves the riskiest parts: Meta setup and poster reading. Until Meta setup works, E01 can be exercised through the web form.

### E01: Capture
- Owns CAP-1, CAP-2, CAP-3, CAP-4, CAP-10 (text), CAP-11, CAP-15 (test set).
- The owner forwards a link or poster and gets a correct confirmation.
- Check: 20 real forwards in a week, each stored once, each with a reply inside 2 minutes.
- Moves OKR-4, OKR-6, OKR-7. Needs nothing from other epics.

Saved for this epic:
- Reply wording and the "needs a look" cases are in `ux.md`.
- Instagram and Facebook links often cannot be opened; ask for a screenshot.
- A caption sent with an image belongs to that image.
- Dedupe keys: same link; or same date, same place and similar title.
- Effort bands: Easy is under 2 hours on flat ground or seated; Moderate is 2 to 4 hours or uneven ground; Hard is over 4 hours or steep.

### E02: Running list
- Owns CAP-5, CAP-10 (posters and credit).
- A phone-first page that always shows the current list, and a page per item with its poster.
- Check: an item forwarded at noon is on the page by 12:02; an item from yesterday is gone.
- Moves OKR-1. Needs E01.

Saved for this epic:
- Sections: This week, Later, Needs a look (owner only).
- "Report a mistake" on each item, in the spirit of the site's "Flag for review".
- Posters are deleted 30 days after the activity ends; the fields stay for 12 months.

### E03: Wednesday message
- Owns CAP-6, CAP-7, CAP-12, CAP-15 (send alerts).
- One message a week with at most 8 items, and the poster on request.
- Check: 4 Wednesdays in a row arrive on time, each under 2,000 characters, with no past or repeated item.
- Moves OKR-1, OKR-2, OKR-3. Needs E01 and E02.

Saved for this epic:
- Ranking order: pinned; booking closes soonest; within distance; liked categories; good for children; free; not shown before; complete fields.
- "Book now for later" holds later events whose booking closes this week. They count inside the cap of 8.
- When nothing is on: send a two-line message that says so. Do not skip silently.
- If the owner wrote to the number in the last 24 hours, send the list directly without the template step.

### E04: Owner tweaks
- Owns CAP-8, CAP-9.
- The owner pins, hides and corrects by chat or web, and sets preferences.
- Check: "hide 4" removes the item from the page within a minute and from the next message; "undo" restores it.
- Moves OKR-7. Needs E01 and E02.

Saved for this epic:
- The edit page opens from a link the digest sends in chat. No password.
- A corrected field is locked against later automatic reads (INV-10).

### E05 (later): Friends and families
- Owns CAP-13. Join by message, opt-in record, owner review before send, public list if OQ-2 allows.
- Needs E01 to E04, and decisions OQ-2 and OQ-4.

### E06 (later): Automated sources
- Owns CAP-14. Feeds and pages named in `research/inputs.md` section 3, read on a schedule, each item marked as machine-found until the owner has seen it.

### E07 (later): Goa
- Owns CAP-11 for a second region. Depends on the separate Goa plan in `_bmad-output/future/goa/`.

## Deferred decisions and risks

### Open questions

| ID | Question | Who settles it | Needed by |
| --- | --- | --- | --- |
| OQ-1 | Home area, and the largest distance for a top pick [ASSUMPTION: Kochi city centre, 60 km] | Owner | E03 |
| OQ-2 | May posters appear on a public page: only with the organiser's yes, or when taken from the organiser's own public post, or never | Owner | E05 |
| OQ-3 | Is Malayalam poster reading accurate enough, or is a second reading tool needed | Architect, after the test set runs | E01 |
| OQ-4 | How friends join, and whether the owner checks the list before it goes to them | Owner | E05 |
| OQ-5 | Meta business verification, template category and India price (see `adr-channel.md`, OQ-C1 to OQ-C3) | Owner, on Meta's pages | Before setup |
| OQ-6 | Should the owner get a Tuesday evening preview. Recommended off while the owner is the only reader | Owner | E03 |

### Risks to the whole

| Risk | What is being done |
| --- | --- |
| A wrong date is sent | INV-3; date check by rules; the confirmation reply states the date; test set gate OKR-4 |
| Meta setup stalls or the template is refused | Web form and email fallback; 14-day limit in `adr-channel.md` |
| The owner stops forwarding, so the list is empty | "Nothing on" message keeps the habit honest; automated sources (E06) are the answer if it lasts |
| The list grows into a feed | INV-1 and INV-2 are fixed limits, not settings |
| A poster shows a private person's number | INV-6, INV-13; posters unlisted; removal on request |
| Copyright in posters. Indian fair dealing for a digest is untested (research section 5) | Credit and link (INV-7); posters private until OQ-2; remove on request. Not legal advice |
| Facts about WhatsApp pricing and rules are unverified | Re-check Meta's pages before setup (`setup.md`, step 1) |
