# Spoiler audit: routes that show information before the player should know it

Status: analysis document for issue #5. The original audit changed no game content. The fixes the author approved (SP-01, SP-02, SP-04, SP-05 and the French line of SP-10) were applied on `claude/spoiler-fixes`; section 7 gives the status of every finding. Sections 1 to 6 are kept as written at the time of the audit.
Source: branch `claude/progression-map-draft` at `e816bcf`, release build (`_site/index.html` after `progression.py` / `prepare-player.py`).
Companion documents: `UNLOCK-MAP.md` (when things open) and `CLUE-MATRIX.md` (what the leads accept).

## 0. How to read this, and what was and was not verified

Every finding carries one of two status tags.

- **RUN** — confirmed by executing the real app code. The release `_site/index.html` was loaded in headless Chrome (Playwright, `--allow-file-access-from-files`), the saved state `NS.S` was seeded with an explicit flag list and case clock, and the real renderers were called: `NS.apps.notes.render`, `NS.apps.messages.render`, `NS.apps.evidence.render`, `NS.apps.phone.render`, `NS.apps.safari.render`, `NS.spotlightHtml` and the lock-screen renderer. The text quoted below is what came back. Scripts and logs were scratch files and are not committed.
- **READ** — established by reading the code and the decoded story rows only (`src/*.js`, `content/*.json`, `progression.py`). Not executed.

Two further limits.

1. The "first visible at" column comes from two sources. Items tagged RUN with a minimal flag list (for example only `introDone` and `in:seokjin_work`) are exact. Items found in the 65-snapshot surface scan used the flag set of a canonical-path solver run (`test/solve.js` logic), and that solver saves and sees everything reachable, so for evidence-gated surfaces the scan can only say "no earlier than"; it cannot say a real player sees them that early. Those scan-only results are used for gating checks, never for a High finding.
2. "Should be known at" is my reading of the lead and phase structure in `UNLOCK-MAP.md` (for example, the 2025 death is the subject of lead `r_sehyun`, phase 3; the brother link is lead `r_family`, phase 7). It is not a statement from the author. Where I was unsure, the entry says so.

Severity scale.

| Level | Meaning |
|---|---|
| High | Shows the answer to a lead, the 2025 secret or the twist several phases early, with no extra discovery step. |
| Medium | Shows part of a later revelation or reorders discovery, but needs a deliberate action (open a particular item, type a particular word). |
| Low | A foreshadow, a character's speculation, or a hint-ladder step that behaves as designed. Listed so the team can decide. |
| Info | Looked suspicious, checked, and is fine. Recorded so nobody re-checks it. |

## 1. Summary of findings

| ID | Route | Record ids | Visible from | Should be known at | Severity | Status |
|---|---|---|---|---|---|---|
| SP-01 | Notes view plus Timeline: roof note creation date | `n_sjw_roof`, `tl_note` | game start (note); as soon as the note is opened (timeline) | lead `r_contra` appears (milestone `iv:iv_mingyu`, phase 6) | High | RUN |
| SP-02 | Safari search with an exact keyword on the work phone | `w_courier_2025`, `w_hanseong_stmt25` (also `w_maths`, `w_hanseong_robotics` as name sources) | game start | lead `r_sehyun` (phase 3) | High | RUN |
| SP-03 | Archived thread on Jimin's phone | `c_jt` (`m:c_jt:name`, `m:c_jt:saw`, `m:c_jt:end`) | `in:jimin` (phase 1) | `r_sehyun` (phase 3); the "saw them go in" line is used by `iv_mingyu` (phase 6) | Medium | RUN |
| SP-04 | Device card and lock screen of Sehyun's archived phone | `devcard:sehyun`, lock rows `lock:sehyun:...Calendar`, `...Restricted contact` | `dev:sehyun` (phase 4) | `r_family` (phase 7) | Medium | RUN |
| SP-05 | Lead card and hint for `r_contra` name Seokjin as the subject | `r_contra`, `h_contra` | `iv:iv_mingyu` (phase 6) | phase 7 (`in:seokjin`) at the earliest, if the twist is meant to land with the personal phone | Medium (design question) | RUN (card text), READ (intent) |
| SP-06 | Hoseok backup lock screen: "someone killed him" | `lock:hoseok:2026-02-13T21:58:Min Yoongi` | `dev:hoseok` (phase 2) | in-world speculation, never confirmed before `r_night` | Low | RUN |
| SP-07 | Plate and mother's number in the player's own HR mail | `ml_sjw_hr`, `poi:inv_seokjin:1` | game start | `r_night` (phase 7, `fullext`) | Low (planned plant) | RUN |
| SP-08 | Passcode shown by the hint ladder | `h_pass` step 3 | `introDone` (on request) | not a story spoiler | Low (as designed) | READ |
| SP-09 | Interview `help` lines quote the exact message to save | `iv_*` `help` | after 2 wrong presentations | interviews already require those items | Low | READ |
| SP-10 | French wording | see section 4 | n/a | n/a | no leak found; one mistranslation (Low) | RUN (string diff), READ (meaning) |

Top three to look at first: SP-01 (the Timeline hands over the roof-note date as a VERIFIED fact in phase 0), SP-02 (two searches at the very start reach the 2025 death report), SP-04 (the archived-phone card says Seokjin released it, three phases before the brother link).

## 2. Findings in detail

### SP-01 — The roof note's creation date is shown from the start (High, RUN)

- What the game wants. Lead `r_contra` ("Something doesn't add up", appears at `iv:iv_mingyu`) asks for "something Seokjin knew before any record did". Hint `h_contra` step 2 tells the player to "check when his note about the roof was created". The note is `notes:n_sjw_roof` on the work phone. Its `created` field is `2025-11-03T14:20`. The facilities notice that the roof cameras were broken (`w_hanseong_facilities`, `ml_j_cam`) is dated 1 to 3 February 2026.
- What the player sees early. At game start (flags `introDone`, `in:seokjin_work`) the real Notes renderer returns: "Notes February 11, 2026 at 7:02 AM · created November 3, 2025 Hanseong — roof site notes Access: maintenance stairwell from 6F. ... Camera B covers the door only. East edge is out of frame." So the creation date is on screen the first time the note is opened, which the player can do at minute zero.
- The Timeline then states it as fact. With the same minimal state plus `view:n_sjw_roof`, the Timeline renders: "2025 · November 3 · 2:20 PM · VERIFIED · A note on the Hanseong roof's camera blind spot is created on Seokjin's work phone." (`tl_note`, `kind: fact`, `req: view:n_sjw_roof`). The row is labelled VERIFIED and is the only 2025 entry on the page, so it stands out.
- Spotlight finds the note at start for "east edge" (RUN). It does not find it for "blind spot" (RUN: "No results on this device").
- Gap. Phase 0 to phase 6. The date only becomes a contradiction when set against the camera notice, so a first-time player may not understand it, but a replayer or anyone reading the Timeline can.
- Not changed. Options for the lead, none applied: gate `tl_note` on `req:r_contra` or `phase:6`; show the note's `created` line only after `phase:6`; or leave it as the fair-play plant and accept the Timeline label. Whether a note edited on the day (07:02, 11 Feb) but created in November is meant to be visible is a design call.

### SP-02 — Exact-keyword search reaches the 2025 death at game start (High, RUN)

- Mechanism (READ in `src/browser.js`, then RUN). A web record flagged `hidden` is excluded from ordinary matching and is returned only on an exact keyword (`score` is zeroed unless `exact`). `w_courier_2025` ("Student, 17, dies in fall at Gangnam private school", `t: 2025-02-17T07:40`) is hidden and carries the keywords `sehyun`, `kim sehyun`, `student died 2025`, `hanseong 2025`, `scholarship student death`, `hanseong fall`, `2025 hanseong`. Its `req` is the list of `search:` flags for the same words, so it opens as soon as one of them is typed. `w_hanseong_stmt25` (principal's statement, 16 Feb 2025) has the same gate.
- Where the name comes from before the lead. Two ordinary pages visible from the start name him: `w_maths` ("Kim Sehyun wins the regional mathematics olympiad") and `w_hanseong_robotics` ("The team: Kim Sehyun, Yoon Dahye and Lee Minho"). A Safari search for "scholarship" at start returns `w_maths` among its results (RUN). The Jimin phone (SP-03) is another source.
- Confirmed results, state `introDone` + `in:seokjin_work`, work phone:
  - `sehyun` -> Safari lists seoulcourier.example/2025/02/17/gangnam-student ("Student, 17, dies in fall at Gangnam private school"), hanseong.ac.kr/news/statement-feb-2025 ("A statement from Principal Kang Minho"), the robotics page and the maths page.
  - `kim sehyun` -> the same set.
  - `student died 2025` -> the courier article first.
  - `2025` alone -> three unrelated pages, not the article. `brother`, `half-brother`, `seokjin`, `plate`, `blind spot`, `mother`, `the true one` and `it's done` -> "No results" in Safari (RUN).
  - Spotlight for `sehyun` at start -> "No results on this device" (the leak is Safari only).
- Gap. Phase 0 to phase 3 (`r_sehyun`). Searching also sets `search:sehyun`, which is one of the alternative triggers in `r_sehyun`'s own `req`, so this is partly intended: the game expects a player to look the name up. The concern is only that the name can be had without the Jimin phone.
- Severity reasoning. High because the report states the death, the school and the date in its first paragraph, and nothing earlier in the game asks the player to look.

### SP-03 — The Archived thread on Jimin's phone opens everything in phase 1 (Medium, RUN)

- State: `introDone`, `in:seokjin_work`, `ev:e_start`, `dev:jimin`, `in:jimin`, `ev:e_unlock`, `phase:1` (J1), active device Jimin.
- RUN results. The Messages root has an Archived row. The Archived folder lists "KT Tae 1/27/26 you know exactly who". Opening `c_jt` shows `m:c_jt:name` ("his name was kim sehyun") and `m:c_jt:saw` ("going into the main building"), and the deleted-handle message is correctly hidden. Spotlight "sehyun" on Jimin's phone returns the `c_center` messages "wait is that sehyun? that's kind of mean" and "sehyun? he does that every class".
- Why Medium and not High. `r_sehyun`'s `req` accepts `read:c_jt` as one of its triggers, so reading this thread is the designed way into the lead. The ordering point is that the lead itself needs `req:r_alibi`, `req:r_photo` and `in:taehyung` (phase 3), but the content is readable in phase 1, so a player can learn the name and Taehyung's eyewitness line two phases before the lead exists.
- Related. `m:c_jt:saw` is also an accepted key in `iv_mingyu` night2025, so the evidence for the phase-6 interview can be saved in phase 1.

### SP-04 — Sehyun's archived phone says "released by Det. Kim Seokjin" and shows "Hyung" (Medium, RUN)

- Device card (`devcard:sehyun`), RUN with flags `dev:sehyun`, `dev:seokjin`: "Kim Sehyun · archived iPhone / Archived image · 2025 inquiry KSH-2025-0215 / Imaged 16 Feb 2025 · released to this case by Det. Kim Seokjin / Accessible". Compare the personal phone card: "Forensic image · added by Det. Kim Namjoon". The Sehyun card therefore tells the player, at `dev:sehyun` (phase 4), that their own character personally released a 2025 archive, before `r_family` (phase 7) asks "Who was Hyung?".
- Lock screen (RUN, Sehyun phone): "Calendar · hyung visit? (if his case ends)", "Restricted contact · 3 missed calls" (06:52, 16 Feb 2025), "Mom · Sehyun-ah, did you eat dinner?", "Dahye · please just text me back. even one word".
- Recents (RUN, `in:sehyun`): "HY Hyung (3) Missed 6:52 AM / HY Hyung ↗ No answer Yesterday / ... Hyung ↗ mobile 1/4/25". The word Hyung and the call durations are in plain view as soon as the phone opens. That is the evidence for `r_family`, so it is by design; the point for the team is that the lead (phase 7) trails the evidence (phase 4) by three phases.
- Info only: the device list says "Partial image. Family-restricted contacts withheld by archive", which is the in-world reason the second conversation is withheld until `r_family` (see section 3 for the Messages row on the personal phone, RUN).

### SP-05 — The twist is named in the lead card at phase 6 (Medium design question, RUN card text)

- RUN text of the lead card at `iv:iv_mingyu`: "Something doesn't add up | Something Seokjin knew before any record did, and the record that shows he couldn't have known it then." Hint `h_contra` step 1: "Go back through his phone: his messages to Namjoon, his notes, when each one was written." Step 2 points at the transfer-request message and the access log.
- Whether this is a spoiler depends on intent. If phase 6 is where the player is meant to suspect their own character, it is on time. If the reveal is meant to land at the personal phone (phase 7, `in:seokjin`, `dev:seokjin` at snapshot 41), the card is one phase early. I could not tell from the repository which is intended. `UNLOCK-MAP.md` shows `r_contra` becoming visible once all five follow-up interviews are broken (phase 6), and solving it is what opens phase 7 and the personal phone. So the card names Seokjin one lead before the phone opens, which reads as deliberate build-up rather than an accident.
- Items gated correctly in the same area (RUN scan): the board pin `pin_seokjin` first appears at `fullext`, not earlier.

### SP-06 — "I'm sure of it, someone killed him" on the Hoseok backup lock screen (Low, RUN)

- Lock row `lock:hoseok:2026-02-13T21:58:Min Yoongi` shows "Min Yoongi · I'm sure of it, someone killed him." from `dev:hoseok` (phase 2), before Hoseok's phone is opened.
- It is an in-world character's opinion (Yoongi in the interview says he "loved himself too much" to have jumped, `a_int_yoongi`). The game never confirms it before `r_night`. Listed because the sentence is the whole premise and the player sees it on a lock screen they have not chosen to open.

### SP-07 — The plate and the mother's number are in the player's own mail from the start (Low, RUN)

- `mails:ml_sjw_hr` ("Annual personnel data confirmation") lists "Emergency contact: Kim M. (mother) · 010-4471-2208" and "Vehicle (on-duty parking): 12가 3456". Spotlight for `12가` at start (RUN) returns that mail. Once the mail is viewed, `poi:inv_seokjin:1` repeats it on the Persons-of-interest card ("Badge 4417. Emergency contact: ... On-duty car 12가 3456.").
- Safari searches for `12가 3456`, `plate` and `parking` return nothing (RUN), so the plate cannot be matched against anything until `d_parking` and `d_registry` arrive (phase 7).
- This is a planned plant. `h_night` even says "The plate is in his own personnel email". Included so the team knows the plate sits in the player's hands for the whole game.

### SP-08 — The passcode hint ladder (Low, READ)

- `h_pass`, visible from `introDone`, has three steps. Step 3 states the code: "Year, month, day: 1 2 0 2 1 4." That is a hint ladder behaving as designed. The lock screen itself shows "im gonna be 14, thats basically ur age" (`lock:jimin:2026-02-10T20:51:Jihyunie`), which is the puzzle. I did not execute the hint view; the statement is from the decoded row.

### SP-09 — Interview help lines (Low, READ)

- Each press step has a `bad` reply and a `help` ladder shown from the 2nd wrong presentation. The help names the chat, the date and the quoted message, for example `iv_jaehyun posted`: "Jimin's phone, Messages, “center table”, 27 January at 12:34: “putting it on unfiltered lol. caption?” Save it."; `iv_mingyu night2025`: "Taehyung's chat with Jimin ... 16 February 2025: “i saw you”."
- Not an early reveal: each interview's own `req` already requires the matching items to have been saved or seen (see `CLUE-MATRIX.md` section 4), so the interview only exists once the player has the evidence. The `claim` text (the interviewee's lie) is the only wording shown before breaking.

## 3. Routes checked and found fine

| Route | What was checked | Result | Status |
|---|---|---|---|
| Messages list on Seokjin's personal phone | Row "Restricted contact · Encrypted conversation · waiting for lab release." before `r_family` | The withheld conversation shows no name or kinship; `c_s_hyung` before `r_family` renders "Conversation unavailable" | RUN |
| Spotlight on the personal phone for `brother` | "No results on this device" | The word never appears | RUN |
| Spotlight on the personal phone for `Sehyun` | Returns Mom's message, the reopen-request mail, the birthday photo, the voice memo, the calendar entry | These are the `r_family` evidence, open by design once the phone opens | RUN |
| Notification previews, lock screens | Every `lock:` row on all 7 devices, first-visible milestone | Only SP-04 and SP-06 matter; work-phone rows (Chief Oh, Principal) and Jimin rows are scene-setting and carry no later fact | RUN (rows), READ (judgement) |
| Conversation-list previews (`convlist`) | 48 rows | Each row shows the latest visible message at that clock; `c_jt` (SP-03) is the only one that names the secret | RUN |
| Recording titles | 20 audio items | Opaque where it matters: `a_sj_parking` is "New Recording 41", `a_sjw_memo42` "New Recording 42". Names such as "Sehyunie 🐣" (`a_sj_vm_s`) appear only on the personal phone, which opens at phase 7 | RUN (list), READ (judgement) |
| Photo titles and alt text | 73 items | Thumbnails use `alt`/`cap`. Hidden album `p_hidden_list`: before `req:r_photo` the Hidden album shows "Hidden album is locked This album is protected on the device"; after, two aria-labels (the library photo and the "if anyone asks: we were in my room" screenshot) | RUN |
| Document titles | 17 case files | Case-file titles do not give answers (`d_file2025`, `d_cctv_2025`, `d_access_log` etc. appear on their own milestone) | RUN (scan) |
| Board pins | `pin_sehyun`, `pin_mingyu`, others | Every pin is gated by evidence flags (for example `pin_sehyun`: `heard:a_int_jk` or `saved:m:c_jt:name` or the note or the courier article); `pin_seokjin` needs `in:seokjin` and `view:d_registry` | READ (rows) |
| Board links | `ln_brother` "Hyung", `ln_2025`, `ln_saw` | The label text is only shown after the player makes the link (`boardView` renders `l.label` only for made links; a wrong pair gives "Nothing you've found connects them yet." whether or not the link exists) | READ (`src/interact.js`) |
| Board slots | `sl_1941`, `sl_2100`, `sl_2109`, `sl_2147` | The time-slot labels state the finding ("A car enters the east visitor lot") but each needs `fullext` and the specific saved item; none showed earlier than its evidence in the scan | READ + RUN (scan) |
| Timeline and People | `tl_s4` "Kim Sehyun falls from the roof", `char:sehyun` "died 15 Feb 2025" | All gated by `saved:/seen:/view:/heard:` of the evidence. The scan listed some early, but only because the solver saves everything; with a normal player they open on discovery. The only one with a purely structural or single-open gate is SP-01 | READ (rows) |
| Dialogue chips | `dl_start`, `dl_sehyun`, `dl_leads`, `dl_photos`, `dl_final` | Chips seen: `dl_start` ("On it." / "Already on it. The library, I'd guess..." / "How's his mother?"), `dl_sehyun` ("No. Park had it. Three days, then he closed it." / "Everyone at the station remembers that one." / "Say nothing"). `dl_sehyun` appears at `ask_sehyun`, after the lead. No chip names a later fact | RUN (`dl_start`, `dl_sehyun`), READ (others) |
| Interview questions mentioning evidence | `iv_mingyu` asks "Where were you on 15 February last year, around eleven at night?" | Gated by `req:r_sehyun` and the saved items; not visible earlier | READ |
| Audio transcripts in search | Voice-memo text in Spotlight | Searchable only after `heard:` (the release patch), so a transcript line cannot be searched before the player has listened | READ (`src/apps.js`, `prepare-player.py`) |

## 4. French strings that say more than English

Method. `content/*.json` was decoded to the release rows (`rel.json`). The French table `NS_LOCALES.fr` (5,818 entries) was loaded from `src/locale-data.js`. Of those, 2,908 are exact matches for English strings that occur in the story rows. For each of the 2,908, the French text was tested for character names (Seokjin, Sehyun, Mingyu, Jaehyun, Taehyung, Jungkook, Yoongi, Hoseok, Namjoon, Dahye, Minho, Kang, Jihyun, Iseul) that are missing from the English, and for a watch-list of words (frère, tuteur, meurtre, assassin, coupable, tué, suicide, demi-, pousser) that are missing from the English. This is a mechanical diff plus my reading of each hit; it is not a full bilingual review.

Result: 27 name hits and 7 word hits. None reveals something the English withholds at that point. The ones that looked like leaks:

| English key (record) | French | Verdict |
|---|---|---|
| "A name keeps coming up. Find out what happened to him ..." (`r_sehyun` `ask`) | "Qu'est-il arrivé à Kim Sehyun ..." | Not a leak: the lead's English `title` is already "Kim Sehyun" and the English `brief` says "The name **Kim Sehyun** keeps coming up." |
| "Put him at Hanseong that night ..." (`r_night` `ask`) | "Quels éléments placent Seokjin à Hanseong ..." | Not a leak: the English `brief` already reads "Show **Seokjin at Hanseong that evening**". The French `ask` is simply more explicit than the English `ask`. |
| "Footage from 2025 Hanseong death surfaces after anonymous tip" (`w_courier_tip`) | "Mort de Kim Sehyun en 2025 : des images remises au conseil d'administration" | Names Sehyun and says the footage went to the board, where the English does not. Gated at `epi1|epiA1` (epilogue), by which point both are known. Mismatch, not a spoiler. |
| "He asked for help" (`r_inst` group label) | "La demande d'aide de Sehyun" | Name added; the lead is at `ev:e_s_in` after the name is known. Fine. |
| "Assisting on 2026-HS-0211." (`poi:inv_namjoon:0`, visible from `introDone`) | "Seconde Seokjin sur le dossier 2026-HS-0211." | Mistranslation ("Seokjin's second", with an odd form), not a spoiler. Low; recommend a fix. |

Words in the watch-list ("suicide", "coupable", "tué") occur only where the English has the same idea ("take his own life", "guilt", "kill").

Not covered: French strings that exist only in the locale table with no matching English story string (about 2,900 entries, mostly UI and studio text), and word-level differences outside the watch-list. A bilingual reader should skim the French of `d_file2025`, `d_cctv_2025`, `d_registry` and the Namjoon documents for tone and added specifics.

## 5. What was not checked

- Real-time behaviour: the 240-minute case clock and `live:true` time gating on the work phone were seeded by hand (clock 2026-02-11T14:14 or 2026-03-03T23:40), not played.
- `seen:` and `heard:` flags were set directly, not through IntersectionObserver or audio playback; those code paths were READ, not run.
- Hint ladders other than the `h_pass` text were not clicked through in the UI.
- Epilogue and alt-ending surfaces (`epi1`, `epi2`, `ending:alt`) were scanned for names only.
- No tests were added. `bash scripts/check.sh` was run for the repository, not for these findings.

## 6. Suggested next steps (none applied)

1. Decide SP-01: a Timeline gate on `req:r_contra` or `phase:6` for `tl_note`, and/or a `created`-line gate on the note.
2. Decide SP-02: whether the keyword search for Sehyun should wait for `phase:3`, or whether early lookup is welcome; either is a one-line `req` change on the two hidden records.
3. Decide SP-05: is phase 6 the intended moment for the card to name Seokjin?
4. Fix the French line for `poi:inv_namjoon:0`.
5. If any of SP-01 to SP-04 are changed, `validate-progression.cjs` and `test/solve.js` should be re-run, since several of these records are also solver inputs (see `CLUE-MATRIX.md`).

## 7. Status after the fixes (`claude/spoiler-fixes`)

Regression tests: `test/spoilers.js` (part of `scripts/check.sh`, runs on the release `_site/index.html`) asserts each fix is unavailable just before its trigger and available just after. `test/browser/spoilers.spec.js` is a Playwright check through the normal UI; it is not part of `check.sh` (CI has no Chrome). Run it with:

```
bash scripts/check.sh
(cd _site && python3 -m http.server 8765) &
node test/browser/spoilers.spec.js     # optional env: PLAYWRIGHT, CHROME, BASE_URL
```

| ID | Status | What changed |
|---|---|---|
| SP-01 | Fixed | Note `n_sjw_roof` is unchanged. Timeline entry `tl_note` (deploy-time gate in `progression.py`) now needs `view:n_sjw_roof` plus every condition that makes lead `r_contra` available (not its completion, which would be circular). `content/timeline.json` carries the source-level equivalent `view:n_sjw_roof`, `req:r_social`. |
| SP-02 | Fixed | `w_courier_2025` and `w_hanseong_stmt25` (the only hidden 2025 pages gated by `search:*`) now need the existing search condition AND a discovery of Sehyun: `heard:a_int_jk`, or `saved:`/`seen:` of `m:c_jt:name` or `m:c_jt:saw`, or `saved:`/`seen:`/`view:` of `n_tae_letter`. Those are the honest sources already used by `r_sehyun` and the people directory, minus the courier page itself and minus the plain search. Before discovery a search for `sehyun` simply finds the same ordinary pages as today (`w_maths`, `w_hanseong_robotics`), no "locked" message. The two name-mention pages and `c_jt` are unchanged. Note: the `search:` flag is still set by the search itself, so a player who searched first sees the article as soon as they discover Sehyun and search again (or re-open the results). |
| SP-03 | Open, by design | `c_jt` is the accepted honest route into `r_sehyun`. Not changed. |
| SP-04 | Fixed | Device card `devcard:sehyun` (`content/devices.json`, `sehyun.sub`) no longer names the releasing officer: "Imaged 16 Feb 2025 · released from the archive to this case" / "Copie du 16 févr. 2025 · versée à ce dossier depuis les archives". The "Hyung" call history is untouched. |
| SP-05 | Fixed | Lead card and first hint step of `r_contra` reworded without naming Seokjin; gate and accepted evidence unchanged (the test checks the accepted keys). Hint steps 2 and 3 are the escalating hints and still refer to the transfer-request message and the roof note without a name. |
| SP-06 | Open | In-world speculation; not changed. |
| SP-07 | Open, planned plant | Not changed. |
| SP-08, SP-09 | Open, as designed | Not changed. |
| SP-10 | Fixed | `poi:inv_namjoon:0`, "Assisting on 2026-HS-0211.": "Seconde Seokjin sur le dossier 2026-HS-0211." became "En renfort sur le dossier 2026-HS-0211." (it names the case, as the English does, and no longer garbles Seokjin into the phrase). |
