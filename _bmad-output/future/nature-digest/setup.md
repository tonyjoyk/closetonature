---
title: "Nature digest: owner setup checklist"
template: none (checklist, written by hand to the decision-first standard)
status: draft
scope: future (not part of the current demo build)
created: "2026-12-05"
updated: "2026-12-05"
inputs:
  - _bmad-output/future/nature-digest/adr-channel.md
  - _bmad-output/future/nature-digest/architecture.md
  - _bmad-output/future/nature-digest/research/inputs.md
---

# Nature digest: owner setup checklist

## For decision

This checklist shows what only you can create or configure, in order, and asks for three small choices before you start.

### Summary

- **What:** Fifteen steps: a phone number, Meta accounts, a message template, a hosting account, a model API key, and a set of test posters.
- **For whom:** You. A coding agent can do the build, but not these.
- **Why now:** Meta's review has an unknown wait, so its steps should start first.
- **Scope:** Setup for you as the only reader, Kochi region. Adding friends or Goa later needs no new accounts.
- **Biggest risk:** Several Meta facts are unverified. Step 1 is to check them before spending time.

### Decisions needed

| Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- |
| Number for the digest | A) New prepaid SIM · B) A spare SIM you already have that is not on WhatsApp | B if you have one, else A. Never your personal number | |
| Web address | A) The hosting provider's free address · B) Your own domain | A to start: free; change later without losing data | |
| Start before Meta is ready | A) Yes: collect test posters and use the web form first · B) Wait for WhatsApp | A: steps 9 to 12 do not depend on Meta | |

### What changed since last version

- First version.

### Open questions

- SQ-1: Does Meta ask a personal project for business documents? Unverified.
- SQ-2: How long template approval takes. Unverified.
- SQ-3: Whether the hosting free plan needs a card on file. Unverified.

--- Below this line: build details for the coding agent ---

Status: future plan. Times are rough. "Unverified" means the research could not open the vendor's own page on 5 Dec 2026, or the fact comes from general knowledge. Check before relying on it. No prices are given where none were researched.

## Before you start

Decide first: the channel (`adr-channel.md`), where it runs and the spend limit (`architecture.md`), and whether the list is unlisted (`brief.md`). The steps below assume the recommended options: WhatsApp Cloud API direct from Meta, Cloudflare for hosting, Claude models for reading.

## Checklist

### Part A: check the unknowns (do first)

- [ ] **1. Read Meta's own pages.**
  - What: confirm the facts the research could not open.
  - Why: they decide cost and whether setup is possible for a personal project.
  - Where: Meta's WhatsApp Business Platform pages for pricing, template categories, business verification and messaging limits. Links are in `research/inputs.md`, section 6.
  - Check: India price per marketing and utility message; whether replies inside 24 hours are free; whether business verification is required to send templates to a few numbers; text and template limits (`ux.md`, UXQ-3).
  - Time: 30 minutes. Cost: none.
  - Depends on: nothing.
  - Unverified: all of it, by definition.

### Part B: WhatsApp (start early, has waiting time)

- [ ] **2. Get a phone number for the digest.**
  - What: a number that can receive one SMS or voice call and is not registered on WhatsApp.
  - Why: the Cloud API needs its own number. A number in the normal WhatsApp app must be removed from it first.
  - Where: any mobile shop, or a spare SIM.
  - Time: under an hour. Cost: a SIM and whatever your operator needs to keep it active. Not researched.
  - Depends on: decision "Number for the digest".
  - Unverified: whether virtual or landline numbers are accepted.

- [ ] **3. Create a Meta Business portfolio.**
  - What: Meta's container for business assets. Needs a Facebook login.
  - Why: the WhatsApp Business Account sits under it.
  - Where: business.facebook.com.
  - Time: 20 minutes. Cost: none found.
  - Depends on: step 1.

- [ ] **4. Create a Meta developer account and an app with the WhatsApp product.**
  - What: the app gives you the API, a test number and the webhook settings.
  - Why: this is the official route (PRD INV-8).
  - Where: developers.facebook.com.
  - Time: 30 minutes. Cost: none found.
  - Depends on: step 3.
  - Unverified: the test number's limits. It is useful for trying things before step 5.

- [ ] **5. Add your number and choose a display name.**
  - What: register the number from step 2 and set the name readers see, for example "Close to Nature list".
  - Why: messages come from this name.
  - Where: WhatsApp Manager, inside the Business portfolio.
  - Time: 20 minutes, then Meta's review of the name. Cost: none found.
  - Depends on: steps 2 and 4.
  - Unverified: display-name rules and review time.

- [ ] **6. Business verification, only if Meta asks.**
  - What: Meta may ask for documents that prove an organisation exists.
  - Why: it may affect sending limits.
  - Where: Business portfolio security settings.
  - Time: unknown. Cost: none found.
  - Depends on: step 1's answer.
  - Unverified: whether it is needed at all at this size. If it is and you have no documents, use the fallback in `adr-channel.md`.

- [ ] **7. Add a payment method to the WhatsApp account.**
  - What: a card for per-message charges.
  - Why: template messages are billed per delivery.
  - Where: WhatsApp Manager, payment settings.
  - Time: 10 minutes. Cost: about INR 1 per template message in India; about INR 5 a month for you alone. Unverified.
  - Depends on: step 5.

- [ ] **8. Submit the Wednesday template.**
  - What: the short notice in `ux.md`, Flow B, with two buttons.
  - Why: a message you did not just prompt must use an approved template.
  - Where: WhatsApp Manager, message templates.
  - Time: 15 minutes, then approval. Cost: none to submit.
  - Depends on: step 5 and the decision on how the message arrives (`ux.md`).
  - Unverified: approval time; whether Meta classes it as marketing (likely).

### Part C: hosting and model (can run alongside Part B)

- [ ] **9. Create the hosting account.**
  - What: a Cloudflare account with Workers (the program), D1 (the database) and R2 (the poster store).
  - Why: the site has no server; the digest needs a small one.
  - Where: cloudflare.com dashboard.
  - Time: 30 minutes. Cost: free plan to start; about USD 5 a month if limits are reached. Unverified.
  - Depends on: decision "Where it runs" in `architecture.md`.
  - Unverified: free-plan limits; whether the file store needs a card on file.

- [ ] **10. Create a model API account, a key and a spend limit.**
  - What: an Anthropic Console account, one API key for the digest, and a monthly limit of USD 10.
  - Why: Claude models read posters and pages. The limit stops surprises.
  - Where: Anthropic Console.
  - Time: 15 minutes. Cost: expected under USD 3 a month.
  - Depends on: decision "Monthly spend limit" in `architecture.md`.
  - Unverified: the smallest credit purchase.

- [ ] **11. Optional: your own domain.**
  - What: an address for the list and short links.
  - Why: shorter, steadier links in messages.
  - Where: any domain registrar; then point it at the host.
  - Time: 30 minutes. Cost: yearly fee, not researched.
  - Depends on: decision "Web address".

- [ ] **12. Collect the test set.**
  - What: 50 real items with the right answers: 30 posters, at least 10 with Malayalam text, and 20 links. For each, write the true date, time, place, cost and booking deadline.
  - Why: nobody has tested poster reading on Kerala posters. This is the only way to know it works (`architecture.md`, 6.4).
  - Where: save from your groups into one folder; answers in a simple table.
  - Time: about 2 hours, spread over a few weeks. Cost: none.
  - Depends on: nothing. Start today.

### Part D: connect and go live (after the build)

- [ ] **13. Hand over secrets and connect the webhook.**
  - What: put these into the host's secret store, never into the repository or a chat: WhatsApp access token (a long-lived system user token), app secret, webhook verify token, model API key. Then enter the service's webhook address in the Meta app and subscribe to messages.
  - Why: the service cannot receive or send without them.
  - Where: Cloudflare dashboard or its command-line tool; Meta app, WhatsApp configuration.
  - Time: 30 minutes. Cost: none.
  - Depends on: steps 4, 5, 9, 10 and the built service.

- [ ] **14. Opt in and set preferences.**
  - What: save the digest number as a contact named "Nature list". Send it "join" from your own WhatsApp. Then send "edit" and set home area, largest distance, favoured categories and send time.
  - Why: your first message is your written opt-in and makes you the owner. Preferences drive ranking.
  - Where: WhatsApp, then the edit page.
  - Time: 10 minutes. Cost: none.
  - Depends on: step 13; PRD OQ-1.

- [ ] **15. Turn on the health alert.**
  - What: point a free uptime checker at the service's health address, with your email.
  - Why: you hear about a failed Wednesday send without watching anything.
  - Where: any uptime checking service.
  - Time: 10 minutes. Cost: free tiers are common. Not researched.
  - Depends on: step 13.

## What you do not need

- A Google Sheet. The digest keeps its own database. The existing flags sheet for the site stays as it is.
- A Telegram account, unless the fallback is chosen.
- A company, unless Meta's verification demands one (step 6).
- Any change to the current site or its hosting.

## Order at a glance

| When | Steps |
| --- | --- |
| Day 1 | 1, 2, 3, 4, 12 (start) |
| Day 1 to 2 | 5, 7, 8, 9, 10 |
| Waiting on Meta | 12 continues; build phases 0 and 1 can run |
| After the build | 13, 14, 15 |
| If step 5, 6 or 8 is blocked for 14 days | Fallback in `adr-channel.md` |

## Unverified items in one place

| Item | Where to check |
| --- | --- |
| India per-message price and the 1 Oct 2026 change | Meta WhatsApp pricing page |
| Free replies inside 24 hours | Same |
| Business verification need and sending limits for a new number | Meta business verification and messaging limits pages |
| Template category for a weekly list, approval time, button and variable rules | Meta template pages |
| Display-name rules | Meta display name guidelines |
| Text, caption and template length limits | Meta Cloud API message reference |
| Whether the webhook marks forwarded messages; webhook retry rules | Meta webhook reference |
| Hosting free-plan limits and paid price | Cloudflare pricing pages |
| Claude model prices (cached 3 Nov 2026) and per-poster cost | Anthropic pricing page; measure in build phase 0 |
| Telegram bot cost, if the fallback is used | Telegram's bot pages |
