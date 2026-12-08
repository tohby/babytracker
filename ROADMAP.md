# Nappa — Roadmap

**Goal:** A global baby tracker (naps, feeds, diapers, sleep predictions) that matches Huckleberry's free logging, beats it on trust, reliability and calm design, and gives nap prediction away honestly. Research: [docs/competitor/](docs/competitor/huckleberry.md) ([landscape](docs/competitor/landscape.md)).

**Status:** M0 done · M1 built, device checks open · M2 code complete, device acceptance open · M3 and M5 partly built ahead of schedule · M4 in progress (invites live in v0.7.0; multiple children and twins built 2026-12-04; real-time sync next) · M6 small pieces started (slimmed 2026-12-07) · v1.1 (widgets, Live Activities, languages) planned, after launch · M7 (Family moments) planned, after launch · M8 (AI) exploring, after launch.

**Next:** (1) one native dev build (`eas.json`, Android package, renew the EAS login), which unblocks device checks for M1–M3 and half of social sign-in; (2) finish M4 with silent push sync; (3) quick wins: pricing decision.

**Apple account plan (2026-12-04):** build the Apple-independent work first on the free Apple ID (Personal Team) and Android, then upgrade to the paid Individual membership for iOS push, Sign in with Apple, universal links and TestFlight.

**Launch scope (decided 2026-12-07):** v1 ships in English only, without widgets or Live Activities. The four extra languages, widgets and the Live Activity / Dynamic Island move to v1.1, the first update after launch.

_Last updated: 2026-12-07_

---

## Positioning (drives priorities)

- **Match:** free logging set, live timers, day view, caregiver sync, age-based wake-window prediction, custom wake windows.
- **Beat:** logged data always free and exportable; free explainable prediction; offline-first, loss-proof sync; no ads or upsell pop-ups; opt-in notifications; multi-child and twins from the start; distant family who take part, not just watch (M7).
- **Skip for now:** human sleep coaching, AI chat, community, Apple Watch, tube-feeding, daycare workflows.

---

## Milestones

### M1: Accounts, baby setup and quick unlock — `in progress`

The [Nov 21 onboarding designs](https://www.figma.com/design/uRRG0z2UlrjjeuCzmTUE4G?node-id=429-2) define the intro, email-code sign-in and account creation, optional device-only quick unlock, and five baby setup steps through the first prediction and Today. Quick unlock includes PIN creation and confirmation, biometric enrolment, the root lock gate, persistent retry pauses and email-code recovery. 
Device verification covers new and returning accounts, OTP paste and autofill, PIN retry and recovery, and Face ID or fingerprint in native builds. `Accept-Language` support was built on 2026-12-04.

**Built (v0.5.0):** intro, email-code sign-in and sign-up, five-step baby setup with first prediction, PIN, biometrics, root lock gate with persistent lockout, email-code PIN recovery, babies API, Home header and greeting on real account and baby data, i18n foundation, unit and wording settings (ml/oz, kg/lb, nappy/diaper; 2026-11-19), `Accept-Language` and per-recipient email language (2026-12-04).

**Blocking M1 done:** (1) device verification of onboarding and quick unlock on iOS and Android native builds, including physical Face ID or fingerprint and OTP autofill; (2) i18n and Home checks on a real device. That is all M1 needs; a date format setting is not built and is not required for M1.

**Moved to M2 (2026-11-21):** Sign in with Apple and Google (blocked on Apple .p8 / Team ID, Google client IDs, an Android package name and `eas.json`) and quick unlock settings (change PIN, biometrics toggle, turn off; needs design).

### M2: Logging core — `in progress` (code complete, not device-verified)

Events table and API; quick-log for sleep, feeds and diapers; live sleep and nursing timers with left/right side; edit, delete and backdate; offline-first queue; Home tiles driven by real data. Also carried in from M1: Sign in with Apple and Google, and quick unlock settings. Done = a parent can run a full day on Nappa without touching sample data.

**Built:** events table and idempotent `PUT /v1/babies/{baby}/events/{id}` with a per-baby change feed; SQLite store with outbox and catch-up; quick-log and log screens for every type; sleep and nursing timers with side switching; edit, delete and backdate; Today driven by real events and the 7-day average. v0.6.0 (2026-11-25, deployed): Security & Sign-In settings (change PIN, biometrics, auto-lock, lock on exit), password set and change, password sign-in, and a Password/PIN/Face ID choice on the lock screen.

**Blocking M2 done:** run the full-day acceptance on development builds (create, edit, delete, backdate, timer completion, reopen, offline retry, two-device catch-up). The native SQLite tests (migration, persistence, account isolation) are not written, and the API suite has only run on SQLite, not MySQL (production). Password change has not been tested end to end on a device. Running timers sync to partners since 2026-12-08 (M4).

### M3: Timeline, history and more log types — `in progress` (UI built ahead of schedule)

Day view, daily summaries and charts; then pumping, solids, medication, growth and activities (bath, tummy time). Done = full free-tier logging parity with Huckleberry.

**Built on local events:** Timeline tab, Insights tab with day totals and trends, Growth screen, and log screens for pumping, solids, medicine, growth and activity. **Open:** device verification, a check of charts and summaries against a week of real data, and confirming each new type syncs through the events API (`EventPayload` rule) and exports.

### M4: Caregivers and multi-child — `in progress` (invites shipped in v0.7.0)

Invite and share a baby between caregivers, conflict-safe sync across devices, multiple children and twins, trend comparison. Done = two phones logging the same baby with no lost or duplicated entries.

Built (2026-11-29; end-to-end in the simulator 2026-11-30, not yet on a device): owner, caregiver and viewer roles (viewers can't log or edit); invites by email or shared link/code (single use, 7 days) with resend and cancel; `/invite/{code}` web page that opens the app; accept screen (also finishes onboarding for a new partner); Family tab lists members and waiting invites, owner removes people, others leave; sync drops changes the server refuses and forgets babies the account left. Deployed as v0.7.0 (2026-12-01); the production invites table and invite email delivery are not yet checked.

**Next in M4:** partner updates arrive only by 30-second polling while the app is open. Build silent push (Expo push wakes the partner's app to run catch-up sync; chosen over Reverb/WebSockets because of shared hosting) and conflict and loss-proof tests across two devices. **Built 2026-12-08:** running timers sync as open events (stop wins on the server), so a partner sees "napping · 42 min" and can stop it; not yet checked on two devices. Not built: universal links (needs the Apple Team ID), app store links on the invite page, the free-plan one-partner limit.

**Multiple children and twins (built 2026-12-04, simulator-checked, not on a device):** free for everyone. Add a baby from the switcher or Family tab, switch babies on Today, link twins when adding (`twin_group`), a "Both" view with each twin's nap slot and shared "since last" tiles, log one entry for both twins, and a running timer per baby. Unlinking twins from the Family tab added the same day. Invites that cover several babies, sharing a new baby with the same people, and removing someone from the whole family were built the same evening. The merged twins Timeline and a free trend comparison in Insights (Figma M4-16: sleep, nap length, feeds and nappies, Day and Week) followed. Open: linking two existing babies; a Month range for the comparison.

### M5: Nap prediction — `in progress` (first version on the client)

Wake-window engine from public pediatric age ranges, personalised from logs, custom windows, a "why this time" explanation, and a wake-window report. Home's next-nap card switches from sample data to the engine. Done = predictions shown and explained for babies from 2 months.

**Built:** `lib/prediction.ts` (no prediction under 8 weeks, age-based first window, then the median of recent wake windows), "Why this time" and sources screens, Home next-nap card on the engine, local nap reminder. **Tested (2026-12-04):** 23 unit tests for `lib/prediction.ts`. **Open:** custom wake windows, the wake-window report, citing the pediatric ranges in a repo doc (ranges are sourced only in a code comment), a rule for windows that are long past (no logs for a day shows "Nap time now"), and wiring the reminder toggles to scheduling (they only request permission today).

### M6: Launch readiness — `todo` (small pieces started)

Pricing model and paywall, opt-in notifications, data export and account deletion, privacy and children's-data compliance (GDPR and similar), crash reporting, store listing (English). Done = submitted to the App Store and Play Store.

**Moved to v1.1 (2026-12-07):** extra languages, home and lock screen widgets, Live Activity and Dynamic Island. v1 launches in English only.

Started: account deletion (email-code confirmed, API and screen), data export screen (CSV and JSON via the share sheet; PDF not built), Plus screens (UI only, no purchase flow), TestFlight guide in `docs/ios-testing.md`. Not started: pricing decision, paywall purchase, crash reporting, privacy and GDPR review.

### v1.1: Fast access and languages — `planned` (first update after launch)

Moved out of M6 on 2026-12-07 so launch is not held up. Done = widgets, the timer Live Activity and the first extra languages shipped in an App Store and Play Store update.

**First extra languages:** French, German, Spanish, then Chinese (Simplified); native-speaker review, localised store listings and privacy policy (`docs/i18n.md` Phase 3). Screens keep being built translatable in the meantime.

**Fast access: widgets and Dynamic Island.** Free for everyone (Huckleberry charges for widgets). Draft designs exist in Figma ("V2 · Home Screen Widgets" and "V2 · Dynamic Island & Live Activities"); review them, then build with `expo-widgets` (SwiftUI, development builds only).
- Home screen widgets (small and medium): time since last feed, sleep and nappy, next nap, quick-log buttons.
- Lock screen widgets: time since last feed and next nap.
- Live Activity for a running sleep or nursing timer: lock screen banner plus Dynamic Island compact, expanded and minimal views (iPhone 14 Pro and later), with stop and switch-side actions.
- Widget and Live Activity text comes from the same `en` resources as the app.
- Depends on: M2 timers verified on a device. Refreshing widgets with the app closed needs silent push (M4). A partner seeing the running timer needs timers synced while they run (M4).

### M7: Family moments — `planned` (after launch)

The edge over competitors (decided 2026-12-05): other trackers sync between caregivers; Nappa also gives family who live far away (a parent who works away or travels, grandparents abroad) their own calm, opt-in experience, and adds small moments of delight. Done = a distant relative can follow a baby, get only the moments they chose, send love back, and the app has opt-in delight sounds.

**1. Small delights.** Haptics and mascot animation first, sound as an opt-in layer.
- A few moments only: onboarding finished, first log ever, a nap timer stopped, a "first" logged, the weekly recap. Never on routine logs.
- Sound respects the silent switch, never plays while a sleep timer runs or in a quiet-night window, and is off by default at night; on/off in Settings.
- Sounds come from the parent's own baby: record a few seconds of a giggle or coo and use it as the celebration sound; stock sounds until they do (decided 2026-12-05). Recordings stay on the device unless shared with family.
- Widgets and the Dynamic Island cannot play sound (iOS); there the delight is the mascot and a haptic. A Live Activity can only sound through the alert of a push update.

**2. Follow from afar (free).** A family member ("family" in the app) is someone who can see a baby and chooses which moments to be told about (decided 2026-12-05):
- Moments: fell asleep and woke up, feeds, a daily recap at a time they pick, firsts and highlights (first solids, growth entries, long naps, weekly milestones). A ping for every nappy is not offered; nappies go in the recap.
- The owner controls what family members can see (for example sleep and feeds but not medicine or growth).
- Quiet hours in the family member's own time zone; anything held back goes into the next digest. Rate limits and batching on the server.
- A family Live Activity: "Tobi napping · 42m" on their lock screen and Dynamic Island while a nap runs at home (push-driven Live Activity).
- Notification text in `api/lang/`, sent in the family member's language.

**3. Love notes.** Two-way, so distant family take part:
- Reactions (a heart, "go Tobi!") shown softly on the parent's Timeline: free.
- Voice notes and recorded lullabies or "goodnight" messages the parent can play when starting the bedtime timer: Nappa Plus, since recordings cost storage (decided 2026-12-05).

**Depends on:** visible and silent push (M4, M6 "opt-in notifications"), Live Activities (v1.1), the paid Apple membership for APNs, the privacy and children's-data review (M6) for audio of a child.

**Decided 2026-12-05:** the role is called **family** in the app. Family members don't count against the free plan's one partner: they can't log, so they aren't partners. The read-only `viewer` role becomes family (decided 2026-12-05): same access plus moment preferences, so the Family tab shows caregivers (who log) and family (who follow).

### M8: AI assistant — `exploring` (after launch)

Optional AI features that use the baby's own logs, probably through the Claude API from Laravel (never from the app directly, so the key stays on the server). Ideas: a weekly plain-language summary of sleep and feeds, and answering questions like "why was today's nap short?" from logged data. Done = one AI feature shipped behind an explicit opt-in.

Before building: (1) privacy and consent: sending baby data to an outside provider must be opt-in and covered by the GDPR and children's-data review (M6); (2) medical-claim wording: answers must not read as medical advice, and must say when to ask a doctor; (3) cost per user, which likely puts it in Plus; (4) translated output for every supported language. Currently out of the MVP (`AGENTS.md`); revisit after launch.

---

## Completed

- **M0: Foundations** — shipped 2026-11-13 to 2026-11-14. Hostinger deploy pipeline with SSH auto-deploy, `/api/ping`, API client, app renamed Nappa, Uniwind set up, Home screen UI on sample data, Figma designs for screens, paywall, login and onboarding.

---

## Notes / risks

- **Open decision: pricing model.** Free plus one-time unlock versus subscription for advanced features only. Needed before M6 paywall work and should shape the marketing promise early. Task on the board.
- **Prediction is our own.** Build on public wake-window ranges. Do not imitate Huckleberry's SweetSpot output.
- **Sync is the main technical risk** and the main differentiator. Design the event model for offline writes and idempotent sync in M2, not M4.
- **Privacy:** baby data is sensitive. Decide hosting region and retention policy before launch. Current host is Hostinger shared hosting; check it is adequate for a global launch.
- **Competitor pricing data is unreliable.** Verify in the stores before committing to price points.
- **Localisation:** every new screen from M1 on must be translatable (no hard-coded text). Outfit has no Chinese glyphs, and a Chinese UI is not the same as launching in mainland China; see risks in [docs/i18n.md](docs/i18n.md).
- **AI (M8):** baby data leaving our servers for an AI provider is a privacy and trust risk. Opt-in only, no training on user data, and decide before building whether the summary is worth that.
- **Family moments (M7):** notification fatigue would undo the feature; every moment is opt-in per family member, batched and quiet-hours aware. Audio of a child is personal data: keep recordings on the device by default and cover shared ones in the privacy review.
- **Live Activities:** iOS limits how often they update and ends them after 8 hours (12 on the lock screen), so long night sleep timers need a fallback.
