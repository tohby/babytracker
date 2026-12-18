# Test run · 2026-12-08 · iOS full pass

Device: iPhone ______ · iOS ______ · Build ______ · Commit ______ · Tester: Tobi

Scope: every feature built so far (first full on-device pass). How to run and
fill this in: [qa/README.md](../README.md).

Extra setup for this run: a second test account (`you+nappa2@…`) on a second
phone or install for Sessions I and J; Face ID set up for Session B. K-14
deletes an account, so only run it on a throwaway account, and do it last.
Larger Text only in Session L.

---

## Session 0 — Setup and build check

### S0-01 · Record what you're testing · P1
**Steps**
1. Open Nappa › Settings (gear on Today) and scroll to the bottom.
2. Note the version number.
3. On the Mac, run `git log -1 --oneline` in the repo and note the commit.

**Expected:** Version shows. You know which commit the phone build came from.
Note: the newest commit (`684a01b`, running timers sync to partners) is only on
the phone if you rebuilt after it.

Result:
Notes: Version ____ · Commit ____ · Build installed on ____ (Personal Team builds expire after 7 days)
Ideas:

### S0-02 · Fresh install · P1
**Steps**
1. Export any data you want to keep (Settings › Export your data).
2. Delete Nappa from the phone, reinstall the build.

**Expected:** App opens to the intro screens, no old data, no crash.

Result:
Notes:
Ideas:

---

## Session A — First launch, sign-up and onboarding

### A-01 · Intro carousel · P2
**Steps**
1. Launch the fresh install. Swipe through the 3 intro cards (next nap, one-tap
   logging, family).
2. Go back one card, then tap **Skip**.

**Expected:** Cards swipe smoothly, text fits, Skip/Get started work, "Already
have an account? Log in" is visible.

Result:
Notes:
Ideas:

### A-02 · Create account with email code · P1
**Steps**
1. Tap **Get started** › enter `you+nappa1@…` › **Continue with email**.
2. Check the inbox. Note how long the email took to arrive.
3. Type the 6-digit code.

**Expected:** "Check your email" screen names your address. Email arrives in
under a minute and isn't in Spam. Code is accepted, you move on to the PIN or
onboarding step. Code autofill from Mail may appear above the keyboard (bonus).

Result:
Notes: Email arrived after ____ s · Folder: Inbox / Spam / Promotions
Ideas:

### A-03 · Wrong code · P1
**Steps**
1. Sign up/in with another test email. On the code screen enter `000000`.

**Expected:** "That code didn't match. Use the newest email and try again." You
can try again; the app doesn't lock you out after one mistake.

Result:
Notes:
Ideas:

### A-04 · Resend code and use the old one · P2
**Steps**
1. On the code screen wait for the "Resend code in …" countdown, then tap
   **Resend code**.
2. Enter the code from the **first** email.
3. Then enter the code from the **second** email.

**Expected:** Countdown ticks down then turns into a button. Note whether the
old code still works (either is OK, but write down which). New code works.

Result:
Notes: Old code worked? Y / N
Ideas:

### A-05 · Expired code · P3
**Steps**
1. Request a code, wait 11 minutes, enter it.

**Expected:** "This code has expired…" and a fresh code is offered/sent.

Result:
Notes:
Ideas:

### A-06 · Email already in use · P2
**Steps**
1. Sign out (or use a second install), go to **Create an account**, enter the
   email from A-02.

**Expected:** "There's already an account with this email." with a **Log in
instead** link that takes you to sign-in with the email filled in.

Result:
Notes:
Ideas:

### A-07 · Terms and Privacy links on sign-up · P2
**Steps**
1. On Create account, tap **Terms**, close, then tap **Privacy Policy**.

**Expected:** Each opens the right page (in-app browser or Safari) and you can
get back to the app without losing what you typed.

Result:
Notes:
Ideas:

### A-08 · Onboarding: about your baby · P1
**Steps**
1. Enter a first name (try a long one first, e.g. `Maximiliana-Josephine`, then
   change it to a normal name).
2. Pick a birthday about **5 months ago**.
3. Tick "I'm … parent or legal guardian". Tap **Continue**.

**Expected:** Long name doesn't break the layout. Continue stays disabled until
name, birthday and the guardian box are set. Birthday picker can't pick a future
date (note if it can).

Result:
Notes:
Ideas:

### A-09 · Onboarding: feeding, last wake, carers, reminders · P1
**Steps**
1. Feeding: pick **A bit of both**. Check the units line shows your region.
2. Last wake: pick **1 hour ago**.
3. Carers: pick **Partner**.
4. Reminders: turn on **Nap reminders** › **Allow reminders** › allow the iOS
   permission prompt.

**Expected:** Step counter (e.g. 2 / 5) is right on every step. Back works and
keeps your choices. Carers step says nothing is sent yet. iOS permission prompt
appears once.

Result:
Notes:
Ideas:

### A-10 · First prediction · P1
**Steps**
1. Read the "You're all set" screen. Tap **How predictions work**, go back.
2. Tap **Go to Today**.

**Expected:** Next nap range is roughly 1.5–2.5 h after the wake time you gave
(5-month-old). The time on Today matches this screen.

Result:
Notes: Predicted ____ – ____
Ideas:

### A-11 · Baby under 8 weeks · P2
**Steps**
1. Later (Session I, Add a baby) or with a fresh account, add a baby born
   **3 weeks ago**.

**Expected:** No clock prediction. Today shows "Under 8 weeks · Follow the sleepy
cues" instead.

Result:
Notes:
Ideas:

### A-12 · Join with invite code from onboarding · P3
**Steps**
1. On the "Who are we looking after?" step, tap "Joining a partner's baby? Enter
   an invite code". Cancel.

**Expected:** Join sheet opens and closes without losing onboarding progress.
(Full join is tested in I-09.)

Result:
Notes:
Ideas:

---

## Session B — App lock: PIN, Face ID, lockout, recovery

### B-01 · Choose quick unlock and create PIN · P1
**Steps**
1. On "Open Nappa in a second", pick **Set up Face ID**.
2. Create a PIN `1357`, confirm with `1358`.
3. Tap **Start over**, create `1357` and confirm `1357`.
4. Allow Face ID when iOS asks.

**Expected:** Mismatch shows "Those PINs didn't match". Second try succeeds,
Face ID permission prompt appears once, you land on Today.

Result:
Notes:
Ideas:

### B-02 · Unlock after cold start · P1
**Steps**
1. Swipe Nappa away in the app switcher. Open it again.

**Expected:** Lock screen appears before any baby data is visible. Note whether
Face ID starts by itself or you choose a method (current design: you choose).
Face ID unlocks.

Result:
Notes: Face ID auto-started? Y / N
Ideas:

### B-03 · Background lock timing · P1
**Steps**
1. Check Settings › Security & Sign-In › Auto-Lock value.
2. Unlocked, go to the home screen for **less** than that time, come back.
3. Go away for **longer** than that time, come back.

**Expected:** Short trip: no lock. Long trip: lock screen. App switcher preview
never shows baby data while locked (note what it shows).

Result:
Notes: Auto-Lock was ____
Ideas:

### B-04 · Face ID fails, fall back to PIN · P1
**Steps**
1. On the lock screen start Face ID while covering your face (or looking away)
   until it fails.
2. Tap **Use PIN instead**, enter the PIN.

**Expected:** Clear fallback, no dead end, PIN unlocks.

Result:
Notes:
Ideas:

### B-05 · Wrong PIN and lockout · P1
**Steps**
1. On the PIN screen enter a wrong PIN 5 times. Read the message each time.
2. Force-quit and reopen during the pause.

**Expected:** Tries-left countdown ("3 tries left…", "1 try left…"). After the
limit: "Let's take a short pause" with a timer. The pause **survives** a
restart. "Use your email to get in now" is offered.

Result:
Notes:
Ideas:

### B-06 · Forgot PIN: email recovery · P1
**Steps**
1. On the PIN screen tap **Forgot your PIN?** › get the code by email › enter it.
2. Create a new PIN `2468`.
3. Lock and unlock with the new PIN; try the old PIN once.

**Expected:** Recovery works end to end. Old PIN rejected, new PIN works. A
note tells you to reconnect Face ID in Security if it was turned off.

Result:
Notes:
Ideas:

### B-07 · Face ID disabled for Nappa in iOS Settings · P2
**Steps**
1. iOS Settings › Nappa (or Face ID & Passcode › Other Apps) › turn Face ID off
   for Nappa.
2. Return to Nappa and trigger the lock.

**Expected:** "Face ID is turned off" with **Open Settings** and **Use PIN
instead**. No crash, no loop. Turn it back on afterwards.

Result:
Notes:
Ideas:

### B-08 · Security settings: change PIN · P1
**Steps**
1. Settings › Security & Sign-In › **Change PIN**. Enter current PIN, then a new
   one twice.

**Expected:** Asks for the current PIN first. New PIN works on the next lock.

Result:
Notes:
Ideas:

### B-09 · Security settings: Auto-Lock and Lock on App Exit · P2
**Steps**
1. Set Auto-Lock to **After 1 minute**. Note whether it asks for your PIN
   (it should when you give the app more time).
2. Turn on **Lock on App Exit**. Leave the app for 2 seconds, return.
3. Turn Lock on App Exit off again.

**Expected:** Relaxing the lock asks for the PIN. Lock on App Exit locks
straight away and Auto-Lock shows "Lock on App Exit is on."

Result:
Notes:
Ideas:

### B-10 · Turn biometrics off and on · P2
**Steps**
1. Security › Biometrics off (should ask for PIN). Lock, check only PIN is offered.
2. Turn it back on.

**Expected:** Toggle asks for PIN both ways; lock screen follows the setting.

Result:
Notes:
Ideas:

### B-11 · Switch account from the lock screen · P2
**Steps**
1. On the lock screen tap **Not you? / Switch account**. Read the dialog, tap
   **Cancel**.

**Expected:** Dialog explains PIN and Face ID will be forgotten on this phone.
Cancel keeps you on the lock screen. (Don't confirm yet; K-13 covers sign-out.)

Result:
Notes:
Ideas:

---

## Session C — Today screen

### C-01 · Empty Today · P1
**Steps**
1. On a new baby with no logs, look at Today top to bottom.

**Expected:** Greeting matches time of day, baby name and family name correct.
Next nap card shows an age-based prediction. Tiles show friendly empty states
("No feeds yet", "Log a nap", "None yet"). Sync label reads "Synced" or "Saved
on this phone".

Result:
Notes:
Ideas:

### C-02 · Tiles update after logging · P1
**Do this after logging a feed, a nap and a nappy in Session D.**
**Steps**
1. Return to Today.

**Expected:** Last feed shows type and amount, Awake for counts from the nap's
wake-up, Last nappy shows Wet/Dirty, Today so far shows sleep/feeds/nappies.
Times tick forward without reopening the app (watch for a minute).

Result:
Notes:
Ideas:

### C-03 · Feed due card · P2
**Steps**
1. After 2+ feeds logged a few hours apart, check the Feed due card.

**Expected:** "Feed due around …" with "Usually every …". Becomes "due now" once
overdue.

Result:
Notes:
Ideas:

### C-04 · Next nap card opens the prediction · P1
**Steps**
1. Tap the Next nap card. Then tap through **Why this time** and **Sources**.

**Expected:** Screens open and explain the window; back navigation works; no
placeholder or lorem text.

Result:
Notes:
Ideas:

---

## Session D — Logging

Do these in order with the baby from Session A. After each save, glance at the
toast/confirmation and at Today.

### D-01 · Quick log sheet · P1
**Steps**
1. Tap the **+** / Log tab. Look at "What happened?".
2. Type `bott` in the search field. Then type `xyz`.

**Expected:** Sheet opens fast, shows the main types and "More to log". Search
filters; `xyz` shows "Nothing matches "xyz"". Subtitle shows baby name and the
current time.

Result:
Notes:
Ideas:

### D-02 · Bottle feed · P1
**Steps**
1. Log › Feed › **Bottle**, 120 ml, Milk **Formula**, time **Now** › **Save feed**.

**Expected:** "Feed logged · <time>" confirmation; Last feed tile shows
"Bottle · 120 ml".

Result:
Notes:
Ideas:

### D-03 · Quick repeat: same bottle again · P2
**Steps**
1. Open Log again. Tap **Same bottle again**.

**Expected:** One tap logs 120 ml formula at the current time. Timeline shows
two bottle entries (not more).

Result:
Notes:
Ideas:

### D-04 · Backdated feed · P1
**Steps**
1. Log › Feed › Bottle 90 ml, change the time to **yesterday 22:00** › save.

**Expected:** Entry appears on **yesterday** in Timeline, not today. Today's
tiles are unaffected unless it's the most recent feed.

Result:
Notes:
Ideas:

### D-05 · Nursing timer (left/right) · P1
**Steps**
1. Log › Feed › **Nursing** › tap **Left side**. Wait ~1 min.
2. Tap **Right side**, wait ~1 min. **Pause**, wait 30 s, **Resume**.
3. **Stop & save**.

**Expected:** Only one side runs at a time, paused time isn't counted, saved
entry shows Left ~1m · Right ~1m. Next time it suggests "Start on the … side".

Result:
Notes:
Ideas:

### D-06 · Nap timer: start now · P1
**Steps**
1. Log › Nap › **Start now** (read the on time / early / late message).
2. Go to Today: the nap card and timer bar should show "<name> is napping".
3. Wait 2 min, open the timer › **She's awake**.

**Expected:** Timer runs, "Asleep for" tile appears, the saved sheet shows the
duration and compares to her average. Awake for restarts from the wake time.

Result:
Notes:
Ideas:

### D-07 · Past nap · P1
**Steps**
1. Log › Nap › **Add past nap**: fell asleep 10:00, woke up 09:30 (wrong order).
2. Fix to woke up 11:00 › **Save nap**.

**Expected:** Wrong order shows "Wake-up must be after she fell asleep". Fixed
nap saves and appears on the Timeline as Nap n.

Result:
Notes:
Ideas:

### D-08 · Nappy · P1
**Steps**
1. Log › Nappy › **Both**, note "slight rash" › **Save nappy**.

**Expected:** Saved; Last nappy tile shows "Wet and dirty"; note visible in the
entry detail.

Result:
Notes:
Ideas:

### D-09 · Pumping: timer and manual · P2
**Steps**
1. Log › Pumping › **Timer**, side **Both** › Start, wait 1 min, stop.
2. Log › Pumping › **Manual**, 80 ml, Left › save.

**Expected:** Both save with the right side and amount. Timer bar says
"Pumping" while running.

Result:
Notes:
Ideas:

### D-10 · Solids · P2
**Steps**
1. Log › Solids: pick **Avocado**, add a custom food `Pear`, How much **Some**,
   How did it go **Loved it** › save.

**Expected:** Custom food adds as a chip; entry shows foods, amount, reaction.

Result:
Notes:
Ideas:

### D-11 · Medicine · P2
**Steps**
1. Log › Medicine: name `Vitamin D drops`, dose `1 drop · 400 IU`. Leave
   "Remind me next time" off › save.
2. Repeat with the reminder **on**.

**Expected:** Saves. Note whether turning the reminder on does anything visible
(permission prompt, scheduled reminder, or nothing yet).

Result:
Notes:
Ideas:

### D-12 · Growth measurement · P2
**Steps**
1. Log › Growth: weight `abc` › save. Then weight `7.4`, length `67`, head empty
   › save.
2. Switch to **lb · in** and look at the values.

**Expected:** `abc` shows "Enter a number, like 7.4." Valid values save.
Unit switch converts or clearly changes the input unit (note which).

Result:
Notes:
Ideas:

### D-13 · Activity · P3
**Steps**
1. Log › Activity › **Tummy time**, 10 min › save.

**Expected:** Saved and shown on the Timeline with its duration.

Result:
Notes:
Ideas:

### D-14 · Keyboard and long text in note fields · P2
**Steps**
1. In any sheet with a note, type a 3-line note. Check the Save button.

**Expected:** Keyboard never hides the field you're typing in or the Save button.

Result:
Notes:
Ideas:

---

## Session E — Timers under stress

### E-01 · Timer survives app kill · P1
**Steps**
1. Start a nap timer. Force-quit Nappa. Wait 3 min. Reopen and unlock.

**Expected:** Timer still running with the correct elapsed time (~3 min more).

Result:
Notes:
Ideas:

### E-02 · Timer survives phone lock / overnight-style gap · P1
**Steps**
1. With a timer running, lock the phone for 10+ minutes.

**Expected:** Elapsed time correct when you come back. No duplicate entries.

Result:
Notes:
Ideas:

### E-03 · Two timers at once · P2
**Steps**
1. Start a nap timer, then a pumping timer.

**Expected:** Timer bar shows one label "+1 more timer"; both can be opened and
stopped independently.

Result:
Notes:
Ideas:

### E-04 · Second nap timer for the same baby · P2
**Steps**
1. With a nap running, try to start another nap for the same baby.

**Expected:** Blocked with "<name> already has a timer running" (or you're taken
to the running one). Never two naps for one baby.

Result:
Notes:
Ideas:

### E-05 · Change of clock / time zone · P3
**Steps**
1. With a timer running, iOS Settings › General › Date & Time › turn off Set
   Automatically and change the time zone. Return to Nappa. Reset afterwards.

**Expected:** Elapsed time unchanged; entry times shown in the new zone.

Result:
Notes:
Ideas:

---

## Session F — Timeline, edit, delete

### F-01 · Today's timeline · P1
**Steps**
1. Open Timeline. Scroll today's list.

**Expected:** All entries from Session D in time order with correct titles
(Nap 1, Bottle, Nursing…), details and icons. Day strip summary matches.

Result:
Notes:
Ideas:

### F-02 · Move between days · P1
**Steps**
1. Go to yesterday (the D-04 feed should be there), then to an empty day.

**Expected:** Day changes quickly. Empty day shows "Nothing logged on …" with
**Add a past entry**, which opens logging for that day.

Result:
Notes:
Ideas:

### F-03 · Entry detail · P1
**Steps**
1. Tap the nappy from D-08.

**Expected:** Shows time, type, note, "Logged by" you. If not synced yet:
"Saved on this phone · not synced yet".

Result:
Notes:
Ideas:

### F-04 · Edit an entry · P1
**Steps**
1. Open the bottle from D-02 › **Edit feed** › change to 150 ml and time 30 min
   earlier › **Save changes**.

**Expected:** "Changes saved"; Timeline order and Today tile reflect the change.

Result:
Notes:
Ideas:

### F-05 · Delete and undo · P1
**Steps**
1. Open an entry › **Delete entry** › confirm. Tap **Undo** on the toast.
2. Delete it again and let the toast go.
3. Force-quit and reopen.

**Expected:** Confirm text says it's removed for everyone in the family. Undo
restores it exactly. Second delete stays deleted after restart.

Result:
Notes:
Ideas:

### F-06 · Filter · P2
**Steps**
1. Tap the filter › show only **Feeds** › "Show N entries".
2. Set "Logged by" to **Only me**. Then reset with **Show everything**.

**Expected:** Count on the button matches what you see. "N of M types shown"
label is right. Filter with no matches shows "Nothing matches the filter".

Result:
Notes:
Ideas:

---

## Session G — Insights and growth

### G-01 · Insights with little data · P1
**Steps**
1. Open Insights on Day, Week and Month.

**Expected:** With few days logged: "Insights need a few days" or honest "First
day logged". No NaN, Infinity, 0h-for-everything or broken charts.

Result:
Notes:
Ideas:

### G-02 · Insights numbers match the logs · P1
**Steps**
1. On Day view compare Longest sleep, Naps, Average wake window, Bottle total
   to what you logged today.

**Expected:** Numbers match your own count (backdated/deleted entries handled
correctly).

Result:
Notes: App said ____ · My count ____
Ideas:

### G-03 · Growth screen · P2
**Steps**
1. Open Growth (from Insights › Growth). Add a second measurement with a date a
   month earlier.

**Expected:** Chart shows both points in date order; "+x since <date>" is right.

Result:
Notes:
Ideas:

---

## Session H — Predictions and reminders

### H-01 · Prediction moves after logging a nap · P1
**Steps**
1. Note the next nap time. Log a nap that ended just now.
2. Check the next nap time again.

**Expected:** Window moves to roughly one wake window after the nap ended.

Result:
Notes: Before ____ · After ____
Ideas:

### H-02 · "Learning" state and progress · P2
**Steps**
1. On a baby with few naps logged, look for "Learning <name>'s rhythm · x of y
   naps logged".

**Expected:** Count goes up each time you log a nap; card switches to a real
window once enough are logged.

Result:
Notes:
Ideas:

### H-03 · Nap reminder notification · P1
**Steps**
1. Make sure Nap reminders are on (Settings › Notifications).
2. Log a nap ending so the next window opens in ~10 min. Lock the phone.

**Expected:** A notification arrives about 5 min before the window opens, text
is friendly and names the baby. Tapping it opens Nappa (after unlock).

Result:
Notes: Arrived at ____ for window ____
Ideas:

### H-04 · Prediction feedback · P3
**Steps**
1. On the prediction screen answer "Was this right?" (Too early / Spot on / …).

**Expected:** Tap registers with some acknowledgement. Note if it seems to do
nothing.

Result:
Notes:
Ideas:

---

## Session I — Family, babies, twins, invites

Needs your second test account (`you+nappa2@…`) on a second phone or install.

### I-01 · Family tab overview · P1
**Steps**
1. Open Family.

**Expected:** Babies list with age and birthday, Caregivers with you as Owner,
Invite, Sync & devices ("Nothing waiting"), Activity.

Result:
Notes:
Ideas:

### I-02 · Add a second baby · P1
**Steps**
1. Family › **Add a baby**: name, birthday, leave "Share with the people on
   <name>'s logs" on › save.

**Expected:** New baby appears. The first baby's data is **untouched** (this
used to be overwritten by onboarding).

Result:
Notes:
Ideas:

### I-03 · Switch baby · P1
**Steps**
1. Tap the baby name on Today › child switcher › pick the other baby.
2. Log a nappy. Switch back.

**Expected:** Today, Timeline and Insights all follow the selected baby. The
nappy only appears for the baby you logged it for.

Result:
Notes:
Ideas:

### I-04 · Twins: add, Both mode, log for both · P2
**Steps**
1. Add a baby and link it as a twin of the first.
2. Switcher › **Both (twins)**. Check Today shows both next naps and "Since last
   · both".
3. Log a nappy with "Log for" set to both babies.
4. Start a nap timer for one twin, then for the other.

**Expected:** One nappy saved per baby (Timeline in Both mode shows it once as
"A and B"). Each twin has their own nap timer, timer bar names the baby.

Result:
Notes:
Ideas:

### I-05 · Twins: Timeline and Insights comparison · P3
**Steps**
1. In Both mode open Timeline (try All / each twin chips), then Insights.

**Expected:** Coloured initials per row; comparison says "Keep logging for both"
until 3+ days of logs; wording neutral.

Result:
Notes:
Ideas:

### I-06 · Unlink twins · P3
**Steps**
1. Family › Twins › unlink.

**Expected:** Both babies remain with their logs; Both mode disappears.

Result:
Notes:
Ideas:

### I-07 · Invite a caregiver by email · P1
**Steps**
1. Family › **Invite a caregiver** › role **Caregiver**, pick babies, enter
   `you+nappa2@…` › **Send invite**.
2. Open the email on the Mac/second phone.

**Expected:** "Invite sent to …". Email arrives, names every baby picked, link
opens Nappa (or the App Store/website if not installed: note which).

Result:
Notes:
Ideas:

### I-08 · Accept the invite on the second phone · P1
**Steps**
1. On the second phone, signed in as `nappa2`, open the invite link.
2. Accept.

**Expected:** Accept screen names every baby; after accepting, the babies and
their logs appear. On phone 1, Family shows the new caregiver.

Result:
Notes:
Ideas:

### I-09 · Invite by link / code as Viewer · P2
**Steps**
1. Phone 1: Invite › role **Viewer** › **Share invite link** (AirDrop/Messages
   it to yourself).
2. Phone 2 (a third account, or after removing nappa2): Join with the code.
3. As the viewer, try to log something.

**Expected:** Share message has link and code. Viewer sees logs but gets "You're
a viewer on <name>'s logs" and cannot add/edit/delete.

Result:
Notes:
Ideas:

### I-10 · Remove a caregiver · P2
**Steps**
1. Phone 1: Family › tap the caregiver › remove. Read the confirm.

**Expected:** Confirm lists the babies they'll lose. On phone 2, the babies
disappear after the next sync and nothing crashes.

Result:
Notes:
Ideas:

---

## Session J — Offline and sync between phones

### J-01 · Log offline · P1
**Steps**
1. Turn on Airplane Mode. Log a feed and a nappy.
2. Check Today's sync label and Family › Sync & devices.

**Expected:** Saves instantly. "Offline · saved on phone" and "2 waiting". No
error popups.

Result:
Notes:
Ideas:

### J-02 · Reconnect, no duplicates · P1
**Steps**
1. Turn Airplane Mode off. Wait ~30 s (pull to refresh if available).
2. Check phone 2.

**Expected:** Label becomes "Synced", waiting count 0. Phone 2 shows each entry
**exactly once**.

Result:
Notes: Took ____ s to appear on phone 2
Ideas:

### J-03 · Edit and delete reach the other phone · P1
**Steps**
1. Phone 1: edit an entry's amount. Delete another entry.
2. Watch phone 2 (keep it open, then also try closing and reopening).

**Expected:** Edit shows within ~30 s; deleted entry disappears and **stays**
deleted after restart on both phones.

Result:
Notes:
Ideas:

### J-04 · Both phones log at the same time · P2
**Steps**
1. At the same moment, log a nappy on phone 1 and a feed on phone 2.

**Expected:** Both entries end up on both phones; nothing lost or doubled.

Result:
Notes:
Ideas:

### J-05 · Running timer visible to partner · P1 (needs build with commit 684a01b)
**Steps**
1. Phone 1: start a nap timer.
2. Phone 2: check Today and the timer bar.
3. Phone 2: stop the timer.

**Expected:** Phone 2 sees the running nap with the right start time. Stopping
on phone 2 ends it on phone 1 too, one entry total.

Result:
Notes:
Ideas:

### J-06 · Stop wins over a late pause · P2 (needs commit 684a01b)
**Steps**
1. Start a nursing timer on phone 1. Put phone 1 in Airplane Mode.
2. Phone 2: stop the timer.
3. Phone 1 (still offline): tap Pause or switch side. Then go online.

**Expected:** Phone 1 ends up showing the finished entry from phone 2; no
zombie running timer.

Result:
Notes:
Ideas:

### J-07 · Second account on the same phone stays separate · P1
**Steps**
1. Sign out of nappa1, sign in as an account with different babies.

**Expected:** None of nappa1's babies or entries are visible. Sign back in to
nappa1: all its data is back.

Result:
Notes:
Ideas:

---

## Session K — Settings and account

### K-01 · Settings overview · P2
**Steps**
1. Open Settings, scroll everything.

**Expected:** Email, baby profile, wake windows, notifications, language,
appearance, Plus, export, privacy, about, version, sign out, delete. Each row
opens something (note any dead rows).

Result:
Notes: Dead rows:
Ideas:

### K-02 · Appearance · P2
**Steps**
1. Try **Light**, **Dark**, **Auto**.

**Expected:** Switch is instant, every screen readable in dark (check Today, a
log sheet, Timeline, Settings). Auto shows its dark-hours window.

Result:
Notes:
Ideas:

### K-03 · Units, clock and wording · P1
**Steps**
1. Language & region: Liquids **oz**, Weight **lb**, Clock **24-hour**, Wording
   **Diaper**. Watch the Preview line.
2. Check Today tiles, the feed sheet, Timeline and Growth.
3. Switch everything back.

**Expected:** Existing 120 ml bottle shows as ~4 oz; times in 24h; "Diaper"
everywhere "Nappy" was (tiles, sheet title, Save button, Timeline, Insights).

Result:
Notes: Places still saying Nappy:
Ideas:

### K-04 · Notifications settings · P2
**Steps**
1. Toggle each reminder; change Reminder timing.
2. In iOS Settings turn notifications off for Nappa, return.

**Expected:** Toggles stick after restart. With iOS permission off, the screen
says so and offers **Open Settings**.

Result:
Notes:
Ideas:

### K-05 · Set a password · P1
**Steps**
1. Security & Sign-In › **Set a password**. Try `password` (weak), then a strong
   one that doesn't match the confirm, then a valid matching pair › Save.

**Expected:** Rule messages explain what's missing; mismatch caught; "Password
set". Note says other phones get signed out.

Result:
Notes:
Ideas:

### K-06 · Sign in with password · P1
**Steps**
1. Sign out. Sign in › **Use password instead** with a wrong password, then
   the right one.

**Expected:** Wrong: "That email and password don't match…". Right: signed in,
data back.

Result:
Notes:
Ideas:

### K-07 · Change password · P2
**Steps**
1. Security › **Change password** with a wrong current password, then right.
2. Try "Forgot your current password?" flow too.

**Expected:** Wrong current rejected; change works; phone 2 (same account, if
any) is signed out; email-code route works.

Result:
Notes:
Ideas:

### K-08 · Export CSV and JSON · P1
**Steps**
1. Settings › Export your data › **CSV** › Export. Save to Files and open it.
2. Repeat with **JSON**. Tap **PDF** too.

**Expected:** Button shows the entry count. Share sheet opens; CSV opens in
Numbers with one row per entry, readable times and units. PDF says "isn't ready
yet".

Result:
Notes: Entries in app ____ · Rows in CSV ____
Ideas:

### K-09 · Privacy, Terms, About & support · P2
**Steps**
1. Tap Privacy and About & support; follow the links.

**Expected:** Pages load from babytracker.madebyidia.com, support contact is
real (not no-reply).

Result:
Notes:
Ideas:

### K-10 · Nappa Plus screen · P3
**Steps**
1. Open Nappa Plus. Tap **Start 7-day free trial** and **Restore purchases**.

**Expected:** Prices show; purchase says "Purchases aren't available in this
version of Nappa yet." No crash, no fake success.

Result:
Notes:
Ideas:

### K-11 · Baby profile · P2
**Steps**
1. Settings › Baby profile: change name and birthday.

**Expected:** Change shows on Today, Family and in the prediction (age-based
window changes with the new age). Syncs to phone 2.

Result:
Notes:
Ideas:

### K-12 · Language follows the phone · P3
**Steps**
1. iOS Settings › Nappa › Language (or phone language) › French. Open Nappa.

**Expected:** App stays in English (only English is shipped) without broken
keys like `home.v2.tiles…`. Dates may follow the phone region. Switch back.

Result:
Notes:
Ideas:

### K-13 · Sign out · P1
**Steps**
1. Settings › Sign out › confirm. Sign back in.

**Expected:** Back on the sign-in screen, no baby data visible. Signing in
again restores everything from the server (including offline-made entries that
had synced).

Result:
Notes:
Ideas:

### K-14 · Delete account (throwaway account only!) · P1
**Steps**
1. Signed in as a throwaway account with a few logs: Settings › Delete account.
2. Try the button without typing DELETE; then type it plus password › confirm.
3. Try to sign in again with that email.

**Expected:** Button disabled until DELETE (and password) entered. "Export my
data first" link works. After deletion you're signed out; signing in with that
email starts a fresh account with no old data. A caregiver on that baby keeps
their own account.

Result:
Notes:
Ideas:

---

## Session L — Whole-app quality checks

### L-01 · Larger text · P2
**Steps**
1. iOS Settings › Display & Text Size › Larger Text: drag to the largest
   non-accessibility size. Visit Today, a log sheet, Timeline, Settings.

**Expected:** No clipped or overlapping text, buttons still reachable.
(Also a good proxy for long German strings.)

Result:
Notes:
Ideas:

### L-02 · VoiceOver spot check · P3
**Steps**
1. Turn on VoiceOver. On Today swipe through the tiles; open Log and save a
   nappy.

**Expected:** Every control is announced with a meaningful name (not
"button"); the save can be completed with VoiceOver.

Result:
Notes:
Ideas:

### L-03 · Interruptions · P2
**Steps**
1. Mid-way through a log sheet: receive a call (or trigger Siri), pull down
   Control Center, switch apps and back.

**Expected:** Sheet and typed values are still there or the app is safely
locked; nothing saved twice.

Result:
Notes:
Ideas:

### L-04 · Poor network · P2
**Steps**
1. Settings › Developer › Network Link Conditioner "Very Bad Network" (if
   available) or use weak signal. Log, edit, open Timeline.

**Expected:** Logging never waits on the network; no endless spinners.

Result:
Notes:
Ideas:

### L-05 · Speed feel · P2
**Steps**
1. Time a one-handed nappy log from the home screen (unlock included).

**Expected:** Under ~10 seconds. Write the real number.

Result:
Notes: ____ seconds
Ideas:

### L-06 · Design check against Figma · P3
**Steps**
1. Screenshot Today, Log sheet, Timeline, Family, Settings. Compare with the
   frames in Figma (Screens page).

**Expected:** Spacing, colours and wording match; differences noted.

Result:
Notes:
Ideas:

---

## Session X — Free exploration (30 min)

Try to break things. Ideas to start from:

- Log ten things as fast as you can, then check the Timeline for duplicates or
  missing ones.
- Edit an entry while a partner deletes it on the other phone.
- Start a nap just before midnight and end it after: which day is it on?
- Use the app half-asleep, one thumb, in the dark (literally: the 3 a.m. test).
- Leave a timer running for 12+ hours.

| # | What I tried | What happened | Bug or idea? |
|---|---|---|---|
| 1 | | | |
| 2 | | | |
| 3 | | | |
| 4 | | | |
| 5 | | | |

---

## Bug log

Severity scale: see [qa/README.md](../README.md#bug-severity).

| ID | Case | Severity | What happened (one line) | Screenshot | Repro (e.g. 3/3) |
|---|---|---|---|---|---|
| BUG-01 | | | | | |
| BUG-02 | | | | | |
| BUG-03 | | | | | |

## Improvement backlog

Copy the best **Ideas** lines here when you finish, then rank them.

| # | Idea | From case | Impact (H/M/L) | Effort guess (H/M/L) |
|---|---|---|---|---|
| 1 | | | | |
| 2 | | | | |
| 3 | | | | |

## State of the app (fill in at the end)

| Area | P1 pass / total | Overall (✅ ready · ⚠️ rough · ❌ broken) | One-line verdict |
|---|---|---|---|
| A Sign-up & onboarding | / 5 | | |
| B App lock | / 7 | | |
| C Today | / 3 | | |
| D Logging | / 7 | | |
| E Timers | / 2 | | |
| F Timeline | / 5 | | |
| G Insights & growth | / 2 | | |
| H Predictions & reminders | / 2 | | |
| I Family & invites | / 5 | | |
| J Offline & sync | / 5 | | |
| K Settings & account | / 6 | | |
| L Quality | / 0 | | |

**Beta-ready?** ______ · **Top 3 things to fix first:** 1. ______ 2. ______ 3. ______
