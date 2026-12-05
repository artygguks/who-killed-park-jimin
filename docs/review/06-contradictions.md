# 6. Intentional contradictions and red herrings

Each contradiction a reader can find is classified:
- **Lie**: the speaker knows otherwise.
- **Unreliable**: honest but wrong or partial (memory, rumour, a third party).
- **Red herring**: true, but it points away from the solution.
- **Error**: an authoring mistake, to be fixed.

The design test for the first three is that the game must let a fair reader *resolve* them. For an Error the test is that it is gone.

| # | Contradiction | Sources | Class | How the reader resolves it |
|---|---|---|---|---|
| 1 | Seokjin knew about Sehyun’s transfer request before any police record contained it | `t_transfer` vs `d_access_log` | **Lie** (by the culprit) | `r_contra`, pair 1 |
| 2 | Seokjin says Jimin left the library alone; the librarian can’t say that | `t_alone` vs `d_stmt_librarian` | **Lie** | `r_contra`, pair 2 |
| 3 | Seokjin’s roof site notes were created in November 2025, before the case existed | `n_sjw_roof` (`created`) vs `d_inc_report` | **Lie** by omission | `r_contra`, pair 3 |
| 4 | The guard’s 11 Feb statement says “a couple of visitors”; on 4 March he describes a man with a badge and a student, and says he told “the older one. Kim” | `d_guard1` vs `d_guard2` | **Lie** (Seokjin suppressed it) | `r_night` |
| 5 | The official report: suicide, no signs of foul play | `d_summary_sj` vs autopsy (“repositioning of the arms … cannot be excluded”) | **Lie** (institutional) | Deduction; the two reports |
| 6 | Taehyung: “He got what he deserved.” / “I wasn’t there on Tuesday.” | `a_int_tae` | **Red herring** (true; hostility isn’t guilt) | Keycards plus the `c_tk` calculus thread (`r_alibi`) |
| 7 | Jungkook’s relief (“I ate lunch today and I didn’t look around first”) | `a_int_jk` | **Red herring** | Building C sign-in at 20:58 |
| 8 | Yoongi: “I’m sure of it, someone killed him.” | `c_hy:sure` | **Unreliable** (right conclusion, no knowledge) | His alibi dinner; he has no evidence |
| 9 | Yoongi: “I told him I was out of stock”, but leaves out the July blackmail (#100) | `a_int_yoongi` vs #100 `mot_y*` | **Lie** by omission (motive, not murder) | Optional pair; dinner alibi stands |
| 10 | Hoseok: “He was always good to me.” His own notes: he can’t remember Jimin ever asking about his life | `a_int_hoseok` vs `n_h_night` | **Unreliable** (grief, loyalty) | `iv_hoseok` press |
| 11 | Hoseok cheerful at 20:49 after “i’m done letting you decide everything” at 18:32 (#100) | `c_jh:n32` vs `mot_h7` | **Unreliable** (his pattern of caving) | Characterisation; needs author confirmation (#100 review) |
| 12 | Mingyu: first “an evening watching a film”, then admits the building | `iv_mingyu` | **Lie** (2025, not 2026) | The footage and Taehyung’s window |
| 13 | Jaehyun: “It was up for like twenty minutes” and he only *posted* | `iv_jaehyun` vs `c_center` caption chain | **Lie** by minimisation | The group chat separates who wrote the caption from who posted it |
| 14 | Taehyung’s 2025 roof scene “feels like a memory. It isn’t.” | `a_tae_conf` | **Unreliable**, and he says so himself | The confidential report ranks it as speculation |
| 15 | Taehyung heard sirens “about forty minutes” after 22:55, but the death was reported at 23:47 | `a_tae_conf` vs `d_file2025` | **Unreliable** (an estimate) | Harmless; keep |
| 16 | Seokjin’s notes call his cam 04 clip the “only copy”; Namjoon later recovers a deep backup | `n_sj_s` vs `d_cctv_2025` | **Unreliable** (his own belief) | Namjoon’s “look again, harder” |
| 17 | Forum users think the 2026 roof cameras were switched off on purpose | `rposts`, parents’ chat | **Red herring** (public), corrected in-thread | Reddit reply: “Different year, different claim.” |
| 18 | A car photo circulated as being from the night of 10 Feb | `r_photo_date` | **Red herring** | Optional lead |
| 19 | Two versions of the duty rota | `r_duty_copy` | **Red herring** for Seokjin’s whereabouts | Optional lead |
| 20 | Hoseok’s calendar has a studio rehearsal at 20:40 on the 10th | `cal:ev_speaker` | **Red herring** (he skipped it: “cant. meeting jimin”) | His message to Yuna |
| 21 | The courier said the roof footage showed 18 minutes at the edge plus 8 alone | `w_courier_tip` vs `d_cctv_2025` | **Error** | Fixed in #102 |
| 22 | Interview summaries quoting lines not in the recordings | `d_stmt_*`, `poi_*` | **Error** | Fixed in #102 |
| 23 | Yoongi’s 7 Feb messages: blackmail, then “ok. i’ll wait till you restock then” (#100) | `c_yoongi` | **Error** (order) | Re-time in #100 |

**Balance:**
- After #100 every suspect except Jungkook has a motive.
- Taehyung, Jungkook and Yoongi each have an alibi the reader can establish.
- Hoseok and Jaehyun keep deliberately soft spots: the walk, and the game’s start time.
- Mingyu’s roommate alibi is qualified.

That’s the right shape for an ending that turns on the investigator rather than a student.
