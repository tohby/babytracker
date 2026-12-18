# Nappa manual QA guide

Testing by hand on a real phone. This guide covers how every test run works.
The test cases themselves live in `runs/`.

```
qa/
  README.md              this guide
  templates/
    test-run.md          copy this to start a new run
    test-case.md         copy this block to add a case
  runs/
    YYYY-MM-DD-<platform>-<scope>.md   one file per test session (cases + results)
```

## Runs

| Date | File | Scope | Result |
|---|---|---|---|
| 2026-12-08 | [runs/2026-12-08-ios-full-pass.md](runs/2026-12-08-ios-full-pass.md) | First full on-device pass, every built feature | In progress |

Add a row whenever you start a run, and fill in the result (e.g. "41/51 P1 pass,
3 bugs") when you finish.

---

## Starting a new run

Pick the kind of run:

| Kind | When | What goes in it |
|---|---|---|
| **Full pass** | Before a beta or release build | Every session (copy the last full-pass file, then clear the results) |
| **Feature pass** | A new feature or a bigger change is on the phone | New cases for the feature, plus the existing cases for the areas it touches |
| **Retest** | After bugs are fixed | Only the cases that failed, plus their neighbours |

Steps:

1. Copy `templates/test-run.md` (or the last run of the same kind) to
   `runs/YYYY-MM-DD-<platform>-<scope>.md`, e.g. `runs/2027-01-10-ios-widgets.md`.
2. Fill in the header: device, iOS version, build version (Settings, bottom of
   the screen) and commit (`git log -1 --oneline`).
3. If you copied an old run, clear every `Result:`, `Notes:` and `Ideas:` line.
4. Add the run to the table above.

## Running the cases

1. **Go top to bottom, one session at a time.** Sessions are ordered so each one
   sets up the data the next needs. You can stop between sessions.
2. **Fill in three lines for every case:**
   - `Result:` **PASS**, **FAIL**, **BLOCKED** (something stopped you, say
     what) or **SKIP** (you chose not to, say why).
   - `Notes:` what you actually saw, especially when it differs from Expected.
     Add the screenshot name (`IMG_1234`).
   - `Ideas:` anything slow, confusing, ugly or missing, even if the case passed.
3. **When something fails:** take a screenshot, write the exact steps in Notes,
   and try once more. If it only happens sometimes, write "flaky, 1 of 3". Then
   add a line to the run's **Bug log**.
4. **Short on time?** Do every P1 first.
5. **If Expected looks wrong to you**, write that in Notes. You decide how the
   product should work, and some expectations were written from the code rather
   than from a spec.

### Priority

| | Meaning |
|---|---|
| **P1** | Must work for beta |
| **P2** | Should work |
| **P3** | Nice to have |

### Bug severity

| | Meaning |
|---|---|
| **Critical** | Data loss, crash, locked out of the app |
| **High** | Feature broken, no workaround |
| **Medium** | Broken, but there is a workaround |
| **Low** | Cosmetic |

## Rules

- Phone builds talk to the **production API** (babytracker.madebyidia.com).
  Use test addresses like `you+nappa1@gmail.com` and `you+nappa2@gmail.com`,
  never a real parent's account.
- Run destructive cases (deleting an account, removing a caregiver) only on
  throwaway accounts, and run them last.
- Change phone-wide settings (text size, language, time zone, Face ID) only in
  the cases that ask for it, and set them back afterwards.
- Personal Team builds expire after 7 days. Check the install date before a
  long session.

## What you usually need

| Item | Needed for |
|---|---|
| iPhone with the build under test | Everything |
| Access to the test inboxes on another device (the Mac is fine) | Sign-in codes, invites |
| A second phone or install signed into another test account (a simulator is OK if it points at production) | Invites, sync, shared timers |
| Face ID set up on the phone | App lock cases |
| ~10 minutes where you can leave the phone alone | Timer and auto-lock cases |

---

## Writing and maintaining cases

- **Case IDs never change.** That way you can compare the same case across runs
  (e.g. "D-05 failed on 12-08, passed on 12-15"). Format: `<area>-<number>`. A
  new case gets the next free number in its area. If a feature is removed, mark
  its case **Retired** instead of reusing the ID.
- **Areas** (add a new letter when a new area appears):

  | ID | Area |
  |---|---|
  | S0 | Setup and build check |
  | A | Sign-up, sign-in, onboarding |
  | B | App lock: PIN, Face ID, recovery |
  | C | Today screen |
  | D | Logging |
  | E | Timers under stress |
  | F | Timeline, edit, delete |
  | G | Insights and growth |
  | H | Predictions and reminders |
  | I | Family, babies, twins, invites |
  | J | Offline and sync between phones |
  | K | Settings and account |
  | L | Whole-app quality (text size, VoiceOver, interruptions) |
  | X | Free exploration |

- **One case = one behaviour.** If the Expected line needs "and also…" for an
  unrelated thing, split it into two cases.
- **Expected must be checkable**: name the exact text, number or screen you
  should see, not "works correctly".
- **Every new feature adds its cases** to the next feature pass, and those cases
  move into the next full pass.
- Use `templates/test-case.md` for the layout.

## After a run

1. Fill in the run's **State of the app** table and the verdict line.
2. Move confirmed bugs into `TASKS.md` (or ask Claude to investigate them first:
   share the run file).
3. Rank the **Improvement backlog** and move the top ideas into `TASKS.md` /
   `ROADMAP.md`.
4. Update the run's row in the Runs table above.
