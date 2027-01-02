# Continuity audit, January 2027 (spoilers)

Independent pass for the author's brief of 2 January 2027. Claude: continuity. ChatGPT: language and voices. Baseline `9a9da50`.

**Method.** Every dated record of the built story (`test/story.plain.json`) was merged into one chronology and read in order, across all phones and apps: conversations, posts and comments, Reddit, calls, calendar, mail, notes, photographs, documents, recordings. Interviews were read by branch and the live thread by trigger. Gates were checked with `NS.solve`, not from the documentation. Numbers and times were compared across EN, FR and ES in every catalogue row, and uncertain wording ("probable", "consistent with", "cannot be excluded") was compared line by line.

## 1. Contradictions

| # | Severity | Records | Problem | Evidence | Correction |
|---|---|---|---|---|---|
| C1 | High | `requests/r_jae_night`, `docs/lx_d_doors` | Namjoon says only the admin wing has card readers. The same Namjoon used Hall B's reader to clear Taehyung (18:41 in, 07:12 out). If halls had readers, Hoseok's and Jaehyun's nights would be settled in a minute. | `r_alibi` success 2, `poi_taehyung`, `deduction` wrong/1 | Hall B is the one residence hall with readers. Said in both places. |
| C2 | High | `web/w_courier_cams`, `rposts/rp_camera_gap` (12 Feb 12:06) | The Courier says cameras in the residence halls were working. Nobody ever looks at them, though they would show Jaehyun, Hoseok and Jimin. | no later mention in any record | The school vouches for the gate cameras only. |
| C3 | High | `docs/d_file2025`, `mails/ml_sjw_nj` | "No student interviews", under a quoted statement from Lee Minho, a student. | same document | "No student interviewed apart from his roommate." |
| C4 | High | `docs/d_file2025` | The ending turns on roof footage "the school had called broken", and Namjoon says "Remember how they said the camera was broken?" No earlier record says so. | `endings/canon`, `e_epi1`, `w_courier_tip`, `rp_camera_gap` (16 Mar) | The 2025 file records the school's claim and that nobody checked it. |
| C5 | High | `interviews/iv_hoseok`, `c_center` | Hoseok's backup still holds the messages of 15 Feb 2025 that the other three deleted ("10 min. main bldg", "everyone clear tonight"). The reader can read them in the first week. Nobody ever mentions it, and the lab presents them as recovered on 4 March. | `c_center:roof1…deletethat` visible on `hoseok`, hidden on `jimin` until `fullext` | One optional question to Hoseok after the 2025 file, and a line in the lab note. |
| C6 | Medium | `docs/d_fullext` | The list of recovered items leaves out three deleted threads the same extraction restores: Mingyu and Jaehyun (10 Feb), and Jimin's father (16 Feb 2025). | `delReq: fullext` on `c_jimin_mingyu`, `c_jimin_jaehyun`, `c_appa` | Added to the list. |
| C7 | Medium | `posts/ch6_g15` comment 1 | At 10:20 on 13 Feb Jaehyun complains of being asked the same thing again "after you've answered". His first interview is at 12:05. | `a_int_jaehyun` | Comment moved to 13:04, same words. |
| C8 | Medium | `calls` | The call in which Taehyung makes Jaehyun take the photo down is in neither phone's call log. Nor are Mingyu's and Jaehyun's calls to Jimin on the morning of the 11th. | `c_center:down`, `c_jimin_jaehyun:n13`, `c_jimin_mingyu:n27`, `c_jaehyun_mingyu:wm21` | Calls added on both ends. |
| C9 | Medium | `c_i_seoyoung:n1-2` | Seoyoung asks Jimin to tell her he didn't write the caption. She is in the group chat where he wrote it, 39 minutes earlier. | `c_center` members, `c_center:cap` | She has read the chat. |
| C10 | Medium | `posts/ch_c2`, `web/w_courier_cams` | "Cameras covering the roof" against "a fault at the entrance to the roof" (raised by ChatGPT). Two different sets, and the difference matters in the epilogue. | `ch_c2_scope`, `d_inc_report`, `w_hanseong_facilities` | "Roof access" in both. |
| C11 | Low | `cal/ev_s_counsel` | A "cancelled" counselling appointment. He was never given one. | `ml_s_counsel_auto`, `lx_n_jh_ahn`, `iv_kang` supplement | Title says nobody wrote back. |
| C12 | Low | `docs/d_nj_timeline` | The handwritten logbook Namjoon asks the guard to hide from Seokjin is never mentioned again. | `c_sms_nj_guard` | Cited as a source for 21:08. No new fact. |
| C13 | Low | `docs/d_inc_report` | Jimin's phone opens the whole case, and no record says where it was found. | `e_start`, `d_fullext` | "Mobile phone in blazer pocket, locked." |
| C14 | Low | `cal/ev_tae_study` | "Two triangles" for a calculus problem. | `p_t_problem`, `c_tk` | Removed. |

## 2. Questions for the author

| # | Question | Why it matters | Recommendation |
|---|---|---|---|
| Q1 | The Chief gives Jimin's case to Seokjin, who wrote to him three months earlier naming Jimin and asking to reopen Sehyun's case ("You're too close to this"). Nobody remarks on it. | The biggest unexplained decision in the story. | One short mail from the Chief on Seokjin's **personal** phone, 11 Feb: he remembers November, he wants it quiet, and he takes Seokjin's word. Seen only once that phone opens, so nothing is revealed early. |
| Q2 | Jimin falls into the main courtyard at about 21:20. The guard is at his desk in that building, students are walking home, Hoseok wanders the campus until 22:48. Nobody hears or sees anything until 05:20. | Attentive readers will ask. | One exchange in the guard's second statement: the courtyard lights go out at nine and his desk faces the other side. |

## 3. Checked and kept

- **"About forty minutes later I heard sirens"** (Taehyung) against 23:47: a frightened witness guessing, in a locked recording.
- **Mingyu and Jaehyun both say going up was Jimin's idea.** The chat shows Mingyu wrote "bored. roof?". They blame the one who can't answer. Keep the same lie in all three languages.
- **"Alone."** (`t_alone`), the transfer request (`t_transfer`), the roof note of November 2025, "Just leaving now", "Then we can leave him out of this": deliberate slips.
- **Jimin's two cover stories** (`p_hidden_list`, 00:40; `lx_n_j_cover`, 02:10): the second exists because Taehyung wrote "i saw you" at 01:12.
- **Jimin's private X account** is not followed by Taehyung, so his phone cannot open it.
- **Reddit** knows only what the Courier, the school's site or the Bamboo board had published at that minute. Wrong guesses are corrected by others.
- **Namjoon and the tip**: he searched "send a tip to the seoul courier" on 13 March at 23:12 (`devices/namjoon`, `w_courier_contact`) and says "It wasn't me" on the 16th. Never stated, never resolved.
- **Both endings**: every record dated after 13 March is gated to the right one.
- **The maths problem**: 36 = 9/(x+2)² gives x = −3/2, as Jungkook writes.

## 4. Language parity

No fact, time or number differs between EN, FR and ES (224 differences reviewed: 24-hour clock, numbers in words, school years). Every uncertain statement stays uncertain.
