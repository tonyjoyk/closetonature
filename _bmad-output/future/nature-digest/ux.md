---
title: "Nature digest: quick UX spec"
template: ux-quick
label: "Quick UX Spec"
status: draft
scope: future (not part of the current demo build)
author: "Sally (UX designer persona), written by hand to the ux-quick template"
created: "2026-12-05"
updated: "2026-12-05"
inputs:
  - _bmad-output/future/nature-digest/prd.md
  - docs/design/README.md (section 3, copy rules)
---

# Nature digest: quick UX spec

## For decision

This spec asks you to approve how the Wednesday message reads, how a forward is confirmed, and how a poster is shown.

### Summary

- **What:** The wording and layout of the Wednesday message, the forward-and-confirm chat, the web list and the poster page.
- **For whom:** You, reading on a phone, short of time.
- **Why now:** The message is the product. Its shape decides what the system must extract.
- **Scope:** WhatsApp chat and a phone-first web page. No app. No change to the current site's screens.
- **Biggest risk:** WhatsApp shows links as long raw addresses, which makes a list look busy. Short links on our own address fix this but need a domain.

### Decisions needed

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| How the Wednesday message arrives | A) Short notice with a "Show my list" button, then the list · B) Whole list inside the approved template | A: templates cannot hold a free list safely, and one tap keeps the notice calm | |
| Links in the message | A) Short links on our own address · B) Raw organiser links | A: every item is the same length and easy to scan | |
| Category shown as | A) One plain word before the date · B) An emoji · C) Group headings | A: reads aloud well and matches the site's black-and-white style | |
| Tuesday evening preview | A) Off for now · B) On | A: a second weekly message works against "less" | |
| Confirmation for several forwards at once | A) One combined reply after a minute of quiet · B) One reply each | A: five posters should not cause five buzzes | |

### What changed since last version

- First version.

### Open questions

- UXQ-1: Do you want the "Did you go?" line?
- UXQ-2: Is "about 14 km" from Kochi city centre useful, or should it be from your own area?
- UXQ-3: WhatsApp limits used here are from general knowledge and need a check on Meta's pages.

--- Below this line: build details for the coding agent ---

Status: future plan. This one file holds the full experience spec. No separate `EXPERIENCE.md` was written, so this file is the reference for builders. All activities and organisers in the examples are made up.

## Table of Contents

1. Goal and surfaces
2. Key flow
3. States and microcopy
4. Visual direction and mockups
5. Open questions

## Goal and surfaces

Goal: the owner reads one message on Wednesday and can say yes or no to each activity in under a minute (PRD OKR-2).

| Surface | Form | Used for |
| --- | --- | --- |
| S1. Chat with the digest number | WhatsApp, phone | Forward to add, confirmation, the Wednesday message, poster on request, tweaks |
| S2. Running list | Web page, phone first, works on a computer | The full current list through the week |
| S3. Item page | Web page | The poster, all fields, source and credit |
| S4. Edit view | S2 and S3 with owner controls, opened from a link sent in chat | Pin, hide, correct, preferences |

Principles, each with what it does for an overwhelmed reader:

| Principle | What it does for the reader |
| --- | --- |
| One message a week, and it ends | Removes the feeling of a feed that must be kept up with |
| Same fields, same order, every item | The eye learns where "when" and "cost" sit after two items |
| Most decisive facts first: what, then when, then where | A "no" can be reached on line two |
| Words, not symbols | No legend to learn. Works with a screen reader |
| Missing facts are left out of the message | Short lines. No "N/A" noise. The item page says "Not stated" |
| The digest says what it understood | The owner trusts it, or corrects it in one reply |
| Nothing needs a reply | Reading is enough. Replies are optional extras |

Copy rules (from `docs/design/README.md`, section 3): short, complete sentences in everyday words. No em dashes. No exclamation marks. Indian spelling. Every number has a word next to it. Also for chat: no emoji, no "Hi there", no sign-off.

WhatsApp formatting used [ASSUMPTION: from general knowledge, not checked on Meta's pages on 5 Dec 2026]:

- `*bold*` for titles and the two section labels. `_italic_` not used.
- Line breaks and numbered lines. No tables, no headings, no hidden link text.
- A link is shown as its raw address, so links are short and sit on their own line.
- Text message limit about 4,096 characters; image caption about 1,024; template body about 1,024; template variables cannot hold line breaks. The design stays far inside these.
- Link previews are turned off for the list, so it does not grow a large card.

## Key flow

### Flow A: forward to add (protagonist: the owner)

Trigger: the owner sees a poster in a group chat.

1. Long-press, Forward, pick "Nature list" (the digest number saved as a contact).
2. The digest shows the message as read at once.
3. Within about a minute, one reply states what was understood (see microcopy M1).
4. If something is wrong, the owner replies in plain words, for example `fix date 14 Dec`. The digest replies with the changed line (M7).
5. The item is on the web list.

Climax: the reply shows the right date and place without the owner typing anything.

Failure branch: the poster's date cannot be read. The reply asks for the date only (M4). The item waits in "Needs a look" and is not sent to anyone (PRD INV-3).

Several forwards in a burst: the digest waits for 60 seconds of quiet, then sends one combined reply (M2).

### Flow B: Wednesday message

Trigger: Wednesday, 7:00 am Indian Standard Time.

1. A short notice arrives (the approved template):

   ```
   Your nature list for this week is ready. 3 top picks and 4 more near Kochi. Tap Show my list to read it here.

   [ Show my list ]   [ Open the page ]
   ```

2. The owner taps "Show my list". The list arrives as the next message.
3. The owner reads. Optional: taps a link, or replies with a number to get the poster.

If the owner wrote to the digest number in the last 24 hours, step 1 is skipped and the list arrives directly.

The list, as sent on Wednesday 9 December 2026. **Sample only. Every activity below is made up.**

```
*Nature this week* · Kochi
Wed 9 Dec · 3 top picks and 4 more

*Top picks*

*1. Mangrove walk at low tide*
Walk · Sun 13 Dec, 6:30 to 9 am
Kadamakudy, about 14 km · Free · Easy
Good for children · Book by Fri 11 Dec
ctn.example/a/k7

*2. Beach clean-up*
Clean-up · Sat 12 Dec, 7 to 9 am
Fort Kochi beach, about 11 km · Free · Easy
No booking
Poster: ctn.example/a/m2

*3. Know your backyard birds*
Talk · Thu 10 Dec, 7 to 8 pm
Online · Free
Book by Thu 10 Dec, 12 noon
ctn.example/a/p4

*Also this week*

4. Count · Sat 12 Dec, 6 am · Wetland bird count, Thrissur, about 70 km · Volunteers needed
ctn.example/a/q9

5. Walk · Sun 13 Dec, 4 pm · Butterfly walk, Kalamassery, about 12 km · Rs 100 per person
Poster: ctn.example/a/r3

6. Workshop · Tue 15 Dec, 6 pm · Nature journalling, online · Free
ctn.example/a/t5

*Book now for later*

7. Camp · Sat 9 to Sun 10 Jan · Forest camp, Thattekkad, about 55 km · Rs 1,500 per person · Book by Mon 14 Dec
ctn.example/a/v8

2 more on the page: ctn.example/kochi
Reply with a number to see its poster.
```

Why it is built this way:

| Choice | What it does for the reader |
| --- | --- |
| First line names the week, place and count | The reader knows how much there is before starting |
| Three top picks, in full | Three is a number a person can hold and compare |
| "Also this week" as single lines | A second glance, not a second task |
| Category word starts line two | "Clean-up" or "Online" can end the decision at once |
| Day before date ("Sun 13 Dec") | People plan by weekday |
| "about 14 km" | A rough distance is honest and enough to decide |
| Deadline on the last fact line | The one thing that needs action today is easy to find |
| "Poster:" before a link that opens a poster | The reader knows what the tap will show |
| "2 more on the page" | The cap is kept, and nothing is hidden |
| Last line offers one optional action | No list of commands to read each week |

Layout rules for the composer:

- Top pick: title line in bold; line two is category, day, date, time; line three is place, distance, cost, effort; line four is family and deadline; line five is the link. A line with nothing to say is dropped.
- "Also this week": one line of category, day, date, start time, title, place, distance, and one extra fact; then the link.
- At most 8 numbered items in total across the three groups. "Book now for later" appears only when it has an item.
- Target length 1,500 characters. Hard limit 2,000. If over, shorten "Also this week" first.
- Times use "6:30 to 9 am". Money uses "Rs N per person". Dates never appear without the weekday.

### Flow C: see the poster

- In chat: the owner replies `2`. The digest sends the poster image with a caption of all known fields (M9).
- On the web: every row has a small poster thumbnail. A tap opens the item page (S3) with the poster at full width. A second tap opens the image alone, where the phone's pinch zoom works.
- An item with a link and no poster shows the link's preview image if the page has one, or no image.

### Flow D: tweak

- In chat: `pin 1`, `hide 4`, `fix 3 time 7 am`, `undo`, `skip this week`, `list`, `edit`, `help`, `stop`. Numbers refer to the last list sent. Plain sentences also work, for example "the walk is on the 14th, not the 13th"; the digest replies with the change it made and how to undo it.
- On the web: the owner sends `edit`. The digest replies with a private link that works for 24 hours. The list opens with Pin, Hide and Edit on each row, and a Preferences section: largest distance, categories to favour, send time, home area.

## States and microcopy

Chat replies. Text in braces is filled in.

| ID | When | Exact text |
| --- | --- | --- |
| M1 | One forward read | `Added: {title}. {Day date}, {time}, {place}. {Cost}. If this is wrong, reply fix and what to change.` |
| M2 | Several forwards read | `Added 3 activities:` then one line each `1. {title}, {Day date}` then `1 needs a look: I could not read its date. Reply with the date, or reply skip.` |
| M3 | Same activity already listed | `This is already on the list: {title}, {Day date}. I kept your copy as a second source.` |
| M4 | Date or place could not be read | `I saved this poster but could not read the {date or place}. Reply with the {date or place}, or reply skip.` |
| M5 | Date has passed | `This one was on {Day date}, so I left it out.` |
| M6 | Link cannot be opened (for example a login wall) | `I cannot open this link. Please send a screenshot of the post.` |
| M7 | After a fix | `Changed: {title} is now {Day date}, {time}. Reply undo to reverse.` |
| M8 | Not an activity | `I could not find an activity in this. Reply add to keep it anyway.` |
| M9 | Reply with a number | Image, with caption: `{title}` / `{Category} · {Day date}, {time}` / `{place}, about {N} km` / `{cost} · {effort}` / `{deadline}` / `By {organiser}` / `{link}` |
| M10 | Reading is taking longer than 2 minutes | `Saved. I will read it shortly.` |
| M11 | A week with nothing | `*Nature this week* · Kochi` / `Nothing on the list for the next 8 days. Forward a poster or link here and it will be added.` |
| M12 | Attendance check, last line of next week's list, only if the owner said going | `Last week you planned to go to {title}. Did you go? Reply yes or no.` |
| M13 | First message from the owner (opt-in) | `You will get one nature list each Wednesday at 7:00 am. Forward posters or links here to add them. Reply stop at any time to end this.` |
| M14 | `help` | `Forward a poster or link to add it. Reply list for the current list, a number for a poster, pin or hide with a number, edit for the web page, stop to end.` |
| M15 | A stranger writes to the number (before friends can join) | `This number is not open yet.` Sent once. |
| M16 | `stop` | `Done. You will not get the Wednesday list. Reply join to start again.` |

Web page states.

| State | What shows |
| --- | --- |
| Empty | "Nothing on the list yet. Forward a poster or link to the WhatsApp number and it will appear here." |
| Loading | The page is sent ready from the server. No spinner |
| Item reading in progress | Row with the poster thumbnail and "Reading this poster." |
| Needs a look (owner only) | Row with "Date not read" and an Edit button |
| Item removed | "This activity has passed or was removed." with a link to the list |
| Poster deleted (30 days after the event) | Fields stay. "The poster is no longer kept." |
| Error | "The list could not be loaded. Please try again." |
| Edit link expired | "This edit link has ended. Send edit in the chat for a new one." |

Accessibility basics: the poster's text is also on the item page as text ("What the poster says"), in the original language and in English, so the facts never live only in an image. Poster images have alt text: "Poster for {title}". Buttons are at least 44 points tall. Everything works by tap and keyboard; nothing depends on hover.

## Visual direction and mockups

Inherits the site's design system: black and white, the site's fonts, only photos and posters in colour. No new tokens.

S2, running list (phone width):

```
Nature near Kochi
Updated today, 9 activities.

[All 9] [Walks 3] [Counts 1] [Clean-ups 1] [Talks 2] [More]

This week
+--------------------------------------------+
| Mangrove walk at low tide         [poster] |
| Walk · Sun 13 Dec, 6:30 to 9 am            |
| Kadamakudy, about 14 km · Free · Easy      |
| Good for children · Book by Fri 11 Dec     |
+--------------------------------------------+
| Beach clean-up                    [poster] |
| Clean-up · Sat 12 Dec, 7 to 9 am           |
| Fort Kochi beach, about 11 km · Free       |
+--------------------------------------------+

Later
| Forest camp                       [poster] |
| Camp · Sat 9 to Sun 10 Jan · Book by Mon 14 Dec |

How this list is made · Report a mistake
```

- Sorted by date within each section. Pinned items carry the word "Pinned".
- Category chips show counts and filter in place. "All" is the default.
- One row is one tap target and opens S3.

S3, item page:

```
< Back to the list

Mangrove walk at low tide
Walk

[        poster, full width        ]
Tap the poster to see it larger.

When      Sun 13 Dec, 6:30 to 9 am
Where     Kadamakudy, about 14 km from Kochi
Cost      Free
Effort    Easy
Children  Good for children
Booking   Book by Fri 11 Dec
By        Organiser A (sample)

[ Open the organiser's page ]

What the poster says
(the poster's text, original language first, then English)

Added on Mon 7 Dec from a forwarded poster.
Contact details are on the poster.
Report a mistake · Ask us to remove this
```

- The primary button is "Open the organiser's page" when a link exists. When there is no link, the poster is the primary content and the line reads "This activity has no web page. The details are on the poster."
- Phone numbers are not repeated as text (PRD INV-6).
- S4 adds a row of owner controls under the title: Pin, Hide, Edit. Edited fields show "Checked by you".

No interactive mockup was made. The text wireframes above are the reference until one is.

## Open questions

| ID | Question | Owner |
| --- | --- | --- |
| UXQ-1 | Keep the "Did you go?" line (M12)? | Owner |
| UXQ-2 | Distance from Kochi city centre or from the owner's own area? | Owner |
| UXQ-3 | Confirm WhatsApp limits and template rules on Meta's pages: text length, caption length, buttons on templates, variables | Architect, before build |
| UXQ-4 | Is there a domain for short links, or do links use the hosting provider's default address? | Owner (`setup.md`) |
| UXQ-5 | Should the list page be linked from the main site, which is desktop-only for now, while this page is phone-first? | Owner, when E02 is planned |
