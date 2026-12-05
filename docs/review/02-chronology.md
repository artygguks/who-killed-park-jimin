# 2. Master chronology: review edition

The full sourced ledger (2020 to September 2026) is Codex’s [`docs/canon/TIMELINE.md`](../canon/TIMELINE.md); I re-checked it rather than duplicating it. This file adds four things:
- the three windows the solution depends on, checked minute by minute against the records;
- the witness-phone material from #101 and the motive material from #100;
- the problems I found;
- what each time is measured against (KST naive times, as the data stores them).

`test/chronology.js` passes on main, #101, #102 and #103. It checks snapshot boundaries, overlapping calls and owners texting during their own calls.

## A. Saturday 15 February 2025: Kim Sehyun

| Time | Event | Source | Note |
|---|---|---|---|
| 13 Feb 00:20–00:24 | Sehyun: “i’m ok. 3 days right?”. Seokjin: “3 days. This case wraps Friday and I’m coming Saturday. We’ll go to the principal together” | `c_s_hyung:3days`, `:promise` | The promise Seokjin broke; the motive’s hinge |
| 15 Feb 09:00 / 10:00 | Both calendars hold the visit, each with a hedge (“if his case ends”, “if the trial prep finishes”) | `cal:ev_s_hyung`, `cal:ev_sj_visit` | Matching pair for `r_family` |
| 22:52 | One figure enters the Main Building alone (Sehyun) | `d_cctv_2025` | |
| ~22:55 | Taehyung, from his dorm window: Jimin, Mingyu and Jaehyun walk into the Main Building | `a_tae_conf`, `c_jt:saw` (“around 11”) | Estimate; camera says 22:57 |
| 22:57 | Three figures enter. **The same minute** Sehyun calls Hyung: 0 s, missed on Seokjin’s side | `d_cctv_2025`; `calls:k_s_0215` / `k_sj_0215` | |
| 22:58 | Sehyun texts “hyung” | `c_s_hyung:lasthyung` | His last message |
| 23:15 | The three leave, laughing | `d_cctv_2025` | |
| 23:23 | Estimated fall | `d_file2025`, `d_cctv_2025` | “Eight minutes after they left” |
| 23:47 | Reported | `d_file2025` | |
| 23:52 | Hoseok in the group chat: “why are there ambulances by the main building” | `c_center:ambulances` | |
| ~23:35 | Taehyung: “About forty minutes later I heard sirens” | `a_tae_conf` | **12 minutes before the call was logged**: an unreliable estimate, not an error (see 06) |
| 16 Feb 2025 | Phone imaged and archived (Det. Park Insoo), then untouched for 12 months | `d_access_log` | |
| 18 Feb 2025 17:00 | File closed: no bullying, no footage, no social media | `d_file2025` | |

## B. Tuesday 10 February 2026: the crime night

Main records, with the pending additions marked. Times are what the devices recorded.

| Time | Event | Source | Who could know |
|---|---|---|---|
| 16:02–16:21 | Seoyoung needs the council budget folder; Jimin: “second floor till 9 … i won’t leave before 9” | `c_sms_jersey` | Jimin, Seoyoung |
| 16:30–16:42 | Mingyu nags Jimin to eat; “thank you coach” | `c_jimin_mingyu:n23–n26` | |
| *17:03–17:11* | *#100: Mingyu says “some kid asked me about last february”; Jimin tells him to say he went alone and threatens his coach finding out* | *#100 `mot_m1–m8`* | *pending* |
| *17:24* | *#100: Mingyu’s note: will tell the truth if asked* | *`n_mg_motive`* | *pending* |
| 18:00–20:00 | Mingyu at basketball practice; “Court finished at eight, I showered and went straight back” | #101 `cal:ev_w_mg_prac1`; `iv_mingyu` | Consistent |
| 18:02–18:10 | The mayor moves Jimin’s interview prep: “Do not be late again” | `c_family:n15–n18` | |
| 18:20 | Call on Jimin’s phone | `calls:k_j6` | |
| *18:24–18:32* | *#100: audition on the 20th vs the party; “you want my dad to write that recommendation or not”* | *`mot_h1–h7`* | *pending* |
| *18:46–18:55* | *#100: Jaehyun: “someone sent the account a message about reporting us”; Jimin threatens to name him; “i need to talk to you tonight. in person” / “busy”* | *`mot_j1–j8`* | *pending* |
| 19:02 | Jimin on X: “200 likes and now all 200 of you are suddenly very concerned with morality okay” | `posts:ch_j6` | Public |
| **19:41** | **Car 12가 3456 (Seokjin) enters the east visitor lot** | `d_parking` | Plate camera |
| **19:46** | Seokjin’s voice memo: “I’m just going to talk to him.” | `audio:a_sj_parking` (deleted) | Seokjin |
| 20:31–20:38 | Seoyoung: practice ran over. Hoseok tells Yuna he can’t come to studio B: “meeting jimin at the library after 9” | `c_sms_jersey`, `c_sms_warmup` | |
| 20:47 | **Jimin’s last outbound message**, to Hoseok: “at the library till 9. still coming by after?” | `c_jh:lib` | |
| 20:49 | Hoseok: “yesss. rice balls or those awful chips you like” | `c_jh:n32` | |
| 20:58 | Jimin’s last post (library photo); Jungkook signs in at Building C; Taehyung “at my desk” | `po_j_lib`, `p_lib`; `c_tk:curfew` | |
| 21:00 | Time-of-death window opens (to 22:30) | `d_autopsy` | |
| 21:06–21:52 | Taehyung and Jungkook do calculus by message | `c_tk` | Alibi pair |
| **~21:08** | Guard sees a man show a police badge, with a student, heading upstairs | `d_guard2` (taken 4 Mar) | Guard |
| **21:09** | Jimin starts typing to Hoseok: “some detective just stopped me … roof” (never sent) | `c_jh:draft` | Visible after full extraction |
| 21:12–21:13 | Hoseok at the library: “im here where r u”, “did u go downstairs or” | `c_jh:here`, `:n34` | |
| ~21:20 | **Seokjin pushes Jimin** | `bible:b_overview` (not on any record) | |
| 21:40 | Hoseok: “jimin-ah” | `c_jh:n35` | |
| 21:45 | Taehyung explains Minho: “since his roommate died last year” | `c_tk:minho` | Sehyun echo |
| **21:47** | **Car 12가 3456 leaves** | `d_parking` | |
| 22:48 | Hoseok knocks: “im outside ur room. knocking” | `c_jh:n36` | |
| 23:30 | Hoseok: “ok im going to sleep. call me tomorrow pls” | `c_jh:sleep` | |
| 11 Feb 03:10 | Seokjin to Sehyun’s old number: “It’s done.” | `c_s_hyung:done` | |
| 05:20 | Guard finds Jimin | `d_guard1` | |
| 05:29–05:47 | Chief texts Seokjin (“It’s the mayor’s son”), calls follow at 05:32 and 05:36; Seokjin is on scene at 05:47 | `c_sjw_chief`, `cal:ev_sjw_scene` | |
| 08:02–09:13 | Jaehyun and Mingyu call and text Jimin: “answer your phone man”, “i’m calling you pick up”, “bro” | `c_jimin_jaehyun:n27–28`, `c_jimin_mingyu:n27–28` | #88 Recents should mirror these |
| 09:58 | #101: Mingyu’s mother: “Another mother just called me. Is it Jimin? Your Jimin?” | `c_w_mg_mom` | Before the 11:02 news |

**Checks on this window:**
- The guard’s “around nine”, the badge at ~21:08, the draft at 21:09, Hoseok’s 21:12 arrival and the car’s 21:47 exit all agree.
- Nothing places Hoseok, Jaehyun or Mingyu on the roof. #100 deliberately leaves Hoseok’s 21:15–22:48 and Jaehyun’s game start uncorroborated, so they stay suspects without contradicting the solution.

## C. 11 February to 13 March 2026: the investigation

| Date | Event | Source |
|---|---|---|
| 11 Feb 11:20–14:05 | Taehyung and Jungkook interviewed at school | `a_int_tae`, `a_int_jk` |
| 11 Feb 14:14 | Case clock starts; Jimin’s phone imaged | `meta.caseStart` |
| 13 Feb 10:30–15:40 | Yoongi, Jaehyun (12:05), Mingyu (13:10), Hoseok interviewed | `a_int_*` |
| 13 Feb 12:00 | #101: Jaehyun’s calendar “school office — call dad after”. His father then insists: “Next time I am in the room. That is not a discussion.” | `cal:ev_w_jh_school`, `c_w_jh_dad` |
| 13 Feb 21:58 | Yoongi to Hoseok: “I’m sure of it, someone killed him.” | `c_hy:sure` |
| 14 Feb 16:00 | Jaehyun’s follow-up, **father present** (pays off the line above) | `iv_jaehyun`, `d_iv_jaehyun` |
| 15 Feb 21:52 | Seokjin releases Sehyun’s archived phone to the case | `d_access_log` |
| 19 Feb | Namjoon makes the first records request on Sehyun | `d_access_log` |
| 20 Feb 18:30 / 19:05 | Jaehyun’s and Mingyu’s limited extractions. **All #101 records fall before these times**; calendar items after them are future appointments, which a real phone holds. | `devices.json` |
| 21 Feb 02:40–02:58 | Footage analysis; `r_social` moves the clock to 02:58 | `d_cctv_2025` |
| 21 Feb 02:55 | Mingyu’s follow-up filed; his father arrives and ends it. *Realism problem: CR-14.* | `d_iv_mingyu` |
| 3 Mar 16:40 | Taehyung’s voluntary statement | `a_tae_conf` |
| 3 Mar 23:40 | Seokjin’s personal phone imaged | device clock |
| 4 Mar 00:40 / 11:30 / 12:10 | Registry (half-brothers), guard re-interview, plate log | `d_registry`, `d_guard2`, `d_parking` |
| 13 Mar 23:58 (canon) / 14 Mar 09:40 (alt) | The final choice | `dialogues:dl_final` |

## D. Problems found in chronology

1. **CR-06 (#100):** Yoongi’s 7 Feb thread runs backwards. Move `mot_y1–y7` after 17:12 and the note `n_j_motive_y` after them.
2. **CR-14:** a 3 a.m. interview of a minor. Either move `r_social`’s clock anchor to the morning of 21 Feb, or file the Mingyu supplement at the next morning’s case minute.
3. **CR-13:** multi-day calendar events display an end time earlier than their start on the first day.
4. **Taehyung’s sirens:** his “forty minutes” is 12 minutes too early for a call logged at 23:47. Keep it as human error; the voluntary statement is all about the limits of his memory.
5. No snapshot leaks: no #101 record is later than its phone’s extraction, and #100’s new messages all predate Jimin’s death.
