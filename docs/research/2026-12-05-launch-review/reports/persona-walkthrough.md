# T18: Persona usability walkthrough

Date: 5 Dec 2026. Site tested: the live demo at `https://tonyjoyk.github.io/closetonature/`.
Method: a fresh reviewer who had not seen the code drove the site in headless Chromium at 1280 x 720, one cold start for each task, and looked at a screenshot after every step.

## For decision

**Summary**

1. All eight tasks could be finished. Four were finished with trouble. None failed. I found no blockers.
2. The site is pleasant and clear at first sight. A visitor knows in ten seconds that it shows animals of Kerala and that a pin is a park.
3. The honesty is the best part. "Draft", "Probably here, not confirmed yet" and the "How we score" page say plainly what is a guess. The tone stays calm.
4. The weak spot is trust in the advice. "Best chance" sometimes names a park the site has no source for. A park view does not say how sure the site is for that park.
5. It helps choose a park and an animal. It does not yet help plan dates, travel or a day. Flagging a mistake needs a GitHub account, which a parent will not have.

**Decisions**

| # | Decision | Options | Recommendation | Owner's call |
| --- | --- | --- | --- | --- |
| 1 | What "Best chance" shows when no park is confirmed for the animal | (a) Keep as now: name a park, even one with "no source". (b) Name only the park with the strongest source, never one with no source. (c) Hide the line until a park is confirmed. | (b). Today the Indian bullfrog and the lion-tailed macaque both send the visitor to a park marked "We have no source for this park yet". That one line undoes much of the trust the labels build. | |
| 2 | How a visitor flags a mistake | (a) GitHub only, as now. (b) GitHub, plus a route that needs no account, such as an email link. | (a) for the demo, but say "needs a GitHub account" before the form opens and remove the email box. (b) before the site is shown to parents. | |
| 3 | Whether to say a snake is venomous | (a) Say nothing, as now. (b) Add the one word "Venomous" to the line under the name. | (b). You removed safety tips, and this keeps to that. It is a fact about the animal, not advice. A parent reads "lying still among dead leaves" with no hint of danger. | |
| 4 | How much "not confirmed" wording sits on the tiles | (a) Keep "5 parks, none confirmed yet" on every tile. (b) On the all-Kerala list show only "5 parks". Show the status when a park is chosen, and say it for that park. | (b). The list reads calmer, and the status appears where it matters. | |
| 5 | A rule that looks odd to an expert: 106 GBIF records give "not confirmed", but 5 people on iNaturalist give "recorded" | (a) Keep the rule and explain it in a few words on the row. (b) Change the rule. | (a). Add "one source only" to the row. Changing the rule is research work, not a launch fix. | |

**Open questions**

- The Great hornbill has no "Best chance" line. Other animals have one. Is that on purpose?
- The design journey shows a "You looked at" row. I did not see one after opening and closing an animal. Is it in this build?
- The first address stays at `/closetonature/`. It does not change to `/closetonature/in/kerala/`. "Back to the map" does go to `/in/kerala/`. Both show the same screen. Is one address meant?
- The Nilgiri tahr season says "April and May, when young calves are out". An expert visitor may doubt this. I did not check it. It is the kind of line Rahul would flag.

--- Below this line: build details for the coding agent ---

## How the test was run

- Headless Chromium through Playwright. Viewport 1280 x 720, scale 1. Phone check at 390 x 844.
- Each task began with a new browser context and empty storage.
- Location was denied, except for one run with a position in Kochi.
- Only the live site was contacted. Every request to another host was stopped inside the browser. The only such request in the whole session was the GitHub page that the flag form tries to open. So the site loads its map and photos from its own address.
- Links that leave the site (Wikipedia, photo credits, GBIF, iNaturalist, the park page) were not followed.
- Clicks are counted. Times are my estimate for a person who reads headings. Treat them as rough.
- Mood is from 1 (annoyed) to 5 (pleased).
- Screenshots are in `persona/`. They are scaled to 1100 px wide.

## Task by task

### Task 1. What is this site, and what does a pin mean? (Anjali)

- Steps: open the site. Read. No clicks.
- Time: about 8 seconds. The map shows "Loading the map" for about one second first.
- What she reads: "close to nature · Kerala", then "114 animals in Kerala", then the open map key: "Each pin is a park or sanctuary. The photo shows the easiest animal to see there." See `01-first-screen.png`.
- Hesitations:
  - No line says what the site is for. She works it out from the heading and the tiles.
  - The second line she reads is "This is a demo. Every animal here is a draft. Nobody has checked the facts yet." It is honest. It is also a cool welcome.
  - The photos inside the pins are too small to make out.
  - A black monkey walks on the map. The key does not mention it.
- Location, denied: the key says "Location is off." Nothing else changes. Good.
- Location, granted in Kochi: a dot marked "You" appears, the key gains "The dot with a white ring is you", and the list order becomes "Nearest to you". See `02-location-granted.png`. The tiles do not say which park is near or how far it is.
- After "Got it" a second card asks "See which parks are near you?". See `03-second-location-card.png`. The key already had a "Use my location" button. She is asked twice.
- Mood 4. Verdict: **done**.

### Task 2. Where and when to see a Great hornbill, and what to bring (Rahul)

**With the mouse**

- Steps: click search, type "great hornbill", click the result, scroll the panel. Later: "Got it" to close the key.
- Clicks: 3, plus typing and scrolling. Time: about 90 seconds with reading.
- What he finds (`05-hornbill-where-and-how.png`):
  - Where: Periyar and Vazhachal are listed in named surveys. Parambikulam and Thattekad say "Probably here, not confirmed yet".
  - When: "Early morning". Season "November to April".
  - Bring: "Binoculars."
- Hesitations:
  - The map key stays open when the panel opens. The map is now only 440 px wide and the key covers most of it, with the park rings under it. See `04-hornbill-panel-key-covers-map.png`.
  - There is no "Best chance" line. Other animals have one. He must choose among four parks himself.
  - The first "way to look" is "Guided bird walk in Thattekad". Thattekad is one of the two parks marked not confirmed. See `06-hornbill-ways-to-look.png`.
  - That card looks like a button. Clicking it does nothing. It has no park name and no link. The Nilgiri tahr's card has both, with "Check the park is open". See `25-tahr-check-park-open.png`.
  - The same 2006 hornbill survey confirms Periyar but only "probably" for Parambikulam. No reason is given.
  - "Early morning" has no hours.
- Good: the riskier road drive is listed last with a short risk note. The trend says plainly that there are no counts for Kerala, so no chart.
- Mood 3. Verdict: **done with trouble**.

**With the keyboard only**

- Steps: Tab three times to reach search (skip link, logo, search). Type the name. Down arrow, Enter. The panel opens and focus lands on the name. Tab six times to the "How to spot" tab, Enter. The panel scrolls and focus lands on the "How to spot it" heading. See `07-keyboard-how-to-spot.png`. Escape closes the panel and returns focus to search.
- Key presses: about 12, plus typing. Time: about 60 seconds.
- The focus ring is easy to see at every stop. The first Tab shows "Skip to the animal list".
- Hesitations:
  - The map key stays open over the map the whole time.
  - After Escape the search dropdown opens again and covers the list heading.
- Mood 4. Verdict: **done**.

### Task 3. Which animals are at one park? Pick two. (Anjali)

- Steps: "Got it", "Not now", click the pin nearest Kochi, then click the Thattekad pin, then open a tile.
- Clicks: 5. Time: about 60 seconds.
- What she finds: hovering a pin shows the park's name. Clicking it zooms the map and the list becomes "4 animals at Mangalavanam Bird Sanctuary". All four are birds. She tries the pin marked 63 and gets "63 animals at Thattekad Bird Sanctuary". See `08-park-list-thattekad.png`. She picks the Bonnet macaque ("Easy to spot") and the Malabar giant squirrel.
- Hesitations:
  - Two cards to close before the map is clear.
  - Nothing describes the park: how far, when it is open, whether it suits children.
  - The tile says "6 parks, 5 confirmed". It does not say whether this park is one of the five.
  - She opens the Bonnet macaque from the Thattekad list. The panel says "Best chance: Athirappilly". Thattekad is fourth in the list of parks and is not marked. See `09-macaque-best-chance-other-park.png`.
- Good: hovering a tile rings that animal's parks and fades the others. The park chip with a cross makes it clear how to go back.
- Mood 4. Verdict: **done**.

### Task 4. Find "a big black squirrel with a red-brown back" (Anjali)

- Steps: type "black squirrel". Nothing found. Type "squirrel". Three results. Press Escape to move the dropdown off the photos. Click the first tile. Read "Look for".
- Clicks: 2, two searches, one Escape. Time: about 60 seconds.
- What she finds: "We couldn't find "black squirrel". Try a shorter word, or browse by group." See `10-search-no-result.png`. The message is kind and gives a way on. With "squirrel" she gets Malabar giant, Grizzled giant and Jungle palm squirrel. The panel for the first says "A large squirrel in maroon, cream and black, with a long bushy tail, high in the trees." That settles it.
- Hesitations:
  - The search looks at names only. Her own words fail even though "squirrel" is in them.
  - A typing slip ("squirel") also finds nothing.
  - The dropdown covers the tile photos, which are what she needs to choose. See `11-search-dropdown-covers-tiles.png`.
  - The tile photo for the right animal shows a tree trunk and a bit of tail. See `12-squirrel-tiles-photo-crop.png`. The full photo in the panel is fine.
- Mood 3. Verdict: **done with trouble**.

### Task 5. Trust the spotting score? How is it made? (Rahul)

- Steps: open an animal, click the (i) on "Chance of spotting". Then "Draft ▾". Then "How we score" in the header.
- Clicks: 1 for the first answer, 3 in all. Time: about 2 minutes with reading.
- What he finds:
  - The (i) says: "In this demo, an editor gave each animal a score from 1 to 10. It is a guess at how often visitors see the animal. Nobody has checked it yet." See `13-score-popover-clipped.png`.
  - "Draft ▾" lists which facts on the page are drafts and which come from a named source. See `14-draft-menu.png`.
  - "How we score" explains all three numbers, the labels for parks, and what the site plans to use later. See `15-how-we-score.png`.
- His judgement: he will not treat the score as data. He does trust the site, because it says so itself.
- Hesitations:
  - The (i) box opens past the bottom of the window. Its last line and the "How we score" link are hidden until he scrolls.
  - "(how?)" sits under the score. He expects it to explain the score. It jumps to "How to spot it".
  - The small "Draft" tag on the card has a dashed edge like the "Draft ▾" menu, but does nothing.
  - The rows say "records near the park". The "How we score" page says "only records placed inside the park".
  - 106 GBIF records give "not confirmed" for the Malabar giant squirrel. Five people on iNaturalist give "Recorded" for the Bonnet macaque at Wayanad. The page does explain the rule (one source is not enough). The rows do not, so it looks arbitrary.
- Mood 4. Verdict: **done**.

### Task 6. Notice a wrong fact and flag it (Rahul)

- Steps: open the ⋯ menu, choose "Flag for review", pick a reason, write a note, press "Continue on GitHub". I stopped there. The request to GitHub was stopped inside the browser, so nothing was sent.
- Clicks: 4, plus typing. Time: about 60 seconds.
- What he finds: a clear form. See `16-flag-form.png`. An empty note gives "Please add a note so we know what to check." The button opens a new tab on GitHub with a new issue already filled in: the animal, the section, the reason, his note, the page address and a data version. The site then shows "GitHub is open in a new tab. Your flag isn't sent until you submit it there." See `17-flag-toast.png`.
- The same form opens from "Spotted a mistake? Flag it for review." at the foot of the panel.
- Hesitations:
  - "This opens GitHub. You need a GitHub account." comes at the bottom of the form, after he has written his note.
  - The form asks for "Your email (optional, only if you would like a reply)". The next line says "We leave your email out." I typed a placeholder address. It was not in what would be sent. So the box does nothing.
  - His note will be public. The form says so. Good.
- For Anjali this task would **fail**. She has no GitHub account.
- "View sources" in the same menu opens the general "Sources and licences" page, not this animal's sources. That page says: "Facts so far: 730 draft, 516 from a named source, 0 checked by a person."
- Mood 3. Verdict: **done with trouble** (stopped before the final send, as instructed).

### Task 7. Snakes and frogs at Thattekad, and how sure the site is (Rahul)

- Steps: type "thattekad", Down, Enter. Close the key and the location card. Click "Reptiles", then "Snakes". Open one snake. Go back. Click "Amphibians". Open a frog, then step down the list.
- Clicks: about 8 to see both lists. About 13 more to read the Thattekad line for each animal. Time: 5 to 6 minutes.
- What he finds:
  - "12 reptiles at Thattekad Bird Sanctuary", with smaller chips: Snakes 6, Lizards 5, Turtles and tortoises 1. See `18-thattekad-snakes.png`.
  - Six snakes: Anamala pit viper, Chequered keelback, Hump-nosed viper, Oriental rat snake, Travancore wolf snake, Wall's vine snake.
  - Seven amphibians: Indian bullfrog, Malabar gliding frog, Kerala warty frog, Skittering frog, Urban golden-backed frog, Wayanad bush frog, Western tree frog.
  - Every one of the 13 tiles says "none confirmed yet" or "not confirmed yet".
  - In the panel, the Thattekad row gives the evidence. Hump-nosed viper: "Probably here, not confirmed yet. Based on GBIF, 11 records near the park since 2015." See `19-viper-short-entry.png`. Indian bullfrog: 4 records.
- His judgement: the site is not sure about any of them, and says so. The record counts let him rank them himself. That is honest and useful.
- Hesitations:
  - The tile gives the count across Kerala, not the status at Thattekad. He must open all 13 to compare.
  - Most snakes and frogs are "short entries": one risk card, the parks and one line on what to look for. No season, no time of day, no way to look.
  - Nothing says a viper is venomous.
  - The Indian bullfrog's "Best chance" is Kumarakom, with "We have no source for this park yet." See `20-bullfrog-best-chance-no-source.png`.
  - He cannot ask "what can I see in January?".
  - The search heading says "We couldn't find "thattekad"" in large type, while the park is offered just below.
  - The "Snakes" choice is not kept in the page address. A shared link shows all reptiles.
- Good: the pin numbers change with the filter. With "Reptiles" chosen the Thattekad pin says 12. Stepping down the narrow list is quick.
- Mood 3. Verdict: **done with trouble**.

### Task 8. The animals that walk on the map (Anjali)

- First screen, 30 seconds: one lion-tailed macaque paces slowly back and forth in the south. It turns round at each end. Nothing else moves. See `21-animals-30s-first-screen.png` (one frame every 5 seconds).
- Zoomed in to one park, 30 seconds: six animals. Three peafowl, a giant squirrel, a Great hornbill and a gaur. Each paces in its own small patch. In seven frames none covered a pin, a label or a button. See `22-animals-30s-one-park.png`.
- Hovering one shows a label: "Lion-tailed macaque at Periyar Tiger Reserve". See `23-animal-hover-label.png`. Clicking it opens that animal.
- With an animal open, the walkers change to that animal. Three hornbills walked on the hornbill's map.
- Pause: the "Pause animals" button is always in view at the bottom right of the map. One click freezes them where they stand and the button becomes "Play animals". The choice is kept after a reload. After the reload the animals are hidden, not frozen.
- Her verdict: **delightful**. They are slow, few and well drawn. They are not in the way.
- What is confusing:
  - The map key does not mention them.
  - A walker stands between parks, not at one. The label says "at Periyar" while the animal is somewhere else on the map.
  - On the first screen there is only one, far from the pins. It looks lost.
  - The hornbill walks. A child will not mind.
- Mood 4. Verdict: **done**. They can be paused.

### Phone check: one animal link at 390 px

- Opened the Great hornbill link. See `24-phone-390.png`.
- What a phone visitor gets: the header, search, then a card: "Best on a bigger screen. The map needs a bigger screen. You can read about this animal below. Open this link on a laptop to see where to find it." with a "Copy link" button. Below it, the whole entry: photo, scores, parks, how to spot, relatives, sources. No map. No sideways scrolling.
- The home page gives the same card, then all 114 tiles.
- Problems:
  - "Show on map" links are still there. Tapping one changes the address and nothing else.
  - The three score cards sit in one row. "Vulnerable" runs to the edge of its card and the (i) sits on the label.
  - The tab row wraps to three lines and stays pinned to the top. It takes about 120 px of an 844 px screen.
  - Home tiles are three across. The text wraps to one or two words a line.
- Verdict: a phone visitor can read about the animal and is told kindly to come back on a laptop. That is enough for a demo.

## Problems, ranked

### Blockers

None found. Every task could be finished, and nothing on the site misleads without a label next to it.

### Should fix

| # | Screenshot | The visitor expected | What happened | Suggested fix |
| --- | --- | --- | --- | --- |
| 1 | `20-bullfrog-best-chance-no-source.png` | "Best chance" to name the park the site is surest about. | It named a park marked "We have no source for this park yet" (Indian bullfrog at Kumarakom; lion-tailed macaque at Silent Valley). The hornbill's first "way to look" is at a park marked not confirmed. | Never pick a park with no source. Prefer a confirmed park, then the one with the most records. If none qualifies, say "No best park yet". See decision 1. |
| 2 | `04-hornbill-panel-key-covers-map.png`, `03-second-location-card.png` | To see the animal's parks on the map when the panel opens. | The map key stays open and covers most of the narrowed map. After "Got it" a second card asks for location again. | Close the key when a panel opens or after the first click on the map or list. Keep one location ask, inside the key, and drop the second card. |
| 3 | `08-park-list-thattekad.png`, `09-macaque-best-chance-other-park.png` | After choosing a park, to see how sure the site is for that park. | Tiles show the count for all Kerala. The panel leads with a different park. | With a park chosen, make the tile's last line about that park ("Here: recorded", "Here: probably", "Here: no source yet"). In the panel, put that park's row first and mark it. |
| 4 | `16-flag-form.png` | To flag a mistake in a minute, as anyone. | The form needs a GitHub account and says so last. The email box asks for an address and then leaves it out. | Remove the email box. Put "Needs a GitHub account" at the top of the form or on the menu item. See decision 2. |
| 5 | `10-search-no-result.png`, `11-search-dropdown-covers-tiles.png` | To find an animal by her own words. | "black squirrel" and "squirel" find nothing. With "squirrel", the dropdown covers the photos of the three matches. | Match any word of the query. Allow one wrong letter. Also search the "Look for" text. While the list is in view, leave animals out of the dropdown and show parks only. |
| 6 | `05-hornbill-where-and-how.png`, `06-hornbill-ways-to-look.png`, `25-tahr-check-park-open.png` | The same help on every full entry. | The hornbill has no "Best chance" line. Its "Guided bird walk in Thattekad" card has no park name and no link, and looks like a button. The tahr's card has both. | Use one card pattern: the way, the park, "Check the park is open". If there is no link, style the card as plain text. |
| 7 | `23-animal-hover-label.png`, `01-first-screen.png` | The map key to explain everything that moves on the map. | The walking animals are not in the key. They stand away from the park in their label. | Add one key line: "Animals that walk on the map live in a park close by. Choose one to read about it." Keep each walker beside its park. |
| 8 | `13-score-popover-clipped.png` | "(how?)" under the score to say how the score is made, and the (i) box to fit the window. | "(how?)" jumps to "How to spot it". The (i) box runs off the bottom of a 720 px window. | Rename the link "(how to spot it)". Open the box upward when there is no room below. |
| 9 | `19-viper-short-entry.png` | A plain word if a snake is dangerous. | Vipers carry no such word. | Add "Venomous" to the line under the name. See decision 3. |
| 10 | `12-squirrel-tiles-photo-crop.png` | To recognise the animal from its tile. | The Malabar giant squirrel tile shows a tree trunk. Wall's vine snake shows a green blur. | Set a focus point for each tile photo, or choose a wider photo. |
| 11 | `05-hornbill-where-and-how.png` | Evidence that reads as fair. | Many GBIF records say "not confirmed" while a few iNaturalist observers say "Recorded". Rows say "near the park"; the method page says "inside the park". | Add "one source only" to rows that are held back for that reason. Use one wording for where records are counted. See decision 5. |
| 12 | `24-phone-390.png` | Links and cards that work on a phone. | "Show on map" does nothing. Score cards are cramped. The tab row is three lines high and pinned. | Hide "Show on map" on a phone. Stack the three cards. Let the tab row scroll sideways on one line. |

### Later

- A park has no words of its own: distance, opening, a line on what it is like. "Nearest to you" does not say which park or how far.
- Most snakes and frogs are short entries with no season or time of day.
- No way to filter by month.
- "Back to the map" on "How we score" and "Sources" goes to the first screen, not back to the animal.
- "View sources" on an animal opens the general sources page.
- The "Snakes" choice is not kept in the page address.
- When the panel scrolls, a line of text shows half-hidden under the pinned tab row and looks struck through.
- Searching a park name shows "We couldn't find ..." above the park that was found.
- "Show on map" also narrows the list to that park, which is a surprise.
- The small "Draft" tag on a score card looks like the clickable "Draft ▾" but is not.
- After a reload with animals paused, they are hidden. Before the reload they were frozen. Pick one.
- On a cold link to an animal, the narrow list does not scroll to that animal.
- No one-line statement on the first screen of what the site is for.
- The "You looked at" row from the design did not appear.

## Plain answers

**Is it fun?** Yes, quietly. The walking animals, the photo pins and the big photos invite clicking. A child would enjoy clicking a walking squirrel and seeing it open. It is charming, not a game.

**Is it useful for planning a real trip?** Partly. It is good for "which park, which animals, and how sure are you". It names seasons and times for the animals with full entries. It does not help with dates across several animals, travel, opening times or what a park is like. For Rahul's five days in January it gives an honest shortlist of parks and a list of snakes and frogs to look for. He would still plan the trip elsewhere. The "Best chance" line would cost his trust the first time it named a park with no source.

**Are drafts and unconfirmed parks labelled honestly, without making the page anxious?** Yes to honest. This is the strongest part of the site. Every guess is marked, the words are plain, and the "Draft ▾" menu and "How we score" page explain it without fuss. The panel stays calm. The list is a little heavy: most tiles end in "none confirmed yet", under a heading that already says nobody has checked the facts. Decision 4 would ease that. The one place where honesty and advice collide is "Best chance" pointing at a park with no source.
