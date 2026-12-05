# Nature digest: research inputs (facts only)

Checked: 5 Dec 2026. Researcher: Claude (sub-agent). No design advice here.

## How this was gathered (read first)

- Direct page fetches were blocked by the sandbox. These hosts did not resolve: business.whatsapp.com, developers.facebook.com, www.whatsapp.com, www.twilio.com, en.wikipedia.org, core.telegram.org.
- All facts below come from web-search result summaries, which quote the pages. Where the cited page is Meta's or Telegram's own, the link is the official URL the search returned, but I did not open it myself.
- Anything stated by only one vendor blog, or not seen on an official page, is marked **unverified**.
- Rates and policies below were changing during 2025 and 2026. Re-check the official rate card before budgeting.

---

## 1. WhatsApp integration options

### 1.1 Policy facts that apply to every official route

| Topic | Fact | Source | Status |
|---|---|---|---|
| Pricing model | Per delivered message (marketing, utility, authentication), since 1 Jul 2025. Replaced conversation pricing. Rates vary by recipient country and category. | [Meta pricing](https://developers.facebook.com/docs/whatsapp/pricing) | Verified via search summary |
| 24-hour window | Opens when the user messages the business. Inside it, free-form (non-template) messages are allowed. Each user reply resets it. After it closes, only approved templates can be sent. | [Meta templates overview](https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/overview), [Infobip](https://www.infobip.com/docs/whatsapp/message-types-and-templates) | Verified |
| Weekly proactive message | Needs an approved template, because it is business-initiated outside any open window. | Same as above | Verified |
| Template category | Utility, marketing or authentication. Mixed utility plus promotional content is treated as marketing. A weekly "events near you" digest is not a transaction update, so marketing is the likely category. A vendor notes a template submitted as utility can be re-classed as marketing. Meta decides, not the sender. | [Meta template categorization](https://developers.facebook.com/documentation/business-messaging/whatsapp/templates/template-categorization), [Wati](https://support.wati.io/en/articles/11463465-whatsapp-template-categories-explained-utility-authentication-and-marketing) | Category rule verified; "likely marketing" is my reading |
| Opt-in | Permission required before messaging, and it must name the business. | [Infobip compliance](https://www.infobip.com/docs/whatsapp/compliance/template-compliance), Meta business policy (page not opened: [whatsapp.com/legal/business-policy](https://www.whatsapp.com/legal/business-policy)) | Verified via vendor summary |
| Media in webhooks | Incoming image/document webhooks carry a media ID. Call the Media API to get a URL, valid about 5 minutes, then download with the access token. Webhook-received media stays downloadable about 7 days. | [Media download API](https://developers.facebook.com/documentation/business-messaging/whatsapp/reference/media/media-download-api) | Verified |
| Links | A forwarded link arrives as a text message body. No special handling. | Same family of docs | Inferred |

### 1.2 Pricing for India (marketing vs utility)

Sources disagree. Meta's own India figures did not appear in search.

| Source | Marketing | Utility | Authentication | Note |
|---|---|---|---|---|
| [AiSensy](https://m.aisensy.com/blog/whatsapp-api-new-pricing/) (updated for Jan 2026) | INR 1.09 | INR 0.145 | INR 0.145 | Vendor blog |
| [MyOperator](https://myoperator.com/blog/whatsapp-business-api-pricing-india-2026), others (2025) | INR 0.8631 | INR 0.115 | INR 0.115 | Older rate card. MyOperator adds its own markup |
| Service (customer-initiated replies) | Free in window since Nov 2024 per Meta | | | A single vendor says free-form replies in the window and some utility replies become billable from 1 Oct 2026, with 1,000 free service messages per number per month. **Unverified.** |

- Press coverage of an India rate change on 1 Oct 2026 exists ([Free Press Journal](https://www.freepressjournal.in/tech/how-much-does-india-have-to-pay-for-whatsapp-messages-from-october-1)). I did not read the figures. **Unverified.**
- Order of magnitude, if marketing at about INR 1: 50 recipients x 52 weeks = about INR 2,600 a year. Arithmetic only, not a published figure.

### 1.3 Options compared

| | A. Meta Cloud API direct | B. Twilio | C. Other provider (BSP) | D. Unofficial libraries |
|---|---|---|---|---|
| Examples | Meta developer app | Twilio WhatsApp API | 360dialog, Infobip, Telnyx, 8x8, Wati, AiSensy, MyOperator | Baileys, whatsapp-web.js, whatsmeow |
| Setup | Meta Business portfolio, developer app, WhatsApp Business Account, phone number, display name, templates, webhook | Twilio account, WhatsApp sender via Meta Embedded Signup, webhook | BSP account, same Meta assets via the BSP | Scan a QR code to link a normal account as a "linked device" |
| Cost | Meta per-message fee only; no platform fee found | Twilio fee USD 0.005 per message, inbound or outbound, plus Meta fee ([Twilio](https://www.twilio.com/en-us/messaging/pricing/whatsapp)) | Meta fee plus BSP markup or subscription; amounts vary by vendor | Free |
| Reads a group chat | Not a normal group member. Cloud API has its own Groups API (see 1.4). Groups from the WhatsApp Business app are not synced to Cloud API. | Same Meta limits | Same Meta limits ([360dialog groups](https://docs.360dialog.com/docs/messaging/groups)) | Yes, the linked account sees every chat it is in |
| 1:1 to a business number | Yes, via webhook | Yes | Yes | Yes |
| Receives forwarded images and links | Yes (see 1.1) | Yes, Twilio passes media URLs in the webhook (per Twilio docs, not opened) | Yes | Yes, library downloads media |
| ToS standing | Official | Official (Meta partner) | Official | Not allowed (see 1.5) |

Twilio sandbox: setup and limits not covered by my searches. **Unverified.**

### 1.4 Groups

- Meta has a Groups API for the Cloud API. Facts from [Meta Groups API docs](https://developers.facebook.com/documentation/business-messaging/whatsapp/groups/): open to businesses with an Official Business Account (OBA); max 8 participants per group; up to 10,000 groups per number; one Cloud API business per group; text, media and templates supported; not available on WhatsApp Business app numbers or Multi-Solution Conversations numbers; priced per message.
- Group messages arrive in a webhook with a `group_id`, but only for groups created through the Groups API ([Meta group webhooks](https://developers.facebook.com/documentation/business-messaging/whatsapp/webhooks/reference/messages/group/)).
- Consequence in plain terms: an existing family or friends group chat cannot be read by an official API. An 8-person API-created group is a different thing. OBA status is not something a hobby project can assume. **How to obtain OBA: unverified.**
- Official route that does work: the owner forwards each item in a 1:1 chat to the business number. The owner's "forward to the chat" habit fits this, if "the chat" is the business number.

### 1.5 Unofficial libraries: ban risk and terms

- WhatsApp's terms prohibit unofficial or modified clients and non-personal, bulk or automated messaging on the consumer app ([summary on checkleaked.cc](https://whatsapp.checkleaked.cc/blog/avoid-whatsapp-ban), a commercial blog; WhatsApp terms page not opened). Using Baileys or whatsapp-web.js therefore breaches the terms.
- Both projects say they are unofficial. whatsapp-web.js states it is not guaranteed you will not be blocked ([whatsapp-web.js on GitHub](https://github.com/pedroslopez/whatsapp-web.js)). Baileys says it is not affiliated with WhatsApp ([Baileys on GitHub](https://github.com/WhiskeySockets/Baileys)).
- The linked number can be banned permanently without warning. Sources disagree on likelihood. Risk is described as lower for inbound-only use and higher for outbound, new numbers, high volume and identical bulk text ([dev.to thread](https://dev.to/mrdiin/comment/37b1h)). No source gives WhatsApp's enforcement data.
- The ban hits the number used. A ban of the owner's personal number would cost the owner their personal WhatsApp.
- Sources are mostly vendors who sell the official API. Weigh accordingly.

### 1.6 Business account, number, verification, personal number

| Question | Fact | Source | Status |
|---|---|---|---|
| Meta Business account | Needed for the Cloud API (WhatsApp Business Account sits under a Meta Business portfolio). | [Meta docs](https://developers.facebook.com/documentation/business-messaging/whatsapp/business-phone-numbers/media) | Partly verified |
| Phone number | Needs a number that can receive an SMS or voice call for registration. A number active in the normal WhatsApp app must be deleted or moved first, unless coexistence is used. | Vendor docs ([360dialog](https://docs.360dialog.com/docs/resources/phone-numbers/coexistence)) | Verified via vendor |
| Business verification | Not found as a requirement for basic sending at low volume. Verification affects messaging limits and OBA. Exact thresholds not confirmed. | [Clickatell guide](https://guides.clickatell.com/clickatell-portal-user-guide/setup-your-channels-and-products/whatsapp/get-business-verified) | **Unverified** |
| Personal number | Not directly. A personal number must leave the consumer app to join Cloud API. Coexistence lets a number already on the WhatsApp Business app (not the personal app) also use Cloud API. | [Infobip coexistence](https://www.infobip.com/docs/whatsapp/manage-integration/coexistence), [Telnyx](https://developers.telnyx.com/docs/messaging/whatsapp/coexistence) | Verified via BSP docs |
| Coexistence limits | Up to 20 Cloud API messages per second per number; Business app and API do not share billing or window state; Groups API not available on Business app numbers; companion devices unlinked after connect (Infobip). Meta primary source not seen. | Same | Verified via BSP docs, Meta not seen |

---

## 2. Alternatives to WhatsApp

| Channel | Group support | Cost | Media in | Limits and notes | Source |
|---|---|---|---|---|---|
| Telegram bot | Bot can be added to a group. With privacy mode off, or as admin, it receives all group messages except those from other bots. | Bot API cost not stated in what I saw; widely described as free. **Unverified.** | Bot downloads files up to 20 MB via getFile; sends up to 50 MB. A self-hosted local Bot API server raises download limit. | Recipients must have Telegram and start the bot before it can message them (general Telegram rule, not re-checked). | [Telegram Bots FAQ](https://core.telegram.org/bots/faq), [limits](https://limits.tginfo.me) |
| Email | Not a chat. Owner can forward to a dedicated inbox. | Free tier on many senders; amounts vary. Not researched in detail. **Unverified.** | Attachments arrive as files | No 24-hour or template rules. | Not researched |
| RSS or web page | Not a chat | Static hosting is free on common hosts; not priced here | None | Pull, not push. The Close to Nature site could host a page. | Not researched |

Telegram is the only alternative here that can read a normal group.

---

## 3. Where nature activities are announced

Every row was seen in search results. "Auto-read" is my judgment from how the source is published, not tested. Posting frequency is mostly **unverified** because I could not open social pages.

| # | Name | URL | Kinds of activity | Frequency | Format | Auto-read |
|---|---|---|---|---|---|---|
| 1 | eBird Kerala region page | [ebird.org/region/IN-KL](https://ebird.org/region/IN-KL) | Birding news, regional posts | Irregular | Web | Scrapable. eBird has an official API for data, not for event posts (unverified) |
| 2 | eBird India "What's On" posts (monthly, Bird Count India) | [example](https://ebird.org/region/IN/post/whats-on-in-oct23) | Monthly lists of birding events and counts across India | Monthly historically; current status unverified | Web post | Scrapable |
| 3 | Bird Count India | [birdcount.in](https://birdcount.in/) | Counts, atlases, campaigns. Contact via WhatsApp or email skimmer@birdcount.in per [eBird India about](https://ebird.org/india/about) | Irregular | Web (WordPress) | Likely RSS (WordPress default, untested) |
| 4 | Kerala Bird Monitoring Network | Named in [Onmanorama](https://www.onmanorama.com/lifestyle/news/mapping-first-bird-atlas-project-kerala-kmfri.html) and a 2024 IBIS paper. No site seen. | Onam Bird Count (statewide, Onam week), Kerala Beach Combing counts | Seasonal | Unverified | No |
| 5 | Onam Bird Count (older announcement) | [PDF 2014](https://birdcount.in/wp-content/uploads/2014/01/ONAM-BIRDCOUNT-2014.pdf) | Four-day statewide count | Annual | PDF | No |
| 6 | Cochin Natural History Society (Kochi) | [blog](https://cochinnaturalhistorysociety.blogspot.com/) | Bird walks (for example Thattekkad), Kerala Bird Race (15th edition 19 Nov 2023) | Blog posts sparse; latest seen Oct 2023. Current frequency unverified. | Blogspot | Yes, Blogger RSS/Atom feed is standard (untested) |
| 7 | Kerala Bird Race 2023 post | [CNHS post](https://cochinnaturalhistorysociety.blogspot.com/2023/10/kerala-bird-race-2023.html) | Annual bird race, with Kerala Birder and Kerala Agricultural University | Annual | Blog | Yes (as 6) |
| 8 | Malabar Natural History Society (Kozhikode) | [malabarnhs.in](https://malabarnhs.in/) | Nature education, workshops (for example plant identification) | Unverified | Web | Likely scrapable |
| 9 | Kole Birders (Thrissur) | Named in [Mongabay](https://india.mongabay.com/2018/08/07/kole-birders-learning-habitat-conservation-from-the-birds/) | Kole wetland birding, atlas work | Unverified; own page not seen | Unverified | No |
| 10 | Travancore Natural History Society | Named in [Onmanorama, 17 Oct 2026](https://www.onmanorama.com/news/kerala/2026/10/17/peechi-wildlife-survey-records-395-species-adds-36-to-list.amp.html) with Kerala Forest Dept | Joint multi-taxa surveys (birds, butterflies, dragonflies) | Unverified | Unverified | No |
| 11 | Kerala Forest and Wildlife Department / Kerala Tourism ecotourism | [keralatourism.org ecotourism](https://www.keralatourism.org/ecotourism/contact-us), [Thenmala](https://www.keralatourism.org/adventure-tourism/nature-walks/thenmala), [Thattekkad](https://www.keralatourism.org/adventure-tourism/bird-watching/thattekkad) | Guided walks, treks, camps, bird walks (Thattekkad guided walk about INR 500 per person per Kerala Tourism) | Static listings; pages may be out of date | Web | Scrapable, low change rate |
| 12 | WWF-India Kerala State Office | [feature on atlas](https://wwfindia.org/news_facts/feature_stories/bird_atlas_kerala), [City Nature Challenge listing](https://people4planet.wwfindia.org/project.php?pid=723) | Citizen-science drives; coordinated Thiruvananthapuram atlas | Irregular | Web | Scrapable |
| 13 | Kerala Bird Atlas dataset | [Dryad](https://datadryad.org/dataset/doi:10.5061/dryad.zpc866t8g) | Data, not events. Project ran 2015 to 2020. Contact: Dr P O Nameer, KAU. | Closed | Dataset | Data only |
| 14 | City Nature Challenge, Kerala (iNaturalist) | [iNaturalist place](https://www.inaturalist.org/places/32270) | Late-April four-day count; 2026 window 24 to 27 Apr; no 2027 page seen | Annual | iNaturalist projects | Yes, iNaturalist has an official API |
| 15 | Kochi Heritage Project (Townscript) | [event](https://www.townscript.com/e/cochin-heritage-carnival-2023-kadamakudy-bird-watchers-trail) | Kadamakudy bird watcher's trail, Dec 2023 (ended) | Annual in Dec (one year seen) | Event platform | Scrapable; Townscript API status unverified |
| 16 | Captains Social Foundation "Trash Hunt" | [tally.so form](https://tally.so/r/442yod) | Fort Kochi beach clean-up, 4th edition 28 Mar 2026 | Recurring, interval unverified | Registration form | No |
| 17 | Centre for Science and Environment (CSE), Kochi Coastal Collective | [CSE page](https://www.cseindia.org/the-kochi-coastal-collective-13312) | School beach clean-ups at Fort Kochi (one on 2 Nov 2026 per search) | Unverified | Web | Scrapable |
| 18 | International Coastal Cleanup Day, Kochi | [Onmanorama 20 Sep 2025](https://www.onmanorama.com/news/kerala/2025/09/20/kochi-coastal-cleanup-kochi-beaches.html) | Clean-ups at four Ernakulam sites each September | Annual | News | News sites; no event feed |
| 19 | Wikimedians of Kerala photowalks | [Meta-Wiki](https://meta.wikimedia.org/wiki/Wikimedians_of_Kerala/Activities/Photowalks) | Photowalks, Wiki Loves Birds (Dec 2024 at KAU, with Kole Birders Collective) | Irregular | Wiki page | Yes (MediaWiki API) |
| 20 | Great Backyard Bird Count | [birdcount.org](https://www.birdcount.org/) (not opened) | Four-day global count each February; 2027 dates not confirmed | Annual | Web | Unverified |
| 21 | Goa Bird Conservation Network (GBCN) | [birdcount.in/goa-big-year-2017](https://birdcount.in/goa-big-year-2017), [Gomantak Times](https://gomantaktimes.com/my-goa/things-to-do/this-sunday-attend-goa-bird-conservation-network-walk) | Monthly public bird walks (first Sunday per press, 2022), Asian Waterbird Census, #FriendsOfTheEagle (from Oct 2024) | Monthly per press; current schedule unverified | Social media and press | No known feed |
| 22 | Bird Festival of Goa (Forest Dept) | [birdfestival.goa.gov.in](https://birdfestival.goa.gov.in/), [9th edition schedule](https://birdfestival.goa.gov.in/goa-bird-festival-schedule) | Annual festival; 9th edition 6 to 8 Feb 2026 at Valpoi, Mhadei sanctuary; 8th was 17 to 19 Jan 2025 at Cotigao | Annual | Web plus PDF schedule | Scrapable (WordPress site by URL pattern) |
| 23 | Goa Forest Department | [forest.goa.gov.in](https://forest.goa.gov.in/) | Notices, surveys | Unverified | Web, PDFs | Scrapable |
| 24 | Early Bird India (Goa walks) | [Bird Alliance post](https://birdalliance.in/articles/wildlife-week-2024-bird-walk-at-goa-by-early-bird/) | Kids' bird walks, for example Shirgao Creek 6 Oct 2024 | Unverified | Press and web | No |
| 25 | Gomantak Times "things to do" | [example](https://www.gomantaktimes.com/my-goa/things-to-do/heres-a-bird-walk-for-kids-in-goa) | Newspaper listings of walks and workshops in Goa | Frequent, unverified | News web | Likely RSS (untested) |
| 26 | Goa Dept of Tourism events | [goa.gov.in events](https://www.goa.gov.in/know-goa/events/4/) | State events, includes bird festival | Unverified | Web | Scrapable |

Notes:
- Facebook and Instagram pages for these groups were not found by search. I cannot confirm any handle, so none is listed. Instagram and Facebook cannot be read automatically without platform approval or scraping (Meta terms not checked here, **unverified**).
- Event platforms (Meetup, Insider, District) were seen only for older events, for example a [Meetup bird event](https://www.meetup.com/birdgrapher/events/264265569) and [District listing in Goa](https://district.in/bird-walk-at-carambolim-wetland-aug16-2020/event) (2020). No current Kochi listing confirmed.
- Not found in searches: any current Kochi nature walk listing, WWF-India Kerala event calendar, Kerala State Biodiversity Board events, Goa Mhadei Research Centre.
- WhatsApp group links appear in the birding world (a 2024 post mentions joining Goa's online birding network by WhatsApp link, [source](https://groups.google.com/g/goa-research-net/c/mvn3b0-sBEs/m/G4Kmm7isAAAJ)). Details unverified.

---

## 4. Reading posters (date, time, place, fee, contact, link)

| Approach | Facts | Source | Status |
|---|---|---|---|
| Vision LLM | A single call can return structured fields (date, time, venue, fee, contact, link) and handles stylised layouts better than plain OCR. A 2026 ICLR deck on multilingual OCR reports Gemini 2.5 leading across languages, with higher scores for Malayalam. Claude was not in that test. | [ICLR 2026 slides](https://iclr.cc/media/iclr-2026/Slides/10010008.pdf) | Verified (benchmark), no poster-specific test |
| Cloud OCR | Google Cloud Vision text detection: first 1,000 units per month free, then USD 1.50 per 1,000 up to 5 million. Returns text, not fields. | [Google Cloud Vision pricing](https://cloud.google.com/vision/pricing) | Verified via search; DOCUMENT_TEXT_DETECTION price not seen |
| Open-source OCR | Tesseract has a Malayalam model (`tesseract-ocr-mal`). A 2024 ICON paper reports about 93 percent on Malayalam in its test set. Returns raw text; a second step must find fields. | [Debian/Trisquel package](https://packages.trisquel.info/aramo/tesseract-ocr-mal), [ICON 2024](https://aclanthology.org/2024.icon-1.48) | Verified; accuracy on busy posters unverified |
| Indic specialist | Sarvam Vision claims 91.6 word accuracy on Malayalam and covers 22 Indian languages. Vendor claim. | [Sarvam](https://www.sarvam.ai/blogs/Sarvam-vision) | Vendor claim |
| Per-image LLM cost | Not obtained. Anthropic prices per million tokens; the image-token formula and Gemini rates were not retrieved. Cheapest published OCR figure: USD 0.0015 per image (Cloud Vision, after free tier). | [Claude pricing](https://platform.claude.com/docs/en/about-claude/pricing), Anthropic Batch API gives 50 percent off | LLM per-image cost **unverified** |

Language notes:
- Malayalam: Tesseract and Gemini both support it per the sources above. Stylised display fonts on posters are a known weak spot for any OCR (general knowledge, **unverified** for Kerala posters).
- Konkani and Marathi: both are written in Devanagari in most Goa posters (Konkani is also written in Roman script in Goa, general knowledge). Tesseract has Devanagari models. I found no Konkani-specific accuracy figure. **Unverified.**
- English is the most common poster language in the results seen.
- I found no test of any model on Kerala or Goa nature posters. That test has not been done.

---

## 5. Legal and etiquette

Not legal advice. Short facts only.

| Topic | Fact | Source | Status |
|---|---|---|---|
| Copyright in posters | A poster is a copyrighted work (design, text, photo). Facts such as date, time and place are not protected as facts. Copying the image whole is a use of the work. | General copyright principle | Not sourced here |
| Indian fair dealing | Section 52(1)(a) of the Copyright Act 1957 lists fair dealing for private use, research, criticism or review, and reporting of current events. Whether a digest that shows a whole poster fits is untested. | [DPIIT exceptions](https://www.copyright.gov.in/Exceptions.aspx) | Statute verified; application is unverified |
| Case law signal | In ANI v OpenAI the Delhi High Court gave an interim view that using public content for AI training may fall under fair dealing. Interim only, and about AI training, not reposting. | [IAM](https://www.iam-media.com/guide/india-managing-the-ip-lifecycle/2026/article/the-future-of-indian-copyright-legislation-in-the-wake-of-ani-media-v-openai) | Verified, limited relevance |
| Attribution norm | No rule found. Common practice for aggregators is to credit the organiser by name and link to the original post. Organisers post posters to be seen, so linking back and asking is the low-friction route. | General practice | Unverified as a norm |
| Phone numbers on posters | A phone number is personal data. The Digital Personal Data Protection Act 2023 s.3(c)(ii) excludes data made public by the person themselves or under a legal duty. Not a blanket exemption for anything public. Numbers on an organiser's poster were published by the organiser, which may help for the organiser's own contact, but a private individual's number is less clear. | [IAPP](https://iapp.org/news/a/scraping-public-data-in-india-innovation-enabler-or-privacy-threat-), [Outlook Business](https://www.outlookbusiness.com/industry/digital-news-publishers-association-challenge-dpdp-act-media-journalism-rti-data-privacy-supreme-court) | Statute summary verified; phone-number application is my inference, **unverified** |
| Journalism | DPDP Act has no general journalism exemption. A publishers' body has challenged this in the Supreme Court. | Same | Verified via news |
| WhatsApp-forwarded material | Forwarded images may come from private chats. Sender and original uploader are not known. | Not sourced | Observation |
| Opt-in for recipients | Needed on WhatsApp (section 1.1). Reader-facing channels need a consent record. | Meta policy | Verified |

---

## 6. Open items (could not verify)

1. Meta's official India rate card and the 1 Oct 2026 change. Check [Meta pricing](https://developers.facebook.com/documentation/business-messaging/whatsapp/pricing).
2. Whether a digest template would be classed marketing in practice.
3. How a small non-commercial project gets an OBA or business verification, and what messaging limit a new number gets.
4. Twilio sandbox terms and whether it allows a weekly outbound message to a few numbers.
5. Current Facebook and Instagram handles for the Kochi and Goa groups, and their posting frequency.
6. Whether Telegram Bot API is free in the official text.
7. Per-image cost of Claude and Gemini on posters, and accuracy on Malayalam, Konkani and Marathi posters.
8. Great Backyard Bird Count 2027 dates, Bird Festival of Goa 10th edition dates, City Nature Challenge 2027 Kerala page.
