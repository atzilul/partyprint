# Q02 — Order request before optional sizes

Date: 2026-11-02. Implementation and public source/behavior verified; Hostinger's exact receipt remains unverified.

The user approved one shirt at ILS 180 including design, printing and delivery, with no fixed response SLA. Group packs remain 4–100; 2–3 are not offered. No payment is collected by the form.

Baseline main: 5808a2ff9b06ed0fd073b5e9a0a86536686963b5. Public release was clean at 08:33:56 UTC, same commit, fingerprint fb4d18b5153c66ef1b832ec222c0bf09d76faa168868d8885f73f64961a14258. [Read-only baseline](https://github.com/atzilul/partyprint/actions/runs/41413932009/job/125173108277): 320, 390 and 430px. Price inclusion text was only 37px at 320/390. Apply-to-all worked 3/3; no claim that a bulk-selection bug reproduced. All writes blocked.

## Intended behavior

- Step 1: package, quantity and optional event date. A separate single-shirt SKU is fixed at 1, default ILS180; group ladders keep floor-tier pricing. The planning helper subtracts five Sunday–Thursday days, explicitly excludes design time, does not adjust holidays, and does not confirm delivery. Shipping exceptions and capacity still need studio confirmation.
- Step 2: required name/phone, optional email, brief and up to10 photos. Existing file limits and server validation remain. Successful DB save is the prerequisite for a receipt and Lead. Staff email failure never means the saved request is lost. With no customer email, reply_to is omitted and customer mail is not attempted.
- /thanks: noindex; tab-local receipt, reference, next steps, private tracking capability and WhatsApp message containing the reference. No personal contact data, brief or filenames in the receipt. Direct visits without a receipt do not claim success. The private capability is not in the thanks URL or measurement.
- Optional sizes: adult M/black defaults appear only after choosing the editor; no defaults are sent as confirmed specifications until explicit save. Each shirt supports adult S–XL or all9 child ages and 3 colors; bulk uses latest state. A same-origin, bounded, capability-protected PATCH updates the same saved request with optimistic versioning. Quantity, price and contacts cannot be changed there. Editing stops at review/advanced production. Pending sizes cannot request design approval or reach production-ready.
- Analytics: quote start is standard Meta InitiateCheckout next to custom FormStart (since Nov 2026; before that FormStart only). GA generate_lead and Meta Lead deduplicate separately for the local receipt, respecting existing refusal/region/consent policy, including consent after the saved receipt. New event payloads contain no order identifiers or personal values. Meta's account-side Advanced Matching setting was not changed or verified here; the historical account note in docs/analytics.md records it as enabled, so code allowlist tests are not proof of zero automatic collection by the external vendor. No Purchase event.
- Paid campaign offer: UTM source plus medium cpc/ppc/paid/paid_social/paid-social/paidsocial/display/cpm qualifies within this tab. A click id alone does not. Example: ?utm_source=meta&utm_medium=paid_social&utm_campaign=launch. The active public promotion and every quote are server-validated; the badge is shown only for a confirmed discount. Constraints, dates and usage are preserved. Manual coupon input remains; quantity changes replace the quote. The top banner communicates included value without exposing a coupon code.
- FAQ, ordering guide and llms briefs explain one-shirt price and optional sizes. Existing runtime orders, uploads, coupons and group prices are not overwritten.

## Verification and release

Required before acceptance: typecheck, existing unit suites, actual-route SQLite/bucket API tests (no external mail), production build, search/release checks, mobile/desktop order/quantity/measurement browser tests with every write intercepted, and existing hashed-media regressions. Check failed save, missing save confirmation, direct thanks, refresh dedup, late consent, single/group price rules, upload limits, size capability/version/status and mobile layout. Public acceptance requires matching clean source fingerprint plus the same UI tests. Hostinger's exact deployment receipt, Sites28 sync and Resend domain status remain separate.

Initial broader typecheck also exposed existing empty-logo-link children typing and admin team avatar view typing; small type-only corrections make the complete typecheck reviewable without suppressing it.

## Reviewed scope

PR #22 merged as d8e6be40da8001bd77c4cd6015f266398bbfb0b2. The final app fingerprint is e5a285eb533c2fc3a54bee41fdd9c9a1199c759c18ececf514972eca565ccb79.49 files reviewed; no dependency/lockfile changes or production data/secrets in Git. Small type fixes affect empty logo anchors and public team avatar view typing. A completed legacy size draft can be offered as a suggestion, still requiring explicit confirmation.

[Final candidate quality run](https://github.com/atzilul/partyprint/actions/runs/41417425757/job/125184574605): full typecheck,35 tests, actual-route in-memory SQL/bucket suite, build,339 SEO and80 media checks. Order browser22/22/20 checks at320/390/1366px, quantity19×2, media20×2, measurement22/21/23/5 across Israel/strict/late approval/refusal. No real orders or emails. Visual review caught inherited floating form/landing CTAs, which were fixed and asserted. A prior development run exposed the overlay-induced missed click; final independent runs passed.

[Final candidate performance](https://github.com/atzilul/partyprint/actions/runs/41417425922/job/125184574866):3 samples/profile, mobile median1.376s (1.296–1.384), desktop0.308s (0.300–0.332),6/6 functional passes, same fingerprint. Laboratory results, not field/p75 or conversion evidence. Known audit remains16 moderate development-only advisories,0 production/high/critical; N01 stays open.

## Public acceptance

[Public browser/price verification](https://github.com/atzilul/partyprint/actions/runs/41417850381/job/125186956576), 09:08:22–09:09 UTC: public release clean, commit d8e6be40da8001bd77c4cd6015f266398bbfb0b2, fingerprint e5a285eb533c2fc3a54bee41fdd9c9a1199c759c18ececf514972eca565ccb79 matching the candidate. Order22/22/20, quantity19/19, media20/20 and measurement21/20/22/4 checks all passed without client exceptions. Real vendor scripts are stubbed, and all browser order/tracking writes are intercepted. This proves client behavior, not a real customer submission or external account receipt.

One explicitly read-only production pricing quote returned HTTP200: quantity4, subtotal440, discount44, total396 (10%). Single shirt pricing GET is180; /thanks is HTTP200 with noindex in metadata and response header. No coupon redemption or order insert occurred.

[Main quality run](https://github.com/atzilul/partyprint/actions/runs/41417850381) passed build/typecheck/API/search/browser checks. Its first public attempt correctly recorded waiting_for_matching_deployment against5808a2f; that status was never counted as a feature pass. The completed run's public-form job was retried after deployment and passed against the new exact SHA/fingerprint above.

Remaining limits: no actual customer order, upload, mail send or Meta/GA account-side receipt was created to test production. Real API/storage logic was tested separately in isolated SQLite/bucket fixtures, including optional-email mail payloads. Hostinger's exact hPanel terminal receipt is not available to these tools, Sites remains a separate managed copy with an offline executor, and Resend domain status is not verified by this change. Dataset-side Advanced Matching remains a separate historical/unverified account setting. Do not close those tasks from public fingerprint or mocked vendor evidence.

[Public performance verification](https://github.com/atzilul/partyprint/actions/runs/41417850383/job/125187022821): three fresh contexts per profile against the same clean SHA/fingerprint. Mobile LCP median1.656s (1.624–1.744), desktop0.468s (0.468–0.492). Six functional sample passes; mobile CLS0.00254–0.00304, desktop~0.00161; no client errors. These are throttled laboratory results from a Linux CI runner, not field Core Web Vitals or real-user conversion data. No regression of the previous media fixes was observed.

Sites metadata was read again on2026-11-02: the same project [account identifier omitted] is active at version28, last updated2026-10-26, URL https://partyprint-ai.atzilul.chatgpt.site. It is not this Hostinger release and was not overwritten or duplicated. The source executor remains disconnected; formal Hostinger receipt and safe Sites packaging/sync remain blocked independently.

## Design choice on the team package

The team package (index 3) can be ordered with one shared design (the default, included in
the quantity price) or with a separate design for every shirt, which adds a fixed
`INDIVIDUAL_DESIGN_SURCHARGE` (ILS 50) per shirt. The rule lives in `lib/catalog.ts`
(`designModeFor`, `designSurcharge`, `packageLabel`) and `priceFor` applies it, so the form,
`/api/pricing`, `/api/contacts`, `/api/orders` and the admin editor share one calculation.
The form sends `designMode`; the server ignores it for every other package and rejects a
total that does not match its own (HTTP 409). An order with a design for every shirt stores
`designMode: "individual"` and its package name carries the choice, so emails, the board,
tracking and exports show it without their own logic. The choice appears in the form for the
team package and as a selector on `/lp/team`; no other page offers it.


## One price list for every page

The price list saved in the admin panel (`studio_settings`, key `pricing`: quantity tiers
and the single-shirt price) is the only source of shirt prices. Server pages read it through
`currentPricing()` in `lib/current-pricing.ts` and pass it to the client components as
`initialPricing`, so the first HTML, the structured data and the page description already
carry the prices in force; the code defaults in `lib/pricing.ts` are only the fallback when
the database cannot be reached. This covers the home page, `/lp/*`, `/bundle-sale` and its
answer pages, `/prices/*`, `/buyers-guide`, `/en`, `/faq`, `/ordering-guide` and the price
block on guides, work pages and blog posts. `/llms.txt` and `/llms-full.txt` are route
handlers (`lib/llms-text.ts`), not static files, for the same reason. Do not write a shirt
price as text in a page: take it from the price list.

The price list also carries two fees, edited on the same admin screen: `individualDesignPrice`
(a separate design for every shirt, per shirt, team package) and `extraRevisionPrice` (a
revision round after the included one). `designFeeFor` and `revisionFeeFor` in
`lib/pricing.ts` read them; the constants in `lib/catalog.ts` (ILS 50 and ILS 100) are only
the defaults for a price list saved before the fees existed. Functions that build copy take
the price list; static copy writes `{designFee}` and `{revisionFee}` and is filled by
`withFees` in `lib/fee-text.ts`. An order stores the fees in force when it was sent
(`designSurcharge`, `revisionPrice`), and its emails, summary and design review page quote
those, so a later change does not rewrite what a customer was told.

## Contact page

`/contact` (components/contact-page.tsx) is for people who want to talk before, or instead
of, filling in the order request. WhatsApp comes first: the hero button and six subject cards
open a chat with the first line written. A short form follows (name, phone, email, subject,
message). `POST /api/contact` saves the message as an open ticket (`tickets`, created by
"טופס יצירת קשר") and emails the managers with a ready WhatsApp reply; nothing is sent to the
visitor. The endpoint accepts same-origin JSON only, ignores a filled honeypot field, and
allows five messages an hour per visitor. The navigation's "דברו איתנו" on the home page, the
audience pages and the bundle sale leads here. WhatsApp, phone and email clicks are measured
by the existing `contact_*` events with `cta_location` `hero` or `contact`; the form adds no
new event.

## Plain wording, sizes before contacts, optional email (December 2026)

The owner was told the form is too complicated and asked for wording a child would follow.

- **Promise strip.** Above the progress box the form opens with "לא משלמים עכשיו", three
  cards ("שולחים בקשה", "מקבלים עיצוב", "מאשרים ומזמינים") and "משלמים רק אחרי שאישרתם את
  העיצוב. בלי התחייבות." On the contact and idea steps the cards are hidden and the title and
  sentence stay.
- **Sizes and colours come before the contact step.** Continuing from the first step without
  an answer opens the size dialog instead of the contact step; so does the "פרטי קשר" step
  button. The dialog has two answers: "אישור המידות לבקשה", or "עוד לא יודעים את כל המידות",
  which lets the visitor continue with `shirtDetailsStatus` `pending`, as before. An answer
  given from the first button continues to the contact step; an answer given from the
  "מידות וצבעים" entry keeps the visitor where they were. The first button names what comes
  next ("בוחרים מידות וצבעים", then "ממשיכים לפרטי קשר"). A changed quantity asks again,
  because the saved choice no longer covers every shirt. The server is unchanged: it still
  accepts a request with pending sizes, so every "sizes can be completed later" statement on
  the site stays true.
- **2XL and 3XL.** `SIZES` in `lib/catalog.ts` is S, M, L, XL, 2XL, 3XL (3XL added in
  December 2026), and every size control follows it (the form, the confirmation page, the
  admin order editor). The size chart has no 2XL or 3XL row until the owner enters the width
  and length in the admin panel (which takes six rows); until then the guide says which
  sizes are not in the table and points to WhatsApp.
- **Email is optional.** The form validates an email only when one is typed, and
  `/api/contacts` and `/api/orders` accept an empty one. Without an email there is no
  customer confirmation mail (`customerEmailStatus` `not_requested`); the studio's notices
  print "לא נמסר" and carry no reply-to. The Meta Lead from the server is matched by phone
  and name when there is no email (`lib/meta-capi-payload.ts`); a mistyped email is still
  refused.

## An opening screen, one place for sizes, progress first (December 2026)

The owner reported that visitors still got tangled: the first screen explained the process
and asked for the shirts at the same time, the sizes were offered on more than one step, and
the first button named the step the visitor was already on. This replaces the matching parts
of the section above.

- **Opening screen.** The form opens on the explanation alone: "לא משלמים עכשיו", the three
  cards, "משלמים רק אחרי שאישרתם את העיצוב. בלי התחייבות." and one button, "מתחילים לעצב".
  The wrapper carries `data-step="0"`; the shirts step is still `1`. The fields are in the
  page from the start (hidden), so the server-rendered form is unchanged. A visitor who
  started in this tab (`sessionStorage` `partyprint-form-started`) or whose contact is
  already saved goes straight to the steps. `form_start` / `begin_order_request` fire on
  "מתחילים לעצב" or on the first interaction, not when a page button scrolls to the form.
- **Progress first.** The progress box is the first thing in the form on every screen. On
  the opening screen it shows the three steps as still ahead (`aria-valuenow` `0`, no step
  current, step labels not clickable). The explanation is not repeated on the steps; the
  line under the button ("לא משלמים עכשיו · לא צריך כרטיס אשראי · בלי התחייבות") stays on
  all of them.
- **Sizes in one place.** The "מידות וצבעים" entry sits in the shirts step, right after the
  quantity, and is not shown on the contact or idea steps. Its dialog exists only while the
  shirts step is shown; the confirmation page still lets a visitor add or change sizes.
- **The first button names the next step.** It always reads "ממשיכים לפרטי קשר". While the
  sizes are open, "עוד לא בחרתם מידות וצבעים." is written above it, and pressing the button
  opens the size dialog as before (confirm or "עוד לא יודעים את כל המידות", then on to the
  contact step).
- **One price summary.** The summary box follows the fields on every step, in its compact
  form. The "יותר חולצות, פחות לכל אחת" sticker is gone from it: the heading of the price
  ladder above says the same. On the contact and idea steps it keeps to the quantity, the
  total and what is included.
