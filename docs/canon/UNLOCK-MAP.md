# Unlock map: devices, leads, events and interviews

> **December 14:** the first week now runs one suspect at a time, in the reader's order. Hoseok's backup, Taehyung's phone and every suspect interview arrive only with their chosen lead; `r_hoseok` is new; the Hidden album opens when the first week closes. See [INVESTIGATION-FLOW.md](INVESTIGATION-FLOW.md), which supersedes §3–§6 below for the first week.
>
> December 12 update. See [the release audit](AUDIT-2026-12.md) §13 and [current proof groups](EDITORIAL-111.md#release-proof-groups) for all 14 leads. This older reference predates the two optional motive leads and the expanded witness phones.

Status: analysis document for issue #5. No game content was changed to produce it.
Source: branch `claude/progression-map-draft` at `e816bcf` (base `main`). Everything below describes the **release build**: `scripts/check.sh` was run, `_site/index.html` was decoded (rows `NS_STORY_ROWS`, XOR key `hanseong-roof-0211`), and the conditions are the ones left after `progression.py` rewrote them at deploy time. Where the source tables in `content/*.json` differ from the release build, the release build is what is documented, and the difference is noted.

## 1. How progression works (the minimum you need)

The Evidence notebook shows 10% for each of the first nine story phases, 95% after the final choice and 100% once either epilogue finishes. Optional theory entries become available at 0%, 30% and 60%. Their contents belong to the player's save. Leaving a page blank, editing it or naming any suspect has no effect on story flags, proof requirements or endings.

- **Flags.** Everything is a flag in `NS.S.flags`. The ones used by the unlock chain:
  `dev:<device>` (device added to the case, set by an action `{"device": ...}`),
  `in:<device>` (device opened: swipe-up on a phone without a passcode, correct passcode otherwise),
  `visit:<device>` (the player switched to the device, even if still locked),
  `req:<lead>` (lead solved), `ev:<event>` (event fired), `phase:N`, `c:<dialogue>` / `c:<dialogue>:<option>`, `iv:<interview>`,
  `fullext`, `fullext_go`, `confronted`, `deduced`, `ask_*`, `askwhich`, `epi1`, `epi2`, `epiA1`, `epilogueDone`, `ending:canon|alt`.
  Discovery flags: `heard:<audio>`, `view:<record>`, `seen:<key>`, `saved:<key>`, `search:<keyword>`, `read:<conv>`, `solved:<note>`.
- **Conditions.** A requirement list is an AND of terms; inside a term `a|b|c` is an OR; `!x` is a negation. Engine: `NS.ok`, `NS.okReal` in `src/core.js` (events and leads always use `okReal`, so the author's "show everything" preview never fires them).
- **The release layer.** `progression.py` (run from `prepare-player.py`) adds discovery gates on top of the content tables. In the tables below, `found(a, b, ...)` stands for the helper `discovered(...)`: `saved:K | seen:K | view:ID` (messages and thread bubbles have no `view:` alternative). `heard:<audio>` needs **complete** playback coverage or every transcript line scrolled into view (see CLUE-MATRIX.md, section 1).
- **Case clock.** `NS.caseNow()` = the fictional case clock. It never reads the device. Messages, reports and interviews add minutes up to the stage limit in `meta.main.clockStages`. Anything on the live work phone (`seokjin_work`, `live: true`) whose `t` is later than the case clock is invisible. Only actions with a `clock` field move the anchor forward, so documents dated after 18:14 on 11 Feb (the cap) cannot appear by waiting: they appear when `r_last` jumps the clock to 13 Feb 23:10.
- **Pacing.** Action delays `d` are seconds. The release (`player-experience.js`) additionally queues Namjoon's messages with typing time, so real delays are longer than the nominal sums quoted here.

## 2. Devices (7)

| # | Device id | What it is | Added to the case (flag `dev:`) | How it is opened (flag `in:`) | What opening it triggers | Time / phase gates |
|---|---|---|---|---|---|---|
| 0 | `seokjin_work` | Det. Kim Seokjin's issued iPhone, the player's phone (`startDevice`, `live: true`) | Always present: `introDone` (boot.js after the content warning and brief) | Swipe up. No passcode, so `in:seokjin_work` is set by `finishUnlock()` on the first unlock | Nothing by itself. It is the host of the Evidence app (leads, interviews, board, people, timeline, deduction) and of the live Namjoon thread | Live phone: records with `t` after the case clock stay hidden (autopsy summary 11 Feb 22:05, librarian statement 12 Feb 09:40, summary 12 Feb 20:30, `n_sjw_todo` 12 Feb 21:00, recordings of 13 Feb, the 2025 file mail 19 Feb 23:55, ...). `a_int_*` recordings also need `req:r_last` |
| 1 | `jimin` | Park Jimin's iPhone, forensic image | Event `e_start` (`introDone`): after Namjoon's two texts the action `device: jimin` fires (nominal +9 s). Notification "Park Jimin's iPhone has been added to the case. Locked · six-digit passcode." | **Passcode `120214`** (6 digits; the little brother Jihyun's birthday, 14 Feb 2012, year-month-day). Keypad success sets `solved:pass:jimin` and `in:jimin`. Hint chain: lock-screen notification from "Jihyunie" ("its my birthday ... im gonna be 14", sent on Tuesday 10 Feb, "saturday"), Namjoon's text, passcode hint after 3 wrong tries (`passfail:jimin`), hint system `h_pass` | `e_unlock`: `phase:1`, Namjoon says "I'm in. 120214.", flag `ask_start` (dialogue `dl_start`). Opens lead `r_last` (needs `ev:e_unlock` + `in:jimin`) | `hiddenReq: req:r_photo` (Hidden album with `p_hidden_sehyun`, `p_hidden_list`); deleted items (`c_center` roof messages, `c_jt:handle`, `c_jh:draft`, `p_jk_lunch`) wait for `fullext` |
| 2 | `hoseok` | Jung Hoseok's partial iCloud backup (Messages, Photos, Notes, Calendar, Safari, Voice Memos) | Lead `r_last` success: action `device: hoseok` (nominal +15 s after the lead is solved). Same action list sets `phase:2` and moves the clock to 13 Feb 23:10, and posts the four interview summaries (documents gated by `heard:`) | No passcode: swipe up sets `in:hoseok` | `e_h_in` (`visit:hoseok | in:hoseok`): Namjoon points to the group chat. Opens leads `r_photo` and `r_yoongi` (both also need `phase:2` and a heard recording) and the follow-ups `iv_hoseok`, `iv_jaehyun`, `iv_yoongi` | `phase:2` |
| 3 | `taehyung` | Kim Taehyung's iPhone (handed over voluntarily) | Lead `r_photo` success: `phase:3`, clock to 14 Feb 15:20, action `device: taehyung` (nominal +18 s). Same list: Hidden-album notification on Jimin's phone | **Passcode `250216`** (6 digits). Riddle: Namjoon relays "It's the day I stopped being his friend"; the answer is in Jimin's **Messages > Archived** thread with Taehyung (`c_jt:end`, "don't text me again", 16 Feb 2025). Passcode hint text shows after 3 wrong tries; hint chain `h_tae`. Sets `solved:pass:taehyung`, `in:taehyung` | `e_t_in`: Namjoon "I'm in Taehyung's phone." Opens `r_alibi`, `r_sehyun`, `r_photo_date`, `iv_taehyung` | `phase:3` implied by the lead that adds it |
| 4 | `sehyun` | Choi Sehyun's archived 2025 iPhone (image CSH-2025-0215) | Lead `r_sehyun` success: `phase:4`, clock to 15 Feb 21:40, then action `device: sehyun` (nominal +36 s after the lead; Namjoon's recap texts come first), then flag `ask_sehyun` (dialogue `dl_sehyun`) | No passcode. Swipe up sets `in:sehyun` | `e_s_in`: Namjoon "I'm opening Sehyun's phone too." Opens `r_inst` and `iv_mingyu` (the latter also needs `req:r_sehyun`, `view:d_cctv_2025`, `heard:a_int_jk`) | Phone clock is 16 Feb 2025 09:00; social apps frozen at 15 Feb 2025 22:40; restricted contact "Hyung" and the `c_s_hyung` conversation are withheld until `req:r_family` |
| 5 | `seokjin` | Kim Seokjin's personal iPhone (forensic image, 3 Mar 2026) | Lead `r_contra` success: `phase:7`, clock 3 Mar 17:40 then 23:40, `d_tae_conf` delivered, then `device: seokjin` (nominal +39 s), then flag `ask_photos` (`dl_photos`) | No passcode. Swipe up sets `in:seokjin` | `e_sj_in` (`visit:seokjin | in:seokjin`): Namjoon texts "Did the lab finish with my phone?". Opens `r_family`, `r_duty_copy`, board pin `pin_seokjin` and the links `ln_brother`, `ln_thatnight` | `c_s_hyung` (Seokjin <-> Sehyun, 43 messages) is `withheld` and `req`-gated on `req:r_family`; the Messages list shows a "Restricted contact · Encrypted conversation · waiting for lab release" row on this phone and on Sehyun's. Everything else on the phone is visible on first open (see spoiler-audit.md, SP-02) |
| 6 | `namjoon` | Det. Kim Namjoon's phone (epilogue) | Event `e_epi2` (canon: `epi1` -> `epi2`) or `e_epiA1` (alt): last action `device: namjoon` (nominal +54 s / +49 s) | No passcode, swipe up sets `in:namjoon` | Nothing downstream; it only has to be reachable (`validate-progression.cjs` asserts every device is reached) | After `epilogueDone` |

Passcode mechanics (`src/os.js`): `needsCode()` is true while the device has `passcode` and `in:<id>` is unset. A correct code calls `finishUnlock()`; a wrong code increments `D.tries`, the hint text appears at 3 tries, and the flag `passfail:<id>` is set at exactly 3. There is no lockout.

The passcode riddles are chained to content, which matters for spoilers: the Taehyung code is only discoverable by reading the Jimin-Taehyung archived thread, and that thread also contains "his name was choi sehyun" (`c_jt:name`, 09:38) and "you, mingyu and jaehyun. going into the main building around 11. right before the ambulances" (`c_jt:saw`).

## 3. Phases and the case clock

| Phase | Set by | Clock anchor set at the same time | What it opens |
|---|---|---|---|
| 1 | `e_unlock` | none | (display status only) |
| 2 | `r_last` | 13 Feb 23:10 | `r_photo`, `r_yoongi`, summaries `d_stmt_*` (also need `heard:`), `iv_jaehyun`, `iv_yoongi`; time-gated work-phone documents appear |
| 3 | `r_photo` | 14 Feb 15:20 | board slots `sl_2058b`, `sl_2106`, `sl_2152` (Taehyung/Jungkook night) |
| 4 | `r_sehyun` | 15 Feb 21:40 | status text only |
| 5 | `r_inst` | 18 Feb 15:10 | `d_file2025` on the work phone, event `e_nj_file` (clock then jumps to 19 Feb 23:58, `ml_sjw_nj` arrives) |
| 6 | `r_social` | 21 Feb 02:58 | `d_cctv_2025`, `d_access_log` |
| 7 | `r_contra` | 3 Mar 17:40, 23:40 | `d_tae_conf`, `a_tae_conf` (also need `heard:`), personal phone |
| 8 | `r_night` | none | status text only |
| 9 | `e_confront` | 10 Mar 18:45, 13 Mar 23:00 | final-report mail |
| 10 | `e_epi2` / `e_epiA1` | 14 Sep 16:20 | epilogue |

Other clock jumps without a phase: `deduction` success (4 Mar 02:51, 03:58, 04:20, then `confronted`), `e_final_ask` (13 Mar 23:40), `dl_final` (canon 13 Mar 23:58; alt 14 Mar 09:40), `e_epi1` (16, 18, 23 Mar), `e_epi2` (6 Apr).

## 4. Leads (12)

Order, release-build gate, and success effects. `found(...)` as defined above.

| Order | Id | Title | Gate (all terms required) | Success effects |
|---|---|---|---|---|
| 1 | `r_last` | His last evening | `ev:e_unlock`<br>`in:jimin` | phase 2; clock 02-13T23:10; **device `hoseok`**; doc `d_stmt_tae`,`d_stmt_jk`,`d_stmt_hoseok`,`d_stmt_yoongi` |
| 2 | `r_photo` | The cafeteria photo | `phase:2`<br>`in:hoseok`<br>`heard:a_int_jk` | notify “The lab has opened the Hidden album on Park Jimin’s iPhone.…”; phase 3; clock 02-14T15:20; **device `taehyung`** |
| 3 | `r_yoongi` | Min Yoongi’s part | `phase:2`<br>`in:hoseok`<br>`heard:a_int_yoongi` | (none: side lead, nothing downstream) |
| 4 | `r_alibi` | The night of February 10 | `in:taehyung`<br>`heard:a_int_tae` | (none: side lead, nothing downstream) |
| 5 | `r_sehyun` | Choi Sehyun | `req:r_photo`<br>`read:c_jt OR view:d_stmt_jk OR view:n_tae_letter OR search:sehyun OR heard:a_int_jk`<br>`in:taehyung`<br>`req:r_alibi`<br>`heard:a_int_jk`<br>`found(m:c_jt:saw, m:c_jt:name, notes:n_tae_letter)` | phase 4; clock 02-15T21:40; **device `sehyun`**; flag `ask_sehyun` |
| 6 | `r_inst` | What the school knew | `in:sehyun`<br>`found(mails:ml_s_transfer, mails:ml_s_counsel1, mails:ml_s_counsel2, notes:n_s_transfer, photos:p_s_transfer)` | phase 5; clock 02-18T15:10 |
| 7 | `r_social` | What the 2025 file missed | `ev:e_nj_file`<br>`view:d_file2025` | phase 6; clock 02-21T02:58; doc `d_cctv_2025`; doc `d_access_log` |
| 8 | `r_contra` | Something doesn’t add up | `req:r_social`<br>`view:d_cctv_2025`<br>`view:d_access_log`<br>`req:r_yoongi`<br>`iv:iv_hoseok`<br>`iv:iv_jaehyun`<br>`iv:iv_yoongi`<br>`iv:iv_taehyung`<br>`iv:iv_mingyu`<br>`heard:a_int_kang`<br>`heard:a_int_hoseok`<br>`heard:a_int_tae`<br>`heard:a_int_jk`<br>`heard:a_int_yoongi` | phase 7; clock 03-03T17:40; doc `d_tae_conf`; clock 03-03T23:40; **device `seokjin`**; flag `ask_photos` |
| 9 | `r_family` | Who was “Hyung”? | `in:seokjin`<br>`heard:a_tae_conf`<br>`heard:a_sj_vm_s`<br>`view:d_tae_conf` | notify “Family records for CSH-2025-0215 released at the request of …”; flag `fullext_go` |
| 10 | `r_night` | February 10 | `fullext`<br>`heard:a_sj_parking`<br>`view:d_registry`<br>`view:d_parking`<br>`view:d_guard2`<br>`found(m:c_jh:draft)` | phase 8 |
| 11 | `r_photo_date` | The date on the car photo | `in:taehyung`<br>`found(posts:ch_carcorr, posts:ch_carsalllook)` | (none: side lead, nothing downstream) |
| 12 | `r_duty_copy` | Two versions of a rota | `in:seokjin`<br>`found(cal:ev_sjw_off, cal:ev_desk_rota, cal:ev_sj_off, m:c_sjw_chief:extra_rota)` | (none: side lead, nothing downstream) |

### 4.1 What the release build adds to each gate

| Kind | Id | Gate in `content/*.json` | Terms added by `progression.py` |
|---|---|---|---|
| lead | `r_last` | `ev:e_unlock` | `in:jimin` |
| lead | `r_photo` | `phase:2` | `in:hoseok`<br>`heard:a_int_jk` |
| lead | `r_yoongi` | `phase:2` | `in:hoseok`<br>`heard:a_int_yoongi` |
| lead | `r_alibi` | `in:taehyung` | `heard:a_int_tae` |
| lead | `r_sehyun` | `req:r_photo`, `read:c_jt\|view:d_stmt_jk\|view:n_tae_letter\|search:sehyun\|heard:a_int_jk` | `in:taehyung`<br>`req:r_alibi`<br>`heard:a_int_jk`<br>`found(m:c_jt:saw, m:c_jt:name, notes:n_tae_letter)` |
| lead | `r_inst` | `in:sehyun` | `found(mails:ml_s_transfer, mails:ml_s_counsel1, mails:ml_s_counsel2, notes:n_s_transfer, photos:p_s_transfer)` |
| lead | `r_social` | `ev:e_nj_file` | `view:d_file2025` |
| lead | `r_contra` | `req:r_social` | `view:d_cctv_2025`<br>`view:d_access_log`<br>`req:r_yoongi`<br>`iv:iv_hoseok`<br>`iv:iv_jaehyun`<br>`iv:iv_yoongi`<br>`iv:iv_taehyung`<br>`iv:iv_mingyu`<br>`heard:a_int_kang`<br>`heard:a_int_hoseok`<br>`heard:a_int_tae`<br>`heard:a_int_jk`<br>`heard:a_int_yoongi` |
| lead | `r_family` | `in:seokjin` | `heard:a_tae_conf`<br>`heard:a_sj_vm_s`<br>`view:d_tae_conf` |
| lead | `r_night` | `fullext` | `heard:a_sj_parking`<br>`view:d_registry`<br>`view:d_parking`<br>`view:d_guard2`<br>`found(m:c_jh:draft)` |
| lead | `r_photo_date` | `in:taehyung` | `found(posts:ch_carcorr, posts:ch_carsalllook)` |
| lead | `r_duty_copy` | `in:seokjin` | `found(cal:ev_sjw_off, cal:ev_desk_rota, cal:ev_sj_off, m:c_sjw_chief:extra_rota)` |
| interview | `iv_hoseok` | `req:r_last` | `in:hoseok`<br>`heard:a_int_hoseok`<br>`found(m:c_center:bitmuch, m:c_center:n42, m:c_center:n43, m:c_jh:n13, m:c_jh:n17, m:c_jh:n23, m:c_jh:n24, notes:n_h_night, notes:n_h_memorial, notes:n_j_eco)` |
| interview | `iv_jaehyun` | `phase:2` | `in:hoseok`<br>`heard:a_int_jk`<br>`found(m:c_center:post, m:c_center:n38, m:c_center:down, m:c_j_jaehyun_dm:n1, m:c_j_jaehyun_dm:n3)`<br>`found(m:c_center:cap)` |
| interview | `iv_yoongi` | `phase:2` | `in:hoseok`<br>`heard:a_int_yoongi`<br>`found(m:c_yoongi:n5, m:c_yoongi:n6, m:c_yoongi:lucky, m:c_yoongi:decisions, m:c_ht:hosp, m:c_ht:n2, m:c_ht:callone, m:c_ht:icant, m:c_jt:couldhave, m:c_jt:n11, m:c_jt:scares, m:c_ty:n1, m:c_ty:n2)` |
| interview | `iv_taehyung` | `in:taehyung` | `heard:a_int_tae`<br>`req:r_photo`<br>`found(m:c_tk:calc1, m:c_tk:n17, m:c_tk:calc2, m:c_tk:n22, m:c_tk:n24, m:c_tk:minho, m:c_tk:calc3, m:c_tk:extra_call_desk, m:c_tk:extra_end_call)` |
| interview | `iv_mingyu` | `req:r_sehyun` | `in:sehyun`<br>`view:d_cctv_2025`<br>`heard:a_int_jk`<br>`found(m:c_jt:saw, m:c_center:roof1, m:c_center:roof2, m:c_center:insane, m:c_center:deletethat, docs:d_cctv_2025, photos:p_hidden_list)` |

Notes:
- `r_photo_date` and `r_duty_copy` are side leads: they have an empty `success`, nothing in the story depends on them, and they are solved by the canonical solver only because their evidence is lying around.
- The gate of `r_contra` is the widest in the game: it needs **all five** follow-up interviews (`iv:*`, which require actually breaking each press step) and **all five** first interview recordings fully heard.
- `r_family` does not wait for any lead: its gate is `in:seokjin` + three discoveries. Its success sets `fullext_go` (which fires `e_fullext`) and posts the restricted-records notification. The unlock of `c_s_hyung` and of `d_registry` is by `req:r_family` in the records themselves.
- `r_night` waits for `fullext`, which `e_fullext` sets 12 s (nominal) after `r_family`.

## 5. Events (17 in the release build)

`e_recordings_reviewed` does not exist in `content/events.json`: `progression.py` adds it (and removes the `ask_leads` flag from the success list of `r_last`), so the first lead choice now waits for the player to have heard two recordings.

| Event | When | Effects |
|---|---|---|
| `e_start` | `introDone` | **device `jimin`** |
| `e_unlock` | `in:jimin` | phase 1; flag `ask_start` |
| `e_h_in` | `visit:hoseok OR in:hoseok` | Namjoon messages only |
| `e_t_in` | `in:taehyung` | Namjoon messages only |
| `e_s_in` | `visit:sehyun OR in:sehyun` | Namjoon messages only |
| `e_nj_file` | `phase:5` | clock 02-19T23:58 |
| `e_sj_in` | `visit:seokjin OR in:seokjin` | Namjoon messages only |
| `e_fullext` | `fullext_go` | flag `fullext`; notify “Full extraction of Park Jimin’s iPhone complete (requested b…”; notify “Det. Kim Namjoon added 3 documents to Case Files: lab note, …” |
| `e_confront` | `confronted` | phase 9; clock 03-10T18:45; clock 03-13T23:00; notify “Final report — 2026-HS-0211 · 2 attachments…” |
| `e_doubt1` | `view:d_nj_official & view:d_nj_conf & ev:e_confront & nj_doubt1` | Namjoon messages only |
| `e_doubt2` | `view:d_nj_official & view:d_nj_conf & ev:e_confront & nj_doubt2` | Namjoon messages only |
| `e_doubt3` | `view:d_nj_official & view:d_nj_conf & ev:e_confront & nj_doubt3` | Namjoon messages only |
| `e_final_ask` | `ev:e_confront & view:d_nj_official & view:d_nj_conf` | clock 03-13T23:40; flag `askwhich` |
| `e_epi1` | `epi1` | clock 03-16T08:20; notify “Footage from 2025 Hanseong death surfaces after anonymous ti…”; clock 03-18T10:05; notify “Mayor Park Geunhee resigns…”; notify “An independent review, a counsellor for scholarship students…”; clock 03-23T12:45; flag `epi2` |
| `e_epi2` | `epi2` | clock 04-06T08:41; phase 10; clock 09-14T16:20; notify “Six months on, Hanseong remembers Choi Sehyun…”; flag `epilogueDone`; **device `namjoon`** |
| `e_epiA1` | `epiA1` | notify “Detective arrested in death of mayor’s son…”; clock 03-16T08:20; notify “Footage from 2025 Hanseong death surfaces after anonymous ti…”; phase 10; clock 09-14T16:20; notify “Trial of former detective to open next month…”; flag `epilogueDone`; **device `namjoon`** |
| `e_recordings_reviewed` | `req:r_last & heard:a_int_jk & heard:a_int_yoongi` | flag `ask_leads` |

Dialogues (`dialogues` table, 5 records, Namjoon thread): `dl_start` (flag `ask_start`), `dl_leads` (`ask_leads`), `dl_sehyun` (`ask_sehyun`), `dl_photos` (`ask_photos`), `dl_final` (`askwhich`). Options with a doubt flag set `nj_doubt1|2|3` for `e_doubt1|2|3`. The canonical solver takes the `canon` option everywhere; `dl_final` option "Say nothing" sets `ending:canon` + `epi1`; "The true one." sets `ending:alt` + `epiA1`.

## 6. Follow-up interviews (5)

`iv:<id>` is set when **every** press step has been broken by presenting an accepted saved item ("Let it go" skips a step and forfeits the interview until restarted). The interview list only shows interviews whose gate passes (`NS.okReal(iv.req)`).

| Interview | Title | Gate | Press steps | Result |
|---|---|---|---|---|
| `iv_hoseok` | Follow-up · Jung Hoseok | `req:r_last`<br>`in:hoseok`<br>`heard:a_int_hoseok`<br>`found(m:c_center:bitmuch, m:c_center:n42, m:c_center:n43, m:c_jh:n13, m:c_jh:n17, m:c_jh:n23, m:c_jh:n24, notes:n_h_night, notes:n_h_memorial, notes:n_j_eco)` | 1 (`kind`) | sets `iv:iv_hoseok` when every press step is broken; unlocks `d_iv_hoseok` in Case Files |
| `iv_jaehyun` | Follow-up · Lee Jaehyun | `phase:2`<br>`in:hoseok`<br>`heard:a_int_jk`<br>`found(m:c_center:post, m:c_center:n38, m:c_center:down, m:c_j_jaehyun_dm:n1, m:c_j_jaehyun_dm:n3)`<br>`found(m:c_center:cap)` | 2 (`posted`, `caption`) | sets `iv:iv_jaehyun` when every press step is broken; unlocks `d_iv_jaehyun` in Case Files |
| `iv_yoongi` | Follow-up · Min Yoongi | `phase:2`<br>`in:hoseok`<br>`heard:a_int_yoongi`<br>`found(m:c_yoongi:n5, m:c_yoongi:n6, m:c_yoongi:lucky, m:c_yoongi:decisions, m:c_ht:hosp, m:c_ht:n2, m:c_ht:callone, m:c_ht:icant, m:c_jt:couldhave, m:c_jt:n11, m:c_jt:scares, m:c_ty:n1, m:c_ty:n2)` | 1 (`july`) | sets `iv:iv_yoongi` when every press step is broken; unlocks `d_iv_yoongi` in Case Files |
| `iv_taehyung` | Follow-up · Kim Taehyung | `in:taehyung`<br>`heard:a_int_tae`<br>`req:r_photo`<br>`found(m:c_tk:calc1, m:c_tk:n17, m:c_tk:calc2, m:c_tk:n22, m:c_tk:n24, m:c_tk:minho, m:c_tk:calc3, m:c_tk:extra_call_desk, m:c_tk:extra_end_call)` | 1 (`alibi`) | sets `iv:iv_taehyung` when every press step is broken; unlocks `d_iv_taehyung` in Case Files |
| `iv_mingyu` | Follow-up · Kim Mingyu | `req:r_sehyun`<br>`in:sehyun`<br>`view:d_cctv_2025`<br>`heard:a_int_jk`<br>`found(m:c_jt:saw, m:c_center:roof1, m:c_center:roof2, m:c_center:insane, m:c_center:deletethat, docs:d_cctv_2025, photos:p_hidden_list)` | 1 (`night2025`) | sets `iv:iv_mingyu` when every press step is broken; unlocks `d_iv_mingyu` in Case Files |

The press steps and their accepted evidence are in CLUE-MATRIX.md, section 4.

## 7. Dependency diagram (as the release build runs)

Solid arrows are hard requirements; labels name the flag or mechanism. Phase numbers and clock jumps are listed in section 3.

```mermaid
flowchart TD
  classDef dev fill:#dbeafe,stroke:#1d4ed8,color:#0b1b4d
  classDef req fill:#fef3c7,stroke:#b45309,color:#451a03
  classDef evt fill:#e5e7eb,stroke:#4b5563,color:#111827
  classDef iv fill:#dcfce7,stroke:#15803d,color:#052e16
  classDef gate fill:#fce7f3,stroke:#be185d,color:#500724
  classDef fin fill:#ede9fe,stroke:#6d28d9,color:#2e1065

  START(["introDone"]):::evt
  W(["seokjin_work<br/>start phone<br/>swipe up: in:seokjin_work"]):::dev
  START --> W
  START --> E_START["e_start<br/>Namjoon texts"]:::evt
  E_START -->|"device +9 s"| J(["jimin<br/>passcode 120214<br/>in:jimin"]):::dev
  J --> E_UNLOCK["e_unlock<br/>phase 1, ask_start"]:::evt
  E_UNLOCK --> DL_START{{"dl_start"}}
  E_UNLOCK --> R_LAST["r_last<br/>His last evening"]:::req
  J --> R_LAST

  R_LAST -->|"device, phase 2<br/>clock 13 Feb 23:10"| H(["hoseok backup<br/>swipe up: in:hoseok"]):::dev
  R_LAST -->|"req:r_last unlocks"| AUD["5 interview recordings<br/>a_int_jk tae hoseok yoongi kang<br/>heard = full coverage"]:::gate
  R_LAST -->|"summaries need heard"| DSTMT["d_stmt_* summaries"]:::gate
  H --> E_HIN["e_h_in"]:::evt
  AUD --> E_REC["e_recordings_reviewed<br/>heard jk and yoongi<br/>release only"]:::evt
  E_REC --> DL_LEADS{{"dl_leads"}}

  H --> IV_HO["iv_hoseok"]:::iv
  H --> IV_JA["iv_jaehyun"]:::iv
  H --> IV_YO["iv_yoongi"]:::iv
  AUD -->|"heard hoseok"| IV_HO
  AUD -->|"heard jk"| IV_JA
  AUD -->|"heard yoongi"| IV_YO

  H --> R_PHOTO["r_photo<br/>cafeteria photo"]:::req
  AUD -->|"heard jk"| R_PHOTO
  H --> R_YOONGI["r_yoongi"]:::req
  AUD -->|"heard yoongi"| R_YOONGI
  R_PHOTO -->|"device, phase 3<br/>clock 14 Feb 15:20<br/>Hidden album opens"| T(["taehyung<br/>passcode 250216<br/>riddle: archived thread<br/>in:taehyung"]):::dev
  J -.->|"answer: c_jt:end<br/>Messages > Archived"| T

  T --> E_TIN["e_t_in"]:::evt
  T --> R_ALIBI["r_alibi"]:::req
  AUD -->|"heard tae"| R_ALIBI
  T --> IV_TA["iv_taehyung"]:::iv
  AUD -->|"heard tae"| IV_TA
  R_PHOTO --> IV_TA
  T --> R_PDATE["r_photo_date<br/>side lead"]:::req

  R_PHOTO --> R_SEHYUN["r_sehyun<br/>Choi Sehyun"]:::req
  R_ALIBI --> R_SEHYUN
  T --> R_SEHYUN
  R_SEHYUN -->|"device, phase 4<br/>clock 15 Feb 21:40<br/>ask_sehyun"| S(["sehyun archived phone<br/>swipe up: in:sehyun"]):::dev
  R_SEHYUN --> DL_SEHYUN{{"dl_sehyun"}}
  S --> E_SIN["e_s_in"]:::evt
  S --> R_INST["r_inst<br/>what the school knew"]:::req
  R_INST -->|"phase 5<br/>clock 18 Feb"| E_NJFILE["e_nj_file<br/>phase:5, clock 19 Feb 23:58<br/>2025 file mail"]:::evt
  E_NJFILE --> D_FILE["view d_file2025"]:::gate
  D_FILE --> R_SOCIAL["r_social<br/>what the 2025 file missed"]:::req
  E_NJFILE --> R_SOCIAL
  R_SOCIAL -->|"phase 6<br/>clock 21 Feb 02:58"| D_CCTV["view d_cctv_2025<br/>view d_access_log"]:::gate

  S --> IV_MI["iv_mingyu"]:::iv
  R_SEHYUN --> IV_MI
  D_CCTV --> IV_MI
  AUD -->|"heard jk"| IV_MI
  AUD -->|"heard jk"| R_SEHYUN

  R_SOCIAL --> R_CONTRA["r_contra<br/>something does not add up"]:::req
  D_CCTV --> R_CONTRA
  R_YOONGI --> R_CONTRA
  IV_HO --> R_CONTRA
  IV_JA --> R_CONTRA
  IV_YO --> R_CONTRA
  IV_TA --> R_CONTRA
  IV_MI --> R_CONTRA
  AUD -->|"all 5 heard"| R_CONTRA
  R_CONTRA -->|"device, phase 7<br/>clock 3 Mar<br/>ask_photos"| SJ(["seokjin personal phone<br/>swipe up: in:seokjin<br/>c_s_hyung withheld"]):::dev
  R_CONTRA -->|"doc d_tae_conf"| D_TC["view d_tae_conf<br/>heard a_tae_conf"]:::gate
  R_CONTRA --> DL_PHOTOS{{"dl_photos"}}

  SJ --> E_SJIN["e_sj_in"]:::evt
  SJ --> R_DUTY["r_duty_copy<br/>side lead"]:::req
  SJ --> R_FAMILY["r_family<br/>Who was Hyung"]:::req
  D_TC --> R_FAMILY
  SJ -->|"heard a_sj_vm_s"| R_FAMILY
  R_FAMILY -->|"fullext_go<br/>+12 s"| E_FULLEXT["e_fullext<br/>flag fullext"]:::evt
  R_FAMILY -->|"unlocks c_s_hyung<br/>d_registry"| D_REG["view d_registry"]:::gate
  E_FULLEXT --> D_NIGHT["view d_parking, d_guard2<br/>c_jh draft<br/>heard a_sj_parking"]:::gate
  SJ -->|"a_sj_parking memo"| D_NIGHT
  D_NIGHT --> R_NIGHT["r_night<br/>February 10"]:::req
  D_REG --> R_NIGHT
  R_NIGHT -->|"phase 8"| DED["deduction<br/>Reconstruct the case"]:::req
  R_FAMILY --> DED
  R_CONTRA --> DED
  DED -->|"clock 4 Mar<br/>flag confronted"| E_CONF["e_confront<br/>phase 9, final reports mail"]:::evt
  E_CONF --> E_FINAL["e_final_ask<br/>view d_nj_official and d_nj_conf"]:::evt
  E_FINAL --> DL_FINAL{{"dl_final"}}
  DL_FINAL -->|"Say nothing"| END_C["ending:canon<br/>epi1"]:::fin
  DL_FINAL -->|"The true one."| END_A["ending:alt<br/>epiA1"]:::fin
  END_C --> E_EPI1["e_epi1 then e_epi2<br/>phase 10"]:::evt
  END_A --> E_EPIA["e_epiA1<br/>phase 10"]:::evt
  E_EPI1 -->|"device +54 s"| NJ(["namjoon epilogue phone<br/>swipe up: in:namjoon"]):::dev
  E_EPIA -->|"device +49 s"| NJ
```

## 8. Observations for the lead developer

1. **The first phone is the only one whose unlock is not a swipe.** Jimin and Taehyung need passcodes; Hoseok, Sehyun, Seokjin (personal) and Namjoon open with a swipe, so `in:<device>` there is simply "the player went to the phone".
2. **Taehyung's unlock forces the Sehyun name.** The riddle answer lives in the same Jimin-Taehyung archived thread that names Sehyun (`c_jt:name`) and puts Jimin, Mingyu and Jaehyun at the Main Building on the night (`c_jt:saw`). `r_sehyun` accepts exactly those messages as proof, so the lead is solvable from material the player must read to unlock Taehyung. That thread is on Jimin's phone from `in:jimin`, three leads earlier.
3. **Release-only gates.** These do not exist in `content/*.json` and only appear in the build: the extra terms in the `req` of every lead and follow-up interview (table 4.1) and of `deduction` (source gate is only `req:r_night`); the `heard:` gates on `d_stmt_*`, `d_tae_conf` and on the five `a_int_*` recordings (`req:r_last`); every board pin, link and slot gate; every timeline gate; the `characters.known` conditions; the `poi` line gates; the `hints` gates (copied from the leads). Editing a record's `req` in the Writer therefore has no effect on these unless `progression.py` is changed too.
4. **Stale branch of logic to watch:** `progression.py` removes `ask_leads` from `r_last` and re-adds it from `e_recordings_reviewed`. The source event text in `content/requests.json` ("Two things I keep coming back to. ...") is replaced at deploy by "The interview recordings are on your work phone. Review them before we decide which leads to follow."
5. **Dead ends are intentional:** `r_photo_date`, `r_duty_copy` (no success actions), `ev_*` calendar clues, and `c_s_hyung` conversation messages that are only evidence for the deduction.

Verified by running: `scripts/check.sh` passes; `NS.solve({path:'canon'|'alt'})` on the release rows reaches every lead, every follow-up, all 7 devices, and both endings; per-device and per-lead flag order in sections 2-4 comes from an instrumented copy of the solver (flag order `introDone`, `dev:jimin`, `in:jimin`, `req:r_last`, `dev:hoseok`, ..., `in:namjoon`).

### Optional supplemental phones (#57)
See [WITNESS-PHONES.md](WITNESS-PHONES.md). Two limited images follow the archived footage and both existing witness follow-ups; no required lead depends on them. Two additional initial recordings appear after r_last without adding heard gates to the main path.
