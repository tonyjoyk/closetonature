---
title: "Nature digest: product brief"
template: brief
label: "Product Brief"
status: draft
scope: future (not part of the current demo build)
author: "Mary (analyst persona), written by hand to the brief template"
created: "2026-12-05"
updated: "2026-12-05"
inputs:
  - _bmad-output/future/nature-digest/research/inputs.md
---

# Nature digest: product brief

## For decision

This brief asks you to confirm the problem, who the digest is for first, and how small the first version should be. It is a plan for a future version. It changes nothing in the current demo.

### Summary

- **What:** One short WhatsApp message every Wednesday that lists nature activities near you, each ready to decide on. A web page holds the same list and grows through the week. You add things by forwarding them to a WhatsApp number.
- **For whom:** You first. Then friends and families like the people the main site serves.
- **Why now:** Walks, counts, clean-ups and workshops are announced across many chats and pages. Most are seen too late or not at all.
- **Scope:** Kochi area first. Your forwards are the only source at the start. Goa and automated sources come later.
- **Biggest risk:** The list becomes one more thing to keep up with. The guard is a hard limit of eight items and one message a week.

### Decisions needed

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| Take this up after the demo ships | A) Yes, as the next initiative · B) Park it | A: it serves the same goal as the site and costs little to run | |
| Who gets the first version | A) You only for 8 weeks, then friends · B) You and a few friends from day one | A: you learn what a good list looks like before anyone else relies on it | |
| Is the web list public at the start | A) Unlisted link only you have · B) Public page | A: posters carry phone numbers and names (see PRD, INV-6) | |

### What changed since last version

- First version.

### Open questions

- OQ-B1: Do you want to track which activities you attended? It is the main success measure.
- OQ-B2: What is your home area for "distance"? The plan assumes Kochi city centre.

--- Below this line: build details for the coding agent ---

Status: future plan. Do not build from this until the owner fills the decisions above. Facts marked "unverified" come from `research/inputs.md`, where vendor pages could not be opened.

## Executive summary

The owner wants to spend more time in nature and, in time, help others do the same. Activities exist: bird walks, counts, beach clean-ups, calls for volunteers, online talks. They are announced as posters in WhatsApp groups, links on scattered sites, and posts that scroll away. The cost of finding them is higher than the cost of going.

The nature digest turns that stream into one calm message a week. The owner forwards anything they see to a dedicated WhatsApp number. The system reads the link or poster, pulls out what, when, where, cost and deadline, removes repeats, and keeps a running list on a web page. On Wednesday morning the owner gets a short message: three top picks and up to five more, each with the facts needed to say yes or no and a link to the activity or its poster.

It is small on purpose. One person can set it up and run it for a few US dollars a month. The first version serves one reader. If it changes what the owner does on weekends, the same list can go to friends and families, and later to Goa.

## Problem

- Announcements are scattered. They sit in group chats the owner is in, on society blogs, on registration forms and in newspapers. The research found no single current listing for Kochi (`research/inputs.md`, section 3).
- Many exist only as a poster image. The date and place are inside a picture, sometimes in Malayalam, so they cannot be searched or sorted.
- They arrive at the wrong time. A poster seen on Monday for an event three weeks away is forgotten by the weekend it matters.
- The same event is forwarded several times by different people, which adds noise.
- The owner already feels there is too much information. Any answer that adds a daily feed makes the problem worse.

What it costs today: the owner wants to take part and mostly does not, because deciding takes more effort than it should.

## Solution

A weekly, decision-ready list with three surfaces.

1. **Forward to add.** The owner forwards a link or poster to a WhatsApp number that belongs to the digest. A short reply confirms what was understood.
2. **Running list on the web.** A phone-first page that always shows the current list, with each poster one tap away. The owner can pin, hide or correct items there.
3. **The Wednesday message.** One WhatsApp message a week. Top picks first, then "also this week". Each item states what, when, where and how far, cost, effort, whether children are welcome, the booking deadline, and one link.

Behind these, a small pipeline reads posters and pages with a vision model, checks dates with plain rules, merges repeats and ranks by simple, visible rules.

## What makes it different

- **It ends.** A fixed limit of eight items and one message a week. Event sites and group chats have no end.
- **It starts from what the owner already does.** Forwarding in WhatsApp is the only new habit.
- **Posters count.** Most listing tools need a link. Here a photo of a poster is a full entry.
- **It is honest about gaps.** A field the poster does not state is left out or shown as "Not stated". Nothing is guessed.
- **Alternatives today:** scrolling group chats, saving posters to the phone gallery, starring messages, or doing nothing. None of them sorts by date or removes past events.

## Who it serves

- **The owner (first and only user in v1).** Lives in the Kochi area. In several nature-related WhatsApp groups. Wants to go to more walks and counts, and to plan the weekend on Wednesday. Great looks like: reads the message in under a minute and attends something at least twice a month.
- **Friends and families (later).** The same people the main site serves: parents with children and people planning wildlife outings. They want two or three good options, not a calendar. They will read but mostly not forward.
- **Organisers (indirectly).** Small societies and volunteer groups. They gain reach if they are credited and linked. They must be able to ask for removal.
- **Not for:** organisers who want a ticketing tool, or people who want every event in the state.

## Success criteria

"Less overwhelming" is defined so it can be checked:

| What "less overwhelming" means | How to check |
| --- | --- |
| One message a week, never more unless the owner asks | Count of messages the digest starts each week is 1 |
| The message can be read in under a minute | At most 8 items and about 1,500 characters; owner times a read once a month |
| No item needs a second source to decide | Every top pick has date, time, place and a link or poster |
| Nothing stale | No item whose date has passed appears in a message or on the page |
| No repeats | The same event appears once, however many times it was forwarded |

The outcome that matters: the owner attends more. Target bands are in the PRD (OKR-1).

## Scope

**v1 delivers**

- Forward links and posters to a WhatsApp number, with a confirmation reply.
- Extraction of the decision fields from links and posters, English and Malayalam.
- A running web list with poster view, for the Kochi area.
- The Wednesday message with a hard limit, ranking and expiry of past dates.
- Owner tweaks by chat and on the web: pin, hide, correct.

**Outside v1**

- Other readers, public sharing and an opt-in flow for them.
- Automated sources such as blogs and feeds.
- Goa and any other region.
- Reading group chats directly. The official WhatsApp route cannot do this (`adr-channel.md`).
- Calendar sync, reminders, booking, payments, maps.

## Vision

If the owner's own weekends change, the digest becomes a quiet public service: a weekly list for Kochi families, then for Goa, credited to the people who run the activities. The main site answers "what lives near me". The digest answers "what can I do about it this week". Together they move a person from interest to being outdoors with others.

## Assumptions

- [ASSUMPTION: the owner's home area is Kochi city centre for distance.] See OQ-B2.
- [ASSUMPTION: the owner sees roughly 5 to 30 relevant posts a week.] Cost and limits in `architecture.md` are sized for this.
- [ASSUMPTION: the owner is willing to keep a second SIM for the digest's WhatsApp number.] See `setup.md`.
