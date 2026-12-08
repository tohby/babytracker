# Nappa Board

<!--
Kanban board for the holooooo.markdown-kanban VS Code extension.
Right-click this file → "Kanban" (or Cmd+Shift+P → "Open Kanban Board") to
get a drag-and-drop board with two-way sync back to this file.

FORMAT RULES (the extension only parses tasks that follow these exactly):
  ## Column name              → a kanban column (Todo / In Progress / Blocked / Done)
  ### Task name               → a task card in the column it sits under
  indented "- attr: value"    → task attributes (all optional)

Supported attributes:
  - due: YYYY-MM-DD
  - tags: [tag1, tag2]        → use for milestone + owner, e.g. [M2, @tobi]
  - priority: high | medium | low
  - workload: Easy | Normal | Hard | Extreme
  - steps:                    → sub-checklist, each as "- [ ] step" / "- [x] step"
  - a ```md fenced block      → free-form task description

Moving a card = moving its "### Task" block (and its indented attributes)
under a different "## Column". The extension does this on drag; you or Claude
do it by editing the file. Both edit the same file, so they stay in sync.
-->

## Todo

### Figma: design the six screens built without a frame

  - tags: [M4, @tobi]
  - priority: medium
  - workload: Normal
  - steps:
    - [x] Reconnect Figma in Claude Code (claude.ai Figma connector or the Figma plugin sign-in)
    - [x] Join with code sheet (family/join.tsx): V2-G05, `Sheet content/Join with code`
    - [x] Twins sheet: unlink twins (family/twins.tsx): V2-G08, `Sheet content/Twins`
    - [x] Invite accept screen, one or several babies (invite/[code].tsx): V2-G07
    - [x] Pumping timer (log/pumping-timer.tsx): V2-D12b
    - [x] Password: change (settings/password.tsx): V2-H03
    - [x] Security & sign-in settings (settings/security.tsx): V2-H02, new `Icon/face-id`
    - [x] For each: link the frame in the file and remove it from AWAITING_DESIGN in screens-figma.test.ts
    - [ ] Compare each with the simulator and note any differences in the doc comment
    - [ ] Dark A versions of the six frames
    - [ ] Extra states if wanted: invite errors, Set a password / email-code step, triplets "Who to unlink"
    ```md
    Added 2026-12-05 with the design-first rule (CLAUDE.md). Light frames designed 2026-12-07 from the current code, on V2 Family & Settings (new section "G · Joining & twins", H section) and V2 Today & Logging (D · More log types), using Components page parts and Spacing variables. AWAITING_DESIGN is now empty.
    ```

### Upgrade to the paid Apple Developer Program (Individual)

  - tags: [M2, @tobi]
  - priority: medium
  - workload: Easy
    ```md
    Today: free Apple ID (Personal Team). Installs by cable only, expire after 7 days, no push, no Sign in with Apple, no TestFlight. Upgrade once the Apple-independent work is built. Unblocks: iOS silent push and notifications, Live Activity push updates, Sign in with Apple (.p8 key, Team ID), universal links for invites, TestFlight for testers. Decided 2026-12-04.
    ```

### Real-time partner updates with silent push

  - tags: [M4, @tobi]
  - priority: high
  - workload: Hard
  - steps:
    - [ ] Store Expo push tokens per device
    - [ ] Send a silent push to other members when a change is saved (in the request; no queue workers on shared hosting)
    - [ ] App runs catch-up sync when woken; keep 30-second polling as the fallback
    - [ ] Test on Android first (free Firebase project); iOS needs the paid Apple account
    - [ ] Keep it light: at most one push per baby per minute, only to other members' phones, skip phones with the app open, empty payload (no baby data)
    ```md
    Partner updates arrive only by 30-second polling while the app is open. Chosen over Reverb/WebSockets (2026-12-03). Also lets widgets refresh with the app closed (M6). Needs the dev build.
    ```

### Sync running timers so a partner sees them

  - tags: [M4, @tobi]
  - priority: high
  - workload: Hard
  - steps:
    - [x] A running timer is an event with a `timer` payload (pause and side state) and no end, synced through the outbox, PUT and change feed; stopping fills in the end on the same event (2026-12-08)
    - [x] Partners see it on Today and in the timer bar, and anyone who can log can pause, switch side or stop it
    - [x] Stop wins on the API: a late pause or side switch for an entry that has ended is answered with the finished entry (Pest)
    - [x] Timers saved the old phone-only way move into synced events on first load
    - [x] Unit tests: `data/__tests__/log-timers.test.ts`
    - [ ] Two-device check in the simulator or on phones: start on one, see it on the other within 30s, stop from the other
    - [ ] Figma: a read-only timer card for viewers (family) without Pause/Stop; today a viewer's tap is refused by the server and undone
    ```md
    Also needed for a partner's Live Activity (v1.1). Two phones starting a timer for the same baby offline: the newest shows, the other appears once that one is stopped. Running timers are left out of exports, Timeline and totals until they stop.
    ```

### Multi-device sync: conflict handling and loss-proof tests

  - tags: [M4, @tobi]
  - priority: high
  - workload: Extreme
    ```md
    Two phones logging the same baby at once: no lost or duplicated entries, deletes stay deleted. Needs the dev build.
    ```

### Verify invites in production

  - tags: [M4, @tobi]
  - priority: high
  - workload: Easy
  - steps:
    - [ ] Confirm the baby_invites migration ran on production
    - [ ] Send a real invite email and accept it on a second phone
    ```md
    v0.7.0 deployed 2026-12-01; the production table and email delivery are unchecked.
    ```

### Settings: date format

  - tags: [M1, @tobi]
  - priority: low
  - workload: Easy
    ```md
    Split from the units card. Not required to close M1.
    ```

### Source and document public wake-window ranges by age

  - tags: [M5, @tobi]
  - priority: high
  - workload: Normal
    ```md
    Ranges are cited only in a comment in lib/onboarding/age.ts; move to a doc in the repo. Start at 2 months. Below 6 months, show sleepy-cue guidance alongside.
    ```

### Decide pricing model (free plus one-time vs subscription)

  - tags: [M6, @tobi]
  - priority: high
  - workload: Easy
    ```md
    Verify current competitor prices in the stores first. Decision shapes the paywall and the "your data stays free" promise.
    ```

### Paywall screen and purchase flow

  - tags: [M6, @tobi]
  - priority: medium
  - workload: Hard
    ```md
    Figma: 05b Paywall v2.
    ```

### Opt-in reminders and push notifications

  - tags: [M6, @tobi]
  - priority: medium
  - workload: Hard

### Figma: widgets, Live Activity and Dynamic Island designs

  - tags: [v1.1, @tobi, needs-design]
  - priority: medium
  - workload: Normal
  - steps:
    - [ ] Home screen widgets: small and medium (time since, next nap, quick-log)
    - [ ] Lock screen widgets: circular, rectangular and inline
    - [ ] Live Activity lock screen banner for a running sleep or nursing timer
    - [ ] Dynamic Island compact, expanded and minimal views
    - [ ] Light, dark and long German variants
    ```md
    Discussed 2026-11-22. Design before building; widgets stay free. Draft designs already exist on the Figma pages "V2 · Home Screen Widgets" (382:3103) and "V2 · Dynamic Island & Live Activities" (393:44); review them against this list.
    ```

### Home screen and lock screen widgets

  - tags: [v1.1, @tobi]
  - priority: medium
  - workload: Hard
    ```md
    Build with expo-widgets (development builds only). Strings from en resources. Needs the Figma card above. Refresh when the app is closed needs silent push (M4).
    ```

### Live Activity and Dynamic Island for running timers

  - tags: [v1.1, @tobi]
  - priority: medium
  - workload: Hard
  - steps:
    - [ ] Check Expo docs: expo-widgets vs expo-live-activity vs a local Swift module
    - [ ] Start, update and end the activity from the sleep and nursing timers
    - [ ] Stop and switch-side actions from the lock screen and Dynamic Island
    - [ ] Fallback when iOS ends the activity after 8 hours (long night sleep)
    ```md
    Proposed 2026-11-22. iPhone 14 Pro and later for Dynamic Island; lock screen banner works on all iOS 16.1+ phones. Needs M2 timers verified on a device first.
    ```

### Family moments: the family role and the free-plan rule

  - tags: [M7, @tobi]
  - priority: medium
  - workload: Easy
  - steps:
    - [x] Family members don't count against the free plan's one partner (decided 2026-12-05)
    - [x] Name the role: "family" in the app and Figma (decided 2026-12-05)
    - [x] Merge the read-only viewer role into family (decided 2026-12-05)
    - [ ] Rename viewer to family in the app and invite flow; keep accepting `viewer` from the API, or migrate it, so older app versions keep working
    - [ ] Decide what the owner can hide from family (per log type)
    - [ ] Update AGENTS.md free vs paid table
    ```md
    Decided 2026-12-05: following is free; voice notes and lullabies are Plus; family can choose asleep/awake, feeds, a daily recap, and firsts and highlights.
    ```

### Family moments: small delights (haptics, mascot, opt-in sounds)

  - tags: [M7, @tobi]
  - priority: low
  - workload: Normal
  - steps:
    - [ ] Figma: the delight moments (onboarding done, first log, nap saved, a first, weekly recap)
    - [ ] Haptics and mascot animation for each moment
    - [ ] Sound player that respects the silent switch, never plays during a sleep timer or the quiet-night window
    - [ ] Settings: sounds on/off and quiet-night window
    - [ ] Record your own baby's giggle or coo (stored on the device), stock sounds as fallback
    - [ ] Commission or license a small stock sound set
    ```md
    Decided 2026-12-05: own-baby recordings with a stock fallback. Widgets and the Dynamic Island cannot play sound; use the mascot and a haptic there.
    ```

### Family moments: follow from afar (moments, recap, quiet hours)

  - tags: [M7, @tobi]
  - priority: medium
  - workload: Extreme
  - steps:
    - [ ] Figma: family invite, moment preferences, recap notification, owner sharing controls
    - [ ] API: family role, per-member moment preferences, owner's shared log types
    - [ ] API: on event save, queue notifications by preference, quiet hours (the family member's time zone), rate limits
    - [ ] Daily recap job at the family member's chosen time; held-back moments go into it
    - [ ] Firsts and highlights detection (first solids, growth entries, long naps, weekly milestones)
    - [ ] Notification text in api/lang, in the family member's locale
    - [ ] App: family view and notification settings
    - [ ] Family Live Activity for a running nap (push-driven)
    - [ ] Tests: preferences, quiet hours across time zones, batching
    ```md
    Free. Depends on push (M4/M6) and Live Activities (M6), and the paid Apple membership for APNs.
    ```

### Family moments: love notes (reactions, voice notes, lullabies)

  - tags: [M7, @tobi]
  - priority: low
  - workload: Hard
  - steps:
    - [ ] Reactions from family, shown softly on the parent's Timeline (free)
    - [ ] Record and send a voice note or lullaby (Plus)
    - [ ] Play a chosen lullaby when starting the bedtime timer
    - [ ] Storage, retention and deletion of recordings; cover in the privacy review
    ```md
    Decided 2026-12-05: reactions free, recordings Plus.
    ```

### AI: decide whether to add an assistant, and how

  - tags: [M8, @tobi]
  - priority: low
  - workload: Normal
    ```md
    After launch. Ideas: weekly summary of logs, questions answered from the baby's data, via the Claude API called from Laravel. Decide opt-in consent, provider data terms (no training), medical-claim wording, cost per user and whether it is Plus-only. Not in the MVP (AGENTS.md).
    ```

### Data export and account deletion

  - tags: [M6, @tobi]
  - priority: high
  - workload: Normal
    ```md
    Partly built: account deletion (email code, API and screen) and CSV/JSON export via the share sheet. Left: PDF export, deletion must revoke the Apple token once social sign-in exists, and confirm deletion removes events and avatars.
    ```

### Privacy policy, GDPR and children's-data review, hosting region decision

  - tags: [M6, @tobi]
  - priority: high
  - workload: Normal
  - steps:
    - [x] /privacy, /terms and /support pages on the API (lang/en/legal/*.md; emails link to them by default; 2026-12-07)
    - [ ] Set NAPPA_CONTACT_EMAIL on production (falls back to MAIL_FROM_ADDRESS)
    - [ ] Legal review of the drafts: governing law, backups, email provider named, hosting region
    - [x] Link Terms and Privacy from sign-up and Settings › Privacy / About & support in the app (2026-12-07; not simulator-checked)

### Add first extra languages (fr, de, es, then zh-Hans)

  - tags: [v1.1, @tobi]
  - priority: medium
  - workload: Hard
    ```md
    docs/i18n.md Phase 3. Native-speaker review incl. medical-claim and paywall wording. Add i18n:check CI script, localise app.json metadata, store listings, privacy policy. Settle Chinese font fallback first.
    ```

### Figma: long-German and Chinese variants of Home, a log sheet and paywall

  - tags: [M2, @tobi]
  - priority: low
  - workload: Normal
    ```md
    Catch truncation before it is built.
    ```

### Crash reporting and store listing assets

  - tags: [M6, @tobi]
  - priority: medium
  - workload: Normal

## In Progress

### Invites for several babies (pick babies on the invite)

  - tags: [M4, @tobi]
  - priority: high
  - workload: Hard
  - steps:
    - [x] API: an invite carries a list of babies (baby_invite_baby); accepting joins all of them with the same role
    - [x] Accepting lifts viewer to caregiver when the invite gives caregiver, never lowers
    - [x] Invite sheet: checklist of babies, twins ticked together by default
    - [x] Accept screen names every baby; twins open in Both mode
    - [x] Add a baby: "Share with the people on {{name}}'s logs" switch, on by default
    - [x] Remove someone from the whole family; the confirm lists the babies they lose (leaving works the same)
    - [x] Invite email names every baby
    - [x] Simulator check 2026-12-04 (invite twins by email, accept as the partner, remove dialog, share switch)
    - [ ] Free plan's one-partner limit counts people, not invites per baby (the limit itself isn't built yet)
    - [ ] Device check
    ```md
    Decided 2026-12-04: pick babies on the invite. Older app versions keep working: they send no baby_ids and read `baby`/`data`. 17 API tests in FamilyInviteTest.
    ```

### Multiple children and twins, trend comparison

  - tags: [M4, @tobi]
  - priority: medium
  - workload: Hard
  - steps:
    - [x] Add a baby sheet (no longer goes through onboarding, which overwrote the first baby)
    - [x] Switch babies from Today and the child switcher
    - [x] Twins: twin_group on babies, link on create (API + tests)
    - [x] Show both twins together: per-twin nap slots and "Since last · both" tiles
    - [x] Log one entry for both twins (feed, nappy, solids, activity, nap)
    - [x] A running timer per baby, timer bar names the baby
    - [x] Simulator check 2026-12-04 (switcher, Both, nappy for both, two nap timers, add baby)
    - [ ] Device check
    - [x] Unlink twins: Family tab → Twins sheet, DELETE /v1/babies/{baby}/twin (simulator-checked 2026-12-04)
    - [ ] Link two existing babies as twins (only possible when adding a baby today)
    - [x] Timeline in Both mode: one merged list, coloured initial per row, All / each twin filter chips, an entry logged for both shown once ("Tobi and Kemi"), a day strip per twin (simulator-checked 2026-12-04)
    - [ ] Tapping a merged Timeline row opens the first twin's copy; editing or deleting there changes only that twin's entry
    - [x] Trend comparison (Figma M4-16 `95:5410`): Insights in Both mode, free. Day table and Week grouped bars for sleep per day, nap length, feeds per day, nappies per day (lib/twins-compare.ts, 9 tests; simulator-checked 2026-12-04)
    - [x] Comparison wording: mention a difference only after 3+ days of logs for both and a gap of 15+ min or 15%+; neutral words, always "twins often differ, this is normal"
    - [ ] Comparison: Month range
    - [ ] Comparison with real data: check against a week of real twin logs on a device
    ```md
    Built 2026-12-04 (v0.8.0). A second baby is free (decided 2026-12-04). Decided 2026-12-04: merged Timeline, free comparison with sleep, naps, feeds and nappies. Invites: see the multi-baby invites card.
    ```

### Native dev build: eas.json, Android package, EAS login

  - tags: [M2, @tobi]
  - priority: high
  - workload: Normal
  - steps:
    - [x] Pick the Android package name and set it in app.json (com.madebyidia.nappa, 2026-12-07)
    - [x] Add eas.json (development, development-simulator, preview APK, production; remote versions; expo-dev-client installed)
    - [x] Renew the expired EAS login (logged in as tadeyinka, checked 2026-12-07)
    - [x] Link the EAS project (projectId c10a4968, 2026-12-07)
    - [ ] Build and install a development build on an iPhone (free Personal Team, re-install every 7 days) and an Android phone
    ```md
    Unblocks device checks for M1, M2 and M3, real Face ID and fingerprint, widgets and Live Activities, and half of Apple/Google sign-in. Do first.
    ```

### i18n foundation: i18next, expo-localization, en resources, format helpers

  - tags: [M1, @tobi]
  - priority: high
  - workload: Normal
  - steps:
    - [x] Install i18next, react-i18next, expo-localization; plugin supportedLocales ["en"]
    - [x] src/i18n (instance, typed keys, AppState re-read for Android) and lib/format.ts
    - [ ] Check the dev log `[i18n] ... Intl support` on a real iOS and Android device
    ```md
    Do before login/onboarding screens. Plan in docs/i18n.md Phase 0: install with `npx expo install`, add `expo-localization` plugin (supportedLocales ["en"]), create src/i18n and src/lib/format.ts, verify Intl (PluralRules, DateTimeFormat, NumberFormat, RelativeTimeFormat) on a device.
    ```

### Extract Home strings to en resources; make data/home.ts raw values

  - tags: [M1, @tobi]
  - priority: high
  - workload: Normal
  - steps:
    - [x] common.json + home.json; Home, header, nav, tiles use t()
    - [x] data/home.ts holds ISO timestamps, ms, ml and enums; useNow keeps times live
    - [ ] Check Home on a device (feed-due card shrinks "~3:10 pm" to fit)
    ```md
    Replace pre-formatted sample strings ('2h 10m', 'Window until 2:10 pm') with timestamps/ms/ml formatted at render. Greeting uses t().
    ```

### Verify onboarding and quick unlock on devices

  - tags: [M1, @tobi]
  - priority: high
  - workload: Hard
  - steps:
    - [x] iOS simulator intro, wrong and valid email codes, PIN mismatch, cold lock, setup and Today
    - [x] iOS simulator 60-second background lock, five-try lockout across restart, and email recovery
    - [ ] iOS and Android native builds including physical Face ID and fingerprint
    - [ ] Email OTP autofill and expired-code UI on a physical device
    - [ ] Biometric denial and enrolment changes on a physical device
    - [ ] Compare A01–D10 and long German layouts with the Nov 21 Figma page

### Verify M2 logging and sync on devices

  - tags: [M2, @tobi]
  - priority: high
  - workload: Hard
  - steps:
    - [ ] Development build run: create, edit, delete, backdate, timer completion, reopen
    - [ ] Offline retry: log in airplane mode, reconnect, no duplicates
    - [ ] Two-device catch-up: delete and edit reach the other phone and stay deleted
    - [ ] Write native SQLite tests: migration, persistence, account isolation
    - [ ] Run the API suite against MySQL (production database)
    - [ ] Confirm logs from a second account on the same phone stay separate
    ```md
    Acceptance for M2: a parent runs a full day with no sample data. Plan: docs/superpowers/plans/2026-11-19-m2-logging-sync.md task 3.
    ```

### M3 screens: Timeline, Insights, Growth and extra log types

  - tags: [M3, @tobi]
  - priority: high
  - workload: Hard
  - steps:
    - [x] Timeline tab and day view
    - [x] Insights tab: day totals, trends, stat cards
    - [x] Pumping, solids, medicine, growth, activity log screens
    - [ ] Check summaries and charts against a week of real logs on a device
    - [ ] Confirm every new type round-trips through the events API payload rule
    - [ ] Long-German layout check of Timeline and Insights
    ```md
    UI exists on local events (timeline, insights, growth, pumping, solids, medicine, growth, activity logs). Replaces the three M3 Todo cards.
    ```

### Nap prediction engine v1 (client) and explanation screens

  - tags: [M5, @tobi]
  - priority: high
  - workload: Extreme
  - steps:
    - [x] Age-based window and median personalisation; none under 8 weeks
    - [x] Why this time and sources screens
    - [x] Local nap reminder via scheduleReminder
    - [x] Unit tests for prediction.ts (23 tests, run in 4 time zones; 2026-12-04)
    - [ ] Decide what happens when the predicted window is long past (no logs for a day): today it shows "Nap time now"
    - [ ] Custom wake windows
    - [ ] Wake-window report
    - [ ] Wire notification toggles to scheduling and cancel stale reminders
    ```md
    lib/prediction.ts, next-nap, next-nap-why and next-nap-sources exist. Replaces the Wake-window engine and "Why this time" Todo cards for v1.
    ```

## Blocked

### Sign in with Apple and Google (app + API)

  - tags: [M2, @tobi]
  - priority: medium
  - workload: Hard
  - steps:
    - [x] iOS bundle ID com.madebyidia.nappa set
    - [x] Pick Android package; set in app.json; add eas.json
    - [ ] Apple: confirm Developer Program, enable Sign in with Apple, create .p8 key (Team ID, Key ID)
    - [ ] Google Cloud: consent screen + iOS, Android (SHA-1), Web client IDs
    - [ ] API: POST /api/v1/auth/{apple|google}, verify ID token, social_accounts table, link by verified email only
    - [ ] App: expo-apple-authentication (iOS only) and @react-native-google-signin/google-signin
    ```md
    **Blocked** on the paid Apple Developer Program (see card), Apple .p8 / Team ID, Google client IDs, Android package and eas.json, not on code. Apple sends name/email only on first sign-in: send them to the API then. Account deletion must revoke the Apple token (needs the .p8). Moved from M1 to M2 on 2026-11-21 so it no longer gates M1.
    ```

## Done

### API locale support: Accept-Language, users.locale, localised mail

  - tags: [M1, @tobi]
  - steps:
    - [x] users.locale column, set on register
    - [x] API errors return codes, not sentences
    - [x] SetLocale middleware (API and web) reads Accept-Language; app sends the device languages on every request
    - [x] Signed-in API calls keep users.locale in step with the device (browser visits don't)
    - [x] Locales::resolve matches tags to config('nappa.locales'): en-GB to en, fr-CA to fr, zh-TW to zh-Hant
    - [x] User implements HasLocalePreference; every email uses the recipient's language; invites use the invitee's, else the inviter's
    ```md
    Built 2026-12-04 (LocaleTest, accept-language.test). Push text will follow the recipient automatically once visible pushes exist (User::preferredLocale). Adding a language = a lang/<code> folder plus the code in config/nappa.php locales.
    ```

### Caregiver invites by email or link, accept flow and viewer role (v0.7.0)

  - tags: [M4, @tobi]
    ```md
    69b095f. baby_invites (single-use codes, 7 days, caregiver or viewer), resend, cancel, members, remove, leave; /invite/{code} page; Family tab, invite sheet, join and accept screens; viewers can't log or edit. Simulator-verified against the local API; deployed 2026-12-01.
    ```

### Password set, change and sign-in; lock-screen method choice (v0.6.0)

  - tags: [M2, @tobi]
    ```md
    POST /v1/me/password-code and PUT /v1/me/password; settings/password.tsx; lock screen offers Password, PIN or Face ID. Deployed 2026-11-25. Password change not tested end to end on a device.
    ```

### Security & Sign-In settings: change PIN, biometrics, auto-lock (v0.6.0)

  - tags: [M2, @tobi]
    ```md
    Replaces the "Quick unlock settings need design" card. settings/security.tsx: change PIN, biometrics toggle, auto-lock timing, lock on exit. Deployed 2026-11-25. Not checked on a device.
    ```

### Settings: units (ml/oz, kg/lb) and diaper/nappy wording

  - tags: [M1, @tobi]
    ```md
    Built 2026-11-19 in settings/language.tsx via useFormatPrefs; used by Feed, Growth, Today, Insights and entry screens. Date format setting not built (separate Todo card).
    ```

### Replace sample next-nap data on Home with the engine

  - tags: [M5, @tobi]
    ```md
    Home uses useNapPrediction (lib/prediction.ts). The sample rhythm in data/home.ts is only the age-based fallback.
    ```

### Drive Home tiles from real events (last feed, awake for, last nappy, sleep today)

  - tags: [M2, @tobi]
    ```md
    Today reads useBabyEvents; first-day empty state, feed-due card and 7-day average.
    ```

### Offline-first local store and sync queue in the app

  - tags: [M2, @tobi]
    ```md
    expo-sqlite with account-scoped tables, outbox, 30s polling and foreground catch-up, AsyncStorage migration. Native SQLite tests still to write (see verify card).
    ```

### Edit, delete and backdate entries

  - tags: [M2, @tobi]
    ```md
    entry/[id] and entry/edit; deletes are tombstones that sync.
    ```

### Live sleep timer and nursing timer (left/right side)

  - tags: [M2, @tobi]
    ```md
    Pause, resume, switch side and stop in the log store; pumping timer too. Running timers are device-local until stopped.
    ```

### Quick-log buttons for sleep, feed and diaper

  - tags: [M2, @tobi]
    ```md
    Log index plus feed, nappy, nap, nursing, pumping, solids, medicine, growth and activity screens. Not device-verified.
    ```

### Events table and API (type, start, end, payload, client id)

  - tags: [M2, @tobi]
    ```md
    Idempotent PUT keyed by client UUID with mutation receipts, soft deletes, per-baby change numbers and a paginated catch-up feed. 175 API tests pass on SQLite (MySQL not run).
    ```

### Wire Home header and greeting to the API

  - tags: [M1, @tobi]
    ```md
    Today uses the current baby and account name from the API with a time-of-day greeting.
    ```

### Intro screens

  - tags: [M1, @tobi]
    ```md
    Sleeping, Feeding and Happy with Continue, Skip and Log in. [Figma A01–A03](https://www.figma.com/design/uRRG0z2UlrjjeuCzmTUE4G?node-id=429-4)
    ```

### Email-code sign-in and create account

  - tags: [M1, @tobi]
    ```md
    Six-digit code input, paste and autofill. API error codes drive wrong-code, expiry and email-in-use states. [Figma C01–C06](https://www.figma.com/design/uRRG0z2UlrjjeuCzmTUE4G?node-id=429-137)
    ```

### Baby setup and first prediction

  - tags: [M1, @tobi]
    ```md
    Five steps. B03–B05 can be skipped. B06 leads to Today. [Figma B01–B06](https://www.figma.com/design/uRRG0z2UlrjjeuCzmTUE4G?node-id=429-32)
    ```

### Create and confirm a device PIN

  - tags: [M1, @tobi]
    ```md
    Four digits, salted hash in SecureStore, and a confirmation mismatch state. [Figma D02–D04](https://www.figma.com/design/uRRG0z2UlrjjeuCzmTUE4G?node-id=429-254)
    ```

### Choose quick unlock and enable biometrics

  - tags: [M1, @tobi]
    ```md
    Offer enrolled biometrics with a backup PIN and platform-specific labels. [Figma D01, D05–D06](https://www.figma.com/design/uRRG0z2UlrjjeuCzmTUE4G?node-id=429-238)
    ```

### Root unlock gate and repeated lockout

  - tags: [M1, @tobi]
    ```md
    Cold start and 60-second background lock. A persisted failure counter controls escalating pauses. [Figma D07–D09](https://www.figma.com/design/uRRG0z2UlrjjeuCzmTUE4G?node-id=429-334)
    ```

### Recover a forgotten PIN with an email code

  - tags: [M1, @tobi]
    ```md
    Verify the same email account and require a new PIN before unlocking. [Figma D07–D09, C01–C04](https://www.figma.com/design/uRRG0z2UlrjjeuCzmTUE4G?node-id=429-334)
    ```

### Biometrics unavailable state

  - tags: [M1, @tobi]
    ```md
    System Settings or PIN fallback when biometrics are denied or no longer enrolled. [Figma D10](https://www.figma.com/design/uRRG0z2UlrjjeuCzmTUE4G?node-id=429-382)
    ```

### Import onboarding tokens and 3D mascot assets

  - tags: [M1, @tobi]
    ```md
    Four brand tokens and selected state aligned. Nine Figma poses exported at 1×, 2× and 3×. [Figma Nov 21 exploration and Mascot asset library](https://www.figma.com/design/uRRG0z2UlrjjeuCzmTUE4G?node-id=429-2)
    ```

### Add a 12 step to Spacing in theme.ts and drop the 2px step

  - tags: [M1, @tobi]
  - priority: low
  - workload: Easy
  - due: 2026-11-17
    ```md
    Spacing now uses the Figma token names and values (xs 4, sm 8, md 12, lg 16, page 20, xl 24, 2xl 32, 3xl 48), the same as --spacing-* in global.css. The 2px and 64px steps are gone; only Expo starter files used them.
    ```

### Auth API: register, login, logout, token (Sanctum)

  - tags: [M1, @tobi]
  - priority: high
  - workload: Normal
  - due: 2026-11-15
    ```md
    /api/v1/auth/register|login|logout and /api/v1/me. One Sanctum token per device. Errors are codes ({"code":"validation_failed","errors":{"email":["unique"]}}), handled in app/Http/Api/ApiErrors.php. Login throttled (api-auth limiter). No email verification mail sent yet.
    ```

### Babies table and API (name, birth date, timezone)

  - tags: [M1, @tobi]
  - priority: high
  - workload: Normal
  - due: 2026-11-15
    ```md
    Design for multiple babies per account from the start (twins).
    Done: ULID ids, baby_user pivot with owner/caregiver role (ready for M4), soft deletes, /api/v1/babies CRUD, BabyPolicy (strangers get 404, only owner deletes).
    ```

### Commit the Home UI, theme and Uniwind work

  - tags: [M1, @tobi]
  - priority: high
  - workload: Easy
  - due: 2026-11-15

### Hostinger deploy pipeline with SSH auto-deploy

  - tags: [M0, @tobi]
  - due: 2026-11-13

### Add /api/ping and API client in the app

  - tags: [M0, @tobi]
  - due: 2026-11-13

### Rename app to Nappa

  - tags: [M0, @tobi]
  - due: 2026-11-14

### Competitor research: Huckleberry teardown and landscape

  - tags: [M0, @tobi]
  - due: 2026-11-15

### Figma designs: screens, paywall, login, onboarding

  - tags: [M0, @tobi]
  - due: 2026-11-14

### Home screen UI on sample data

  - tags: [M0, @tobi]
  - due: 2026-11-14
    ```md
    Committed in 023c469.
    ```

