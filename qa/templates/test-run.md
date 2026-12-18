# Test run · YYYY-MM-DD · <platform> <scope>

Device: ______ · OS ______ · Build ______ · Commit ______ · Tester: ______

Scope: <what this run covers and why, e.g. "widgets feature pass">. How to run
and fill this in: [qa/README.md](../README.md).

Extra setup for this run: <second account, specific data, settings to change>

---

## Session 0 — Setup and build check

### S0-01 · Record what you're testing · P1
**Steps**
1. Open Nappa › Settings and scroll to the bottom. Note the version.
2. On the Mac, run `git log -1 --oneline` and note the commit.

**Expected:** You know which build and commit is on the phone.

Result:
Notes: Version ____ · Commit ____ · Installed on ____
Ideas:

---

## Session <letter> — <area>

<paste cases from templates/test-case.md>

---

## Session X — Free exploration

| # | What I tried | What happened | Bug or idea? |
|---|---|---|---|
| 1 | | | |
| 2 | | | |
| 3 | | | |

---

## Bug log

| ID | Case | Severity | What happened (one line) | Screenshot | Repro (e.g. 3/3) |
|---|---|---|---|---|---|
| BUG-01 | | | | | |

## Improvement backlog

| # | Idea | From case | Impact (H/M/L) | Effort guess (H/M/L) |
|---|---|---|---|---|
| 1 | | | | |

## State of the app

| Area | P1 pass / total | Overall (✅ ready · ⚠️ rough · ❌ broken) | One-line verdict |
|---|---|---|---|
| | / | | |

**Ready?** ______ · **Top 3 things to fix first:** 1. ______ 2. ______ 3. ______
