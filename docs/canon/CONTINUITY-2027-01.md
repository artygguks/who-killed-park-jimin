# Continuity overhaul, January 2027

Author’s brief of 1 January 2027. This file holds the master chronology (short form), the knowledge matrix, the dependency map, the issue register, the localization report and the testing report. The event-by-event chronology with every source record stays in [TIMELINE.md](TIMELINE.md), and the full gate list in [UNLOCK-MAP.md](UNLOCK-MAP.md). Both were updated with this change.

## 1. The five timelines

| Timeline | Where it lives | What moves it |
|---|---|---|
| History (2020 to 9 Feb 2026) | dates on records | nothing |
| The crime (10 to 11 Feb 2026) | dates on records | nothing |
| The investigation (11 Feb to 14 Sep 2026) | `NS.S.clock.t` | scripted steps (`clock` in an action), plus 1 minute per live message, 40 per filed report, 40 per follow-up interview, never past `meta.main.clockStages` |
| The player's order of discovery | flags | the player |
| The player's device | `Date` | only typing speed, animation and save bookkeeping. `NS.caseNow()` never reads it |

Formal interviews are held between 09:00 and 19:00. Finished at night, they are dated the next morning (Kang: the next weekday) when the stage allows, otherwise 18:00 the same day.

## 2. Master chronology (short form)

| When | What happened | Claimed or hidden | Evidence | Found |
|---|---|---|---|---|
| 19–20 Jul 2024 | Sea house. A sophomore overdoses on what Yoongi brought. Jimin refuses a hospital and keeps screenshots | Jimin: "she's fine". Yoongi: "nobody got hurt" (false) | `c_ht`, `c_yoongi`, `p_j_y_shot1` | Yoongi's lead |
| 8 Oct 2024 to 8 Feb 2025 | Sehyun is posted, mocked, asks for help (3 Dec, 13 Jan), asks to leave (4 Jan), is refused (1 Feb) | Kang 2025: "academic pressure" (misleading) | `po_u_2024`, `ml_s_*` | Sehyun's phone |
| 12–13 Feb 2025 | Fourteen-minute call. Seokjin promises three days | hidden by Seokjin | `k_s_0212`, `k_sj_0212` | `r_family` |
| 15 Feb 2025 | 22:52 Sehyun enters · 22:57 the three enter · 23:15 they leave · 23:23 he falls · 23:47 reported | "movie, pizza" and "my charger" (false) | `d_cctv_2025`, `c_center`, `p_hidden_list` | `r_social` |
| 18 Feb 2025 | Closed in three days. Namjoon countersigns on his first day back | | `d_file2025`, `ml_nj_leave` | `e_nj_file` |
| 6 Mar to 20 Nov 2025 | Seokjin gets the cam 01 clip, photographs the roof door, is refused by the Chief, writes down Jimin's routine | hidden | `ml_sj_*`, `n_sj_s`, `n_sjw_roof` | his personal phone |
| 27 Jan 2026 | Jungkook photographed 12:31, posted 12:35, down 12:58 | Jaehyun: "I don't have the login" (false) | `c_center` | Jungkook's lead |
| 7–10 Feb 2026 | Jimin presses Yoongi with July, Mingyu with last February, Jaehyun with the account, Hoseok with the letter | all four leave it out | `c_yoongi`, `c_jimin_mingyu`, `c_jimin_jaehyun`, `c_jh` | each lead |
| 10 Feb, evening | 19:41 Seokjin's car in · 20:47 Jimin to Hoseok · 20:58 last post · ~21:05 leaves the library · 21:08 badge at the guard desk · 21:09 unsent draft · 21:11–21:34 Jaehyun in the counselling corridor · 21:12 Hoseok at the library · ~21:20 the fall · 21:33 Yoongi's first text, from table three · 21:47 car out · 22:48 Hoseok at Jimin's door | Seokjin: "He left… Alone." (slip). Guard statement leaves the badge out. Jaehyun: "gaming until two" (false) | `d_parking`, `d_guard2`, `c_jh`, `lx_d_doors`, `d_yoongi_alibi` | various |
| 11 Feb | 03:10 "It's done." · 05:20 found · 05:47 Seokjin arrives · 06:41–06:55 scene photos, before sunrise · 07:10 Kang · 11:20 Taehyung · 14:05 Jungkook · **14:14 the game opens** | | `c_s_hyung`, `d_inc_report`, `a_int_*` | |
| 13 Feb | 10:30 Yoongi · 12:05 Jaehyun · 13:10 Mingyu · 15:40 Hoseok, both detectives in every room | | `a_int_*` | first week |
| 14 Feb | The first week's four leads, in the player's order. Taehyung's phone 15:20 | | | |
| 15 Feb | Seokjin's day off. 21:40 he recites the transfer request, 21:52 releases Sehyun's phone | "Park had it" | `t_transfer`, `d_access_log` | `r_sehyun` |
| 18–21 Feb | The 2025 file (19 Feb 23:58), the footage (21 Feb 02:58), which three (09:10) | | | `r_inst`, `r_social` |
| 23–24 Feb | Jaehyun's phone (23rd, 18:45) · door log (24th, 10:15) · dinner records · Mingyu (24th, 16:00–18:50) | | | second round |
| 3–5 Mar | Taehyung's statement, Seokjin's phone, family records, full extraction, 02:51 at his door | | | `r_contra` to the reconstruction |
| 10–14 Mar | The bench, the two reports, the choice. Alternate ending: arrest 09:00, the press at 13:30 | | | |
| 16 Mar to 14 Sep | Footage, resignation, assembly, the empty desk, the plaque | | | epilogue |

Deliberate uncertainties, kept: who sent the tip; what Jimin said on the roof in 2025; whether the three meant Sehyun to fall; where Hoseok walked between 21:15 and 22:48.

## 3. Who knows what

| Fact | Knows it | Since | Conceals it? | Namjoon learns | Player learns |
|---|---|---|---|---|---|
| Seokjin is Sehyun's half-brother | Seokjin, Mira | always | yes, from the department | 4 Mar (registry) | `r_family` |
| Seokjin was at Hanseong on the 10th | Seokjin. The guard saw a badge, not a face | 10 Feb | yes. He leaves it out of the guard's statement | 4 Mar | full extraction |
| Three people followed Sehyun in | Jimin, Mingyu, Jaehyun. Taehyung (window). Seokjin (clip, Mar 2025) | 15 Feb 2025 | all of them | 21 Feb | Taehyung's old chat, then the footage |
| Sehyun asked to leave | Kang's office, Seokjin, the librarian | Jan 2025 | Kang and Seokjin | 15 Feb (from Seokjin, before any police record) | `r_inst` |
| The July overdose | Jimin, Yoongi, Taehyung, Hoseok | Jul 2024 | Yoongi, until pressed | 14 Feb, in the room | Yoongi's lead |
| Who ran `hanseong.unfiltered` | the centre table, Taehyung | 2024 | Jaehyun, until pressed | 14 Feb, in the room | photo lead |
| Jungkook was Taehyung's alibi | both boys | 10 Feb | Taehyung, to protect him | 14 Feb | Taehyung's phone |
| Jungkook had wished Jimin gone | Jungkook, Taehyung, both detectives | 11 Feb | no. He volunteers it, then regrets it | 11 Feb | summary, then the boys' chat |
| Jimin's pressure on Hoseok | Hoseok, Jimin | 10 Feb | Hoseok, until pressed | 14 Feb | Hoseok's lead |
| Jaehyun left the game | Jaehyun, Mingyu, Dowon | 10 Feb | Jaehyun and Mingyu | 23 Feb | squad chat |
| Someone used Ms Ahn's code | Jaehyun, Ahn, Kang | 11 Feb | Kang asks Ahn to keep quiet | 24 Feb | `r_jae_night` |
| The roof cameras were down | the school, the council, later the press | 1–3 Feb | no | 11 Feb | 11 Feb |

## 4. Dependency map

```mermaid
flowchart TD
  U["Jimin's phone: 120214"] --> RJ["report to Namjoon"] --> RL["r_last"] --> C1{{"first lead"}}
  C1 --> P["Photo: recording, report, Jaehyun"] & Y["Yoongi: recording, report, follow-up"]
  P --> N{{"next question: one conclusion more each time"}}
  Y --> N
  N --> T["Taehyung, after the photo: recording, phone 250216, report, follow-up"]
  N --> H["Hoseok: recording, backup, report, follow-up"]
  P & Y & T & H --> S["Hidden album, then r_sehyun"] --> I["r_inst"] --> F["2025 file"] --> SO["r_social"] --> V["footage read"]
  V --> R2{{"Jaehyun or Mingyu first"}} --> J["Jaehyun: phone, r_jae_night"] & M["Mingyu: recording, follow-up, phone, r_mingyu"]
  J & M --> RC["r_contra"] --> SP["Seokjin's phone"] --> RF["r_family"] --> X["full extraction"] --> RN["r_night"] --> D["reconstruction"] --> Q["two reports"] --> E{{"ending"}}
```

`e_next_1`, `e_next_2` and `e_next_3` now need one, two and three concluded leads. Before, the second and third only checked that no lead was open, which is also true for the seconds between choosing a lead and its opening.

## 5. Issue register

Languages: all three unless noted. Status: **fixed** unless noted. "C" = `test/continuity.js`, "B" = browser.

| # | Severity | Where | Problem | Root cause | Correction | Checked by |
|---|---|---|---|---|---|---|
| 1 | Critical | Messages, all live times | 18:14 on a 14:14 message, and every later scene up to four hours late | `NS.caseNow()` added real elapsed time, capped at 240 minutes | The clock is fictional. Work moves it, stages cap it | C1–2, B `fictional-clock` |
| 2 | Critical | `dl_report_jimin` | "I'm in interviews until five": Namjoon interviewing alone | line predates the joint-interview rule | He is at the school office, setting up "Friday's interviews" | C7 |
| 3 | High | same, FR | "Le labo essaie depuis huit heures" reads as eight hours | ambiguous translation | "depuis ce matin" | read in context |
| 4 | Critical | `e_next_2`, `e_next_3` | "Where do you want to go from here?" and "That leaves one." arrive seconds after a lead is chosen | condition true before the chosen lead opens | conditions count conclusions | C4, reproduced on the live build with real pacing |
| 5 | High | work-phone thread | Messages of 11, 13 and 15 Feb arrive after later ones, stamped with the later scene's time ("Taking today off" at 21:40) | skipped messages were re-sent as new | they sit at their own time, above the next scene | C, B |
| 6 | High | second round | Mingyu's interview, his father's arrival, two consents and two extractions at 02:58 | no clock step after the footage | steps on 21, 23 and 24 Feb | C3 |
| 7 | High | `d_iv_*` | Follow-up statements dated in the night | filed at the raw clock | office-hours rule | C3 |
| 8 | High | follow-ups | Seokjin reports to Namjoon on interviews they should hold together. Hoseok: "I told the other detective" | written for solo follow-ups | Namjoon is in the room; the lines after are a debrief | C7 |
| 9 | High | `c_sj_nj`, `c_nj_sj` | Namjoon announces the 2025 footage at 03:12, after Seokjin has answered about it at 02:59 | two versions of one beat | "You still up? Don't watch that footage on your own." | C8 |
| 10 | Medium | `c_sjw_nj:finished`, `n7` | "First interviews done" and "Did he ask you that too?" to a man who was there | as 8 | reworded | C7 |
| 11 | Medium | unsent replies | "I'm in Taehyung's phone" still offered after the report on it. Two family-records lines split by the guard exchange | drafts never expired | `unless` on a reply; one line | C5 |
| 12 | High | `c_jh`, `n_h_motive` | A 9 a.m. audition does not clash with a 7 p.m. van, so the quarrel had no reason | missing detail | second round at 6 p.m. | read in context |
| 13 | Medium | `r_jae_night` | Namjoon uses 21:20 as the time of the fall on 24 Feb. Police only have 21:00–22:30 | author knowledge | "from 21:11 to 21:34" | C10 |
| 14 | Medium | `d_stmt_jk`, `c_tk` | Jungkook regrets a remark that is in no record | dropped when the recording was rewritten | added to the summary, after the recorder was off | read in context |
| 15 | Medium | `c_jaehyun_mingyu:lx_al9` | Mingyu quotes an answer ("game") he did not give | mismatch with `a_int_mingyu` | "court then my room" | read in context |
| 16 | Medium | `devices`, `lx_d_*` | Witness phones imaged on 20 Feb, before the footage names them | old order | 23 and 24 Feb; forwarding date 24 Feb | C3 |
| 17 | Medium | `d_yoongi_alibi` | Dated four days before Namjoon hears back | old order | 24 Feb 09:40 | chronology |
| 18 | Medium | `k_t3` | Namjoon calls Taehyung before Seokjin asks for his phone | fixed hour | 14:40 | C2 |
| 19 | Medium | alternate ending | The press reports the half-brother 30 minutes after the arrest, and the Courier later asks the arrested man for comment | no branch, no gap | article 13:30, message limited to the canonical ending | C9 |
| 20 | Medium | `e_epi1`, FR and ES | The student at the microphone is Dahye; both translations made her a boy | English does not show it | corrected | read in context |
| 21 | Medium | `a_vm_appa`, ES | First line of the voicemail shown in English | an old Writer translation tied to a previous English line | relinked, wording unchanged | trilingual |
| 22 | Low | scene photos | "Dawn" and "first light" before 07:00 in February; removal 15 minutes after Seokjin arrives | | 06:41–06:55, "before sunrise"; "I didn't want to wait". One image replaced, see section 6 | C9 |
| 23 | Low | school life | Rematch 21 or 27 Feb; showcase 27 Feb or 20 Mar; practice days; library desk closed when Hoseok asks at it; keys returned before the last interview | separate authors | aligned | C9 |
| 24 | Low | `n_sjw_todo`, `lx_n_jh_ahn`, `r_yoongi`, `deduction` | phone "locked" a day after it was opened; December email filed under November; "forty guests" from nowhere; "until the roof" stated as known | | corrected | read in context |
| 25 | Low | strict localization suite | failing on `main` since the last photo upload | retired captions | test follows the synced roll | CI |

Checked and kept, because they are intentional: both calendars show the day off on 11 Feb (the swap is the rota lead); "He left… Alone."; the transfer request; the roof note of November 2025; "Just leaving now" thirteen minutes before he arrives; "Then we can leave him out of this"; "I'll look in the morning".

## 6. Decisions (delegated by the author, 1 January 2027)

1. **Camera 01 on 10 February** (new canon). The entrance camera worked that night. Seokjin signed out the only copy on 11 February at 09:20, reported "nothing relevant" and never filed it. The player reads his two claims early (`d_inc_report`, `d_summary_sj`) and the answer late (`d_parking`, after the full extraction). It counts as evidence of what he did afterwards. What the recording showed stays unseen.
2. **`p_sjw_court`**: the upload carried a "© Connecticut State Police" mark, a real crime-scene photograph. Cropping would only hide the source, so it is replaced by Hanseong's own courtyard (`roll-courtyard`, regraded for night and flash, with a marker). The old file is out of the published media and remains in git history.
3. **#172**: recovered phones keep relative ages read on the phone's own clock, with exact dates in evidence details.

## 7. Localization

* About 50 English lines changed or added, each with its own French and Spanish. French lines the author had worded herself keep her wording around the corrected fact.
* Every row (4,726) was compared for numbers, dates and times in the three languages, including 624 French Writer overrides: no conflicting fact.
* Namjoon and Seokjin's complete conversation was read in order in English, French and Spanish.
* **Not done:** a line-by-line native reread of all French and Spanish phone content. It was last done in #155–#162.

## 8. Tests

Chromium. The checks, the three-order investigation and the clock runs were repeated on the final text. The language matrix, routes A–F, the saves and the other specs ran just before the last wording changes (Jungkook’s summary line, the library notice, the key reminder), which touch no gate.

| Test | Result |
|---|---|
| `scripts/check.sh`, normal and strict localization | pass |
| `test/continuity.js` (new) | pass |
| `fictional-clock.spec.js` (new): five-hour absences in Los Angeles, 31-hour leaps across midnight in Seoul, EN canon, FR alternate, ES canon | pass |
| `trilingual.spec.js`, phone size: EN, FR, ES × both endings | pass |
| `full-investigation.spec.js`: three orders | pass |
| `investigation-routes.spec.js` A–F: other orders, interrupted sessions, early flags, language switches | pass |
| Saves from the live build after `r_last`, `r_yoongi`, `r_social` (FR, ES), `iv_mingyu`, `r_contra` (FR, ES) | pass |
| The author's screenshot, real pacing, FR phone, six hours away | 18:14 on the live build, 14:18 here |
| The other browser specs | pass, except the two below |

Limits: `photo-detail.spec.js` (timeout) and `reader-export.spec.js` (Taehyung's synced roll) fail the same way on `main`. WebKit and physical iPhones were not tested. The manual method for narrative checks: run `node test/browser/fictional-clock.spec.js out.txt` (`LANGUAGE`, `ENDING`) and read the dated conversation from top to bottom.
