---
title: "Decision record: channel for the nature digest"
template: decision-record
status: draft
scope: future (not part of the current demo build)
author: "Winston (architect persona), written by hand to the decision-record template"
created: "2026-12-05"
updated: "2026-12-05"
inputs:
  - _bmad-output/future/nature-digest/research/inputs.md
---

# Decision record: channel for the nature digest

## For decision

This record asks you to choose how items come in and how the Wednesday message goes out.

### Summary

- **What:** Use the official WhatsApp Cloud API with a number kept only for the digest. You forward items to that number one-to-one. The Wednesday message comes from it.
- **For whom:** You now. Friends and families later, on the same number.
- **Why now:** Every other part of the design depends on the channel.
- **Scope:** Input and weekly send only. The web list exists under every option.
- **Biggest risk:** Meta's sign-up may ask for business documents a personal project does not have. This is unverified. The fallback is email plus the web page, then Telegram.

### Decisions needed

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| Channel | A) WhatsApp Cloud API, dedicated number · B) Telegram bot · C) Email plus web page · D) Hybrid: Telegram or web in, WhatsApp out | A: it is the only option that keeps both habits in WhatsApp within the rules | |
| If Meta sign-up is blocked for 14 days | A) Run on email plus web page · B) Move to Telegram · C) Wait | A: no new app to install; switch back when the number works | |
| Link a personal number through an unofficial library | A) Never · B) Accept the risk | A: it breaks WhatsApp's terms and a ban would cost your personal WhatsApp | |

### What changed since last version

- First version.

### Open questions

- OQ-C1: Does Meta require business verification for one number sending a few template messages a week? Unverified.
- OQ-C2: Will Meta class the Wednesday template as marketing? Likely, unverified.
- OQ-C3: Meta's current India price per message. Vendor figures disagree.

--- Below this line: build details for the coding agent ---

## Status

Proposed, 5 Dec 2026. The owner decides. Not accepted until the "Owner's call" cells above are filled.

## Context

The owner wants two things in WhatsApp: to send finds into "a chat" during the week, and to receive one list on Wednesday. These facts constrain the choice. Each comes from `research/inputs.md`; that research could not open Meta, Twilio or Telegram pages, so items are verified only through search summaries unless marked.

| Fact | Status |
| --- | --- |
| The official WhatsApp APIs cannot read an ordinary group chat. Meta's Groups API covers only groups it creates, with at most 8 people, and needs an Official Business Account. | Verified via search summary. How to get that account status: unverified |
| A person can message or forward to a business number one-to-one. Text, links and images arrive through a webhook (a web address Meta calls when a message arrives). Images come as a media ID that must be downloaded within about 5 minutes of asking for its link, and stay available about 7 days. | Verified via search summary |
| When a person messages the business number, a 24-hour window opens. Inside it the business can reply in free text. Outside it, only a pre-approved template can be sent. | Verified |
| A weekly message is outside the window, so it needs an approved template and the reader's opt-in. | Verified |
| A weekly events template will probably be classed as marketing. Meta decides. | Researcher's reading, unverified |
| India price for a marketing template: about INR 0.86 to INR 1.09 per message, from vendor blogs. A change on 1 Oct 2026 was reported. | Unverified |
| Replies inside the 24-hour window are free. One vendor says some become billable from 1 Oct 2026 with 1,000 free a month. | Unverified |
| A number active in the ordinary WhatsApp app must leave it before joining the Cloud API. A personal number cannot be used as it is. | Verified via vendor docs |
| Unofficial libraries that link a normal account can read groups. They break WhatsApp's terms. The number can be banned without warning. | Verified that projects call themselves unofficial; ban likelihood has no official figure |
| A Telegram bot can read every message in a group when added with privacy mode off or as admin. Bot API is widely described as free. Readers must have Telegram and start the bot. | Group reading verified via search summary; "free" unverified |
| Email and a web page have no template, window or approval rules. | Not researched in detail |

Governing requirements: PRD CAP-1 (forward to add), CAP-6 (Wednesday message), INV-1 (one message a week), INV-8 (official routes only), OKR-5 (running cost).

## Decision drivers

Most important first.

1. **Fits the owner's habit.** Forwarding and reading happen where the owner already is.
2. **No risk to the owner's personal WhatsApp.**
3. **One person can set it up and keep it running.**
4. **Cost near zero at one reader, small at fifty.**
5. **Works later for friends who will not install a new app.**
6. **Can be swapped.** If the channel fails, the list and pipeline survive.

## Options considered

| | A. WhatsApp Cloud API, dedicated number | B. Telegram bot | C. Email plus web page | D. Hybrid (Telegram or web in, WhatsApp out) | E. Unofficial WhatsApp library |
| --- | --- | --- | --- | --- | --- |
| How items come in | Forward one-to-one to the digest number | Forward to the bot, or add the bot to a group | Forward to an inbox, or a web form | Telegram bot or web form | Linked account sees every chat |
| Reads an existing group | No | Yes, if the group is on Telegram | No | Only Telegram groups | Yes |
| Wednesday message | Approved template, then the list | Bot message, no approval | Email | Approved template | Normal message |
| Fits the owner's habit | Yes, both ways | No. The owner's groups are on WhatsApp, so every item must be moved across apps | Partly. Posters must be saved and attached | Half. Two apps to remember | Yes |
| Setup effort | High: Meta business portfolio, developer app, number, display name, template approval. About 2 to 4 hours of clicks plus waiting. Verification need unverified | Low: about 15 minutes | Low: about 30 minutes | Highest: both A and B | Low: scan a code |
| Running cost, one reader | About INR 1 a week (unverified rate) | Free (unverified) | Free at this size (unverified) | Same as A | Free |
| Running cost, 50 readers | About INR 2,600 a year (research arithmetic) | Free | Free | Same as A | Free |
| Ban risk | Low: official route. Templates can be paused if readers block or report | Low | None | Low | High and personal. Breaks terms |
| Group limits | Cannot join normal groups | Up to the group's admin | Not a chat | As A and B | None |
| Friends later | Easy: they message the number to join | Hard: many will not install Telegram | Easy, but email is read less | Easy to read, awkward to add | Not acceptable |
| Main weakness | Meta is a gatekeeper. Rules and prices change | Wrong app for this owner | Loses the one-tap forward | Two systems to run | Could cost the owner their WhatsApp |

**Doing nothing** leaves the owner scrolling group chats. It costs nothing and changes nothing.

Fair case for B: it is the simplest to build, free, and the only route that reads groups. If the owner's nature groups were on Telegram it would win.

Fair case for C: no gatekeeper at all, and it can start the same day. It is the right fallback.

Sub-choice inside A: go direct to Meta or through a provider such as Twilio. Direct has no extra fee found. Twilio adds USD 0.005 a message and its sandbox terms are unverified. A provider adds an account and a markup without removing Meta's own steps.

## Decision

We will use the official WhatsApp Cloud API, direct from Meta, with a phone number kept only for the digest (option A), and keep the web list as the record so the channel can be swapped.

Why it won:

- It is the only option that meets driver 1 in both directions without breaking driver 2.
- "Connect a WhatsApp chat" becomes "the chat with the digest's number". The owner forwards from any group in two taps. This is the one official route that works.
- Each forward opens the free 24-hour reply window, so confirmations cost nothing (unverified from 1 Oct 2026).
- Cost at the owner's scale is a few rupees a month.
- Friends can join later by sending one message to the same number, which also records their opt-in.

Rules that follow:

- The pipeline talks to a small channel adapter, not to WhatsApp directly (`architecture.md`, AD-1). Email plus web form is built as the second adapter and is the fallback.
- Option E is ruled out (PRD INV-8).
- The owner's personal number is never registered with the API.

## Consequences

**Easier**

- One habit for the owner. No new app.
- Opt-in and "stop" are handled in the same chat.
- Posters arrive as images with no extra step.

**Harder**

- The digest cannot watch groups. The owner must forward by hand. Items the owner does not see are missed until automated sources are added.
- Setup is the longest of all options and depends on Meta's review. See `setup.md`.
- The Wednesday message needs a template. Template text cannot carry a free-form list reliably, so the design sends a short approved line with a "Show my list" button, then the full list as a reply (`ux.md`, section "Wednesday message"). When the owner has written to the number in the last 24 hours, the list goes directly.
- Meta can change prices, categories or rules. A template can be paused if readers block it.
- A second SIM must be kept active.

**Costs accepted**

- A few hours of setup and an unknown wait for approval.
- About INR 1 per reader per week [ASSUMPTION: marketing rate near INR 1; unverified].
- Dependence on one company for the main channel, softened by the web list and the email fallback.

**Follow-up work**

- Check OQ-C1 to OQ-C3 on Meta's own pages before starting setup.
- Draft the template text and submit it early, since approval time is not known.

## Confirmation

- Within 14 days of starting setup: the number receives a forwarded poster and replies, and one template message is delivered. If not, switch to the fallback chosen above.
- After 8 weeks: all Wednesdays sent on time (PRD OKR-3), no template pause, WhatsApp cost under INR 20 a month for one reader.
- Review this record when a second reader joins, when Meta changes pricing, or if the owner's groups move to another app.

## Links

- Research: `research/inputs.md`, sections 1, 2 and 6.
- `prd.md` (CAP-1, CAP-6, INV-1, INV-8), `architecture.md` (AD-1), `ux.md`, `setup.md`.
- Official pages to re-check, not opened during research: Meta WhatsApp pricing, template categorisation and business policy pages listed in the research file.
