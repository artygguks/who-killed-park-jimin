# Investigation flow: one active lead, sourced knowledge

December 14 overhaul. This file describes how the Reader paces the case now. It supersedes the lead-order parts of [UNLOCK-MAP.md](UNLOCK-MAP.md) §3–§6 and the "both recordings, then choose" staging from #167. The full event-by-event chronology stays in [TIMELINE.md](TIMELINE.md).

## 1. The rule

The reader investigates one suspect at a time.

* **Discovering** a clue (reading it) and **flagging** it (saving it to Evidence) never opens anything. A saved clue that belongs to a lead the reader has not chosen yet is shown orange, "Potentially useful later", and stays in Evidence.
* **Pursuing** a lead happens only when the reader chooses it in Messages with Namjoon. The choice hands over that suspect's interview recording and, where there is one, his phone. Nothing else opens.
* When the active lead has been reported, Namjoon asks what next. The reader picks from the leads that are still pending. Leads already reported stay open for revisiting: their follow-up interviews, side leads and evidence do not close.
* Evidence found early is credited the moment its lead opens. The reader never has to find it again.

## 2. Timeline A: what happened (canonical, abridged)

| When | What | Source |
|---|---|---|
| Jul 2024 | Sea-house party. A sophomore overdoses on what Yoongi supplied; Jimin refuses to call a hospital. Jimin keeps screenshots. | `c_ht`, `c_yoongi`, `p_j_y_shot1` |
| Oct 2024 – Jan 2025 | Jimin's table mocks Choi Sehyun; the "unfiltered" account posts him. | `c_center`, `po_u_2024` |
| 15 Feb 2025, 22:38–23:23 | Mingyu, Jaehyun and Jimin follow Sehyun into the Main Building; the group chat is cleared; Sehyun falls. | `c_center:roof1…deletethat`, `d_cctv_2025` |
| 16–18 Feb 2025 | Jimin's cover story; Taehyung cuts him off ("the day I stopped being his friend", 16 Feb). Case closed in three days. | `p_hidden_list`, `c_jt:end`, `d_file2025` |
| 27 Jan 2026 | Jungkook photographed eating alone; Jaehyun posts, Jimin captions, Taehyung gets it taken down. | `c_center:post/cap/down` |
| 7–10 Feb 2026 | Yoongi refuses Jimin's party; Jimin presses him with the July screenshots. Jimin and Hoseok argue about the audition on the 20th. | `c_yoongi`, `c_jh:mot_h1–7` |
| 10 Feb 2026, 19:41–21:47 | Seokjin's car in the east lot. Jimin leaves the library alone a little after 21:00. Hoseok arrives 21:12. Seokjin takes Jimin to the roof (~21:20). | `d_parking`, `c_jh:here`, `d_guard2` |
| 11 Feb 2026, 05:20 | Jimin found in the courtyard. Seokjin leads the case; Namjoon interviews witnesses on the 11th and 13th. | `d_inc_report`, `a_int_*` |

Nothing in this table moved. Dates on evidence are the dates the events happened, whatever order the reader finds them in.

## 3. Timeline B: how Seokjin finds out

Case-clock anchors are in brackets. The order inside the first week is the reader's.

1. **Jimin's phone** [11 Feb 14:14]. Unlock with the keypad, report to Namjoon (`dl_report_jimin`), prove the last evening (`r_last`).
   * Seokjin reports the library **and** that Jimin had asked Hoseok to come by: Seokjin found that in Jimin's messages.
   * Namjoon answers on the 11th only with what he knows then ("Hoseok's on my list").
   * The clock moves to [13 Feb 23:10]. Namjoon reports Hoseok's interview of that afternoon, says Hoseok gave the lab a backup, and describes the two other people who stood out in his interviews. **No recording and no phone is handed over.** He asks who to start with.
2. **The first week** (one lead at a time, reader's order):

   | Lead | Chosen in | Handed over on choice | Report | Pending after the report |
   |---|---|---|---|---|
   | Jungkook and the photo | `dl_leads` or `dl_next_*` | Jungkook's interview | `r_photo` | Jaehyun's interview and follow-up (`iv_jaehyun`) |
   | Yoongi | `dl_leads` or `dl_next_*` | Yoongi's interview | `r_yoongi` | `iv_yoongi`, `r_y_motive`; his alibi waits for Min Corporation |
   | Taehyung (offered after the photo report) | `dl_next_*` | his phone (riddle) [14 Feb 15:20] and his interview | `r_alibi` | `iv_taehyung`, `r_photo_date`, `iv_jungkook` |
   | Hoseok | `dl_next_*` | his backup [14 Feb 09:30] and his interview | `r_hoseok` (new) | `iv_hoseok` and its supplements |

   Namjoon's transition prompts (`e_next_1–3`) arrive only when no lead is active, each once.
3. **End of the first week** (`e_sehyun_stage`, after all four reports). Namjoon sums up: everyone had a reason to be angry, nothing puts anyone on the roof. The lab opens Jimin's Hidden album. `r_sehyun` opens once the reader has seen what ties Jimin to Sehyun.
4. **Choi Sehyun** onward is unchanged: Sehyun's phone [15 Feb 21:40], what the school knew, the 2025 file [19 Feb], the footage and access log [21 Feb], Mingyu, the optional witness phones (now one at a time: Jaehyun's, then Mingyu's once Jaehyun's is opened), Taehyung's statement and Seokjin's personal phone [3 Mar], the family records, the full extraction, the reconstruction, both endings.

## 4. State model (existing flags, no parallel system)

| Concept | Where it lives |
|---|---|
| Undiscovered / discovered | no flag / `seen:<key>`, `view:<id>`, `heard:<audio>` |
| Flagged | `saved:<key>` plus `NS.S.saved`; colour from `NS.evidenceStatus` (green ready now, orange a pending lead, red not relevant, grey used) |
| Pending lead | offered as an option of the next `dl_next_*` (option `req`) |
| Active lead | `lead_<x>_open` without `lead_<x>_reported` (x = `photo`, `yoongi`, `tae`, `hoseok`) |
| Unlocked content | `dev:<phone>`, recording and document `req`, lead and interview `req` |
| Discussed | the report's success messages; `lead_<x>_reported` |
| Used | `NS.S.evidenceUsed` |
| Temporarily exhausted / revisit later | a reported lead's follow-up and side leads stay open; Yoongi's alibi arrives with `e_y_alibi` |
| Completed stage | `req:<lead>`, `iv:<interview>`, `sehyun_stage` |

Saves from before this change (`sequenceRevision` < 3) are migrated in `normalizeSave`: anything a reader already had stays; a phone already handed over keeps its lead open; a reader past Choi Sehyun has the first week marked closed and no transition is replayed.

## 5. Dependency map (first week)

```mermaid
flowchart TD
  RL["r_last<br/>library + Hoseok"] --> CH{{"dl_leads<br/>Jungkook or Yoongi"}}
  CH -->|photo| P["Jungkook's interview"] --> RP["r_photo"] --> JAE["Jaehyun's interview + iv_jaehyun"]
  CH -->|yoongi| Y["Yoongi's interview"] --> RY["r_yoongi"] --> IY["iv_yoongi · r_y_motive"]
  RP --> T1{{"dl_next_*"}}
  RY --> T1
  T1 -->|"tae (after the photo)"| T["Taehyung's phone + interview"] --> RA["r_alibi"] --> IT["iv_taehyung · r_photo_date"]
  T1 -->|hoseok| H["Hoseok's backup + interview"] --> RH["r_hoseok"] --> IH["iv_hoseok"]
  T1 -->|"photo / yoongi (the one not taken)"| CH2["as above"]
  RP & RY & RA & RH --> SE["e_sehyun_stage<br/>Hidden album"] --> RS["r_sehyun"]
```

## 6. Who knows what (first week)

| Line | Speaker | Source that makes it possible |
|---|---|---|
| "He'd asked Hoseok to come by after nine…" | Seokjin | Jimin's messages, 20:47 and 21:12 (the reader's proof for `r_last`) |
| "Hoseok came in this afternoon…" | Namjoon | his own interview with Hoseok, 13 Feb 15:40; sent after the clock reaches 13 Feb |
| "Two others stood out…" | Namjoon | his own interviews with Jungkook (11 Feb) and Yoongi (13 Feb) |
| "When I interviewed him, he said Jimin got what he deserved" | Namjoon | his interview with Taehyung, 11 Feb |
| "I checked with the dorm office…" | Namjoon | his own request for keycard data |
| "He wrote to the counselling office…" | Seokjin | Sehyun's mail, found by the reader (was Namjoon) |
| "Why tell Hoseok someone killed him?" (to Yoongi) | Seokjin | only offered once the reader has seen Yoongi's text in Hoseok's backup |

## 7. Progress

`NS.storyPoints()` counts weighted milestones; the percentage is `earned / total`, capped at 99 until the epilogue. A lead's proof groups count only while the lead is open or closed, so browsing ahead or flagging another suspect's clue earns nothing, and early finds are credited when the lead opens. Opening Jimin's phone is one point of 105.

## 8. Timestamps

Phones in the case are snapshots. Instagram and X still show only what was loaded before `socialNow`, but "x minutes ago" is now read against the phone's own clock (`now`). Jimin's last post reads as hours old on his phone, never "8 min ago". `test/investigation-flow.js` checks that no phone's clock is earlier than its feed and that nobody posts or comments after their death.

## 9. Checks

* `test/investigation-flow.js` (in `scripts/check.sh`): one active lead, flagged clues inert, phone handovers only on choice, sourced lines, no repeated lines, fictional clocks, old saves.
* `validate-progression.cjs`: progress points, all nine legal lead orders with the real gates, six solver routes to both endings.
* `test/browser/full-investigation.spec.js`: three complete readers (EN canon photo first, FR alternative ending with every optional lead, ES on a phone, Yoongi first).
* `test/browser/investigation-routes.spec.js`: Jungkook first (EN), Yoongi first (FR, phone), a wandering Spanish reader who flags other suspects' clues and switches language, closing the tab mid-reply, and Jimin's post age in all three languages.
