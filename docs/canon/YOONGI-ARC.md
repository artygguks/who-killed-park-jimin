# Min Yoongi: blackmail arc and Choi Sehyun canon (#112)

**Author and team reference. Contains the solution. Not part of the player build.**

Branch `claude/yoongi-arc-choi`. It reconciles #106 (Choi Sehyun) and #100 (independent motives) onto main `9e2a9cd`, then builds Yoongi’s arc on top. The culprit, the murder timeline, both endings and Yoongi’s dinner alibi are unchanged.

## 1. What is true, what is a lie, what is only suspected

| Statement | Status | Where the player can test it |
|---|---|---|
| Yoongi supplied drugs to Jimin’s parties, including July 2024 | **True** | `c_yoongi` (“party favors”), `iv_yoongi` press `july`, `r_yoongi` |
| On 19 July 2024 Yoongi texted Jimin in a panic: “she's not waking up properly”, “it's what i brought. it's mine”, “if anyone asks i was never here tonight” | **True.** Jimin screenshotted them at 23:46. | Jimin’s **Hidden album** `p_j_y_shot1` (after `r_photo`) |
| Next morning Jimin told Yoongi the messages were deleted (“already gone 👍”) | **Jimin’s lie.** He deleted the chat, not the screenshots. | `c_yoongi:y_del1–y_del2` vs the Hidden album |
| From September 2025 Yoongi tried to stop supplying, and Jimin kept him going by alluding to July | **True**, never stated outright | `c_yoongi:y_sep*`, `y_dec*` (“you also said july never happened 🙂”) |
| 7 Feb: Yoongi refused in person; Jimin then threatened him with the July messages and his father | **True** (#100, re-timed after the refusal) | `c_yoongi:wait`, `dont`, `mot_y1–y7`; Jimin’s note `n_j_motive_y` |
| 8 Feb: Jimin sent one screenshot and a deadline (“tell me by friday”) | **True** | `c_yoongi:y_img`, `y_img2`, `y_8a–y_8d` |
| 9 Feb: Yoongi asked Hoseok whether Jimin keeps screenshots; Jimin told Hoseok to know nothing about July | **True.** Hoseok knows almost nothing. | `c_hy:y_h1–y_h4`, `c_jh:y_jh1–y_jh3` |
| 10 Feb: Yoongi texted Jimin four times between 21:33 and 23:58, all unread | **True** | `c_yoongi:y_done`, `y_done2`, `y_jm`, `y_answer`; Jimin’s lock screen |
| First interview (rewritten 11 Dec, author-authorised): “We weren't in touch much after I graduated.” | **Lie** | `c_yoongi` Sept/Dec 2025 and 7–8 Feb |
| “What people brought isn't my business.” | **Lie** (deflection) | `c_yoongi:favors`, `n2` (“same as last time?”), the July screenshot |
| “I didn't hear from him and I didn't message him.” (after Saturday) | **Lie** | `c_yoongi:y_img…y_8d` (8 Feb), `y_done…y_answer` (10 Feb); supplement `y_texts`: “...Yeah. I lied about that.” |
| “Was there anything between you two we should hear from you first?” “...No.” | **Lie** | the blackmail (`mot_y*`, `y_8*`, note, screenshot) |
| “I didn't drive anywhere, if that's what you mean.” | **True** (sounds defensive) | `d_yoongi_alibi` |
| “Do you have to call my father about this?” | **True fear**, half a motive | supplement `y_future` |
| 13 Feb: Yoongi told Taehyung not to mention the screenshots to the police | **True.** Taehyung watched Jimin take them. | `c_ty:y_t1–y_t5` |
| “I’m sure of it, someone killed him.” | **Yoongi’s belief, correct but without knowledge** | `c_hy:sure` |
| Yoongi had a motive to want Jimin silenced | **Inference** (the evidence supports it) | `r_y_motive`, `iv_yoongi` supplements |
| Yoongi was on the roof / killed Jimin | **Unsupported. He was at table three in Gangnam, 19:10 to 00:38.** | `d_yoongi_alibi`; deduction classify item |

## 2. Chronology

| When | Event | Record |
|---|---|---|
| 12 Jul 2024 | Jimin orders “party favors” for the 19th | `c_yoongi:favors` |
| 19 Jul 2024, 23:41–23:46 | The sophomore collapses. Yoongi’s three texts; Jimin’s screenshot. | `p_j_y_shot1` (Hidden) |
| 20 Jul 2024 | “you got lucky jimin” · “delete what i sent you last night” · “already gone 👍” | `c_yoongi:lucky`, `y_del1–2` |
| Feb 2025 | Yoongi graduates | `d_stmt_yoongi` |
| 13–17 Sep 2025 | “i'm out of that now” → four days later → “fine. last time. i mean it” | `c_yoongi:y_sep1–4` |
| 4 Dec 2025 | “september was the last time” / “you also said july never happened 🙂” | `c_yoongi:y_dec1–5` |
| 7 Feb 2026, 16:30–17:26 | Ten minutes in person; “don’t wait jimin”; the July threat; Jimin’s note “Y / 20th” | `c_yoongi:n9`, `n10`, `wait`, `dont`, `mot_y1–7`; `n_j_motive_y` |
| 8 Feb, 22:20–22:39 | The screenshot, “just so we remember it the same way”, “tell me by friday”. Jimin then calls Hoseok (23:10, 22 min). | `c_yoongi:y_img…y_8d`; `calls:k_j7` |
| 9 Feb, 14:05–15:04 | Yoongi asks Hoseok; Jimin pre-empts Hoseok | `c_hy:y_h*`, `c_jh:y_jh*` |
| 10 Feb, 19:10–00:38 | Yoongi at Min Corporation dinner, Gangnam, beside his father | `d_yoongi_alibi`, `p_y_seating`, `p_y_frame` |
| 10 Feb, 21:33 / 21:34 / 22:14 / 23:58 | “i'm done. send it to whoever you want” · “i mean it this time” · “jimin.” · “answer me” | `c_yoongi:y_done…y_answer` |
| ~21:20 | Jimin is killed by Kim Seokjin (unchanged) | bible |
| 13 Feb 10:30 | First interview: minimises | `a_int_yoongi` (locked recording, unchanged) |
| 13 Feb 18:14–18:41 | Taehyung: “i watched him take them”; Yoongi: “don’t say that to the police” | `c_ty:y_t*` |
| 13 Feb 21:58 | “I’m sure of it, someone killed him.” | `c_hy:sure` |
| 14 Feb 11:30 | Follow-up (Seokjin); supplements become available as evidence is saved | `iv_yoongi` |
| 20 Feb 16:20 (document date) | Min Corporation’s lawyers send the dinner records. **Delivered only after `r_yoongi` and `r_social`.** | `e_y_alibi`, `d_yoongi_alibi` |

## 3. Intended discovery order

1. **From the first minutes (Jimin’s phone):**
   - The “Y.” thread ends with four unread texts on the night, “answer me” at 23:58.
   - The lock screen shows “Y. · answer me (4)”.
   - This is the first reason to suspect him.
2. **Yoongi’s recording (phase 2), rewritten at the author’s request.**
   - Thirty turns: evasive (“from parties”, “what people brought isn’t my business”) and lying about contact (“I didn’t hear from him and I didn’t message him”). He denies anything between them.
   - He gives the dinner alibi with a defensive “I didn’t drive anywhere” and a worried “Do you have to call my father?”.
   - Every lie is checkable on Jimin’s phone. The summary `d_stmt_yoongi` ends: “Check what he says about contact against Park Jimin’s phone.”
   - Seokjin asks two of the pressing questions. That is the culprit quietly keeping a suspect warm, never stated anywhere.
3. **`r_yoongi` (required).**
   - The player proves what he supplied and the 7 Feb contact.
   - Namjoon **does not** confirm the alibi; he asks Min Corporation for the seating plan.
   - The People card reads “Not yet confirmed”.
4. **Middle game, optional: `r_yoongi` → `r_y_motive`.** Sources unlock independently:
   - Hidden album after the four first-week leads are concluded (`e_sehyun_stage`, since #173)
   - Hoseok’s backup (his lead, after his recording; `e_hoseok_backup`)
   - Taehyung’s phone (his lead, after his recording; `e_tae_phone`)
   - Since #173 `r_y_motive` opens after Yoongi's follow-up (`iv:iv_yoongi`), and his alibi comes back during the second round (`e_y_alibi`).
   - Jimin’s note
   - Hint `h_y_motive` (order 30, so it never displaces a required hint)
5. **Follow-up interview supplements**, each with two independent saved sources:

   | Supplement | Sources | What Yoongi admits |
   |---|---|---|
   | `y_texts` | the night’s texts + his own statement | Admits the texts; sent from the dinner |
   | `blackmail` | the threat messages + Jimin’s note or the screenshot | Admits the leverage |
   | `y_future` | Hoseok’s chat + Taehyung’s chat | Admits the fear: “I wanted him out of my life. I didn’t want him dead.” |
   | `y_dinner` | after the alibi: the document + the texts | “Do you know where he was?” |

6. **Clearance:** `e_y_alibi` fires when both `r_yoongi` **and** `r_social` (the 2025 footage, a required lead) are done.
   - The motive window therefore lasts from phase 2 to phase 6 on every route.
   - The People card switches to “Confirmed by Min Corporation”.
   - The reconstruction timeline gains his dinner.

**No dead end:**
- `r_y_motive` gates nothing.
- `iv_yoongi`’s unlock condition is unchanged.
- Supplements are optional.
- `test/yoongi-arc.js` asserts all of this, plus that the solver reaches both endings and completes the optional lead.

## 4. Who knows what, when

| Character | Knows | Doesn’t know |
|---|---|---|
| Jimin | Everything; he holds the screenshots | — |
| Yoongi | The screenshots exist (from 7–8 Feb); his own texts | Where Jimin was after 21:00 |
| Hoseok | Jimin “screenshots everything”; Yoongi asked about it; Jimin told him to “know nothing about July” | What the screenshots show; the blackmail |
| Taehyung | Watched Jimin take the screenshots in July 2024 | That Jimin used them, until Yoongi’s reaction on 13 Feb |
| Namjoon | Motive after `r_y_motive` (or after `r_yoongi`, in outline); clears Yoongi at `e_y_alibi` | — |
| Seokjin (player’s phone) | Conducts the follow-up; reports to Namjoon | — |

## 5. Records

**New:**
- `convs` messages:
  - `c_yoongi`: `y_del1–2`, `y_sep1–4`, `y_dec1–5`, `y_img`, `y_img2`, `y_8a–d`, `y_done`, `y_done2`, `y_jm`, `y_answer`
  - `c_hy`: `y_h1–4`
  - `c_jh`: `y_jh1–3`
  - `c_ty`: `y_t1–5`
- `photos`: `p_j_y_shot1` (generated screenshot, Hidden album), `p_y_seating` (generated paper), `p_y_frame` (**pending: the author uploads**)
- `docs`: `d_yoongi_alibi`
- `events`: `e_y_alibi`
- `requests`: `r_y_motive`
- `interviews.iv_yoongi.addenda`: `y_texts`, `y_future`, `y_dinner` (and the reworked `blackmail`)
- `timeline`: `tl_y_july`, `tl_y_press`, `tl_y_text`, `tl_y_dinner`
- `hints`: `h_y_motive`
- Deduction `cls`: one item (“Min Yoongi was on the roof with Jimin that night.” → Unsupported)

**Changed (11 Dec, second pass):**
- `audio:a_int_yoongi`: rewritten, 16 → 30 turns, 192 s. Korean script, KO/EN/FR subtitles, `.md` script and `test/interview-scripts.sha256.json` regenerated; the turn count in `test/audio.js` is updated with a dated note.
- `d_stmt_yoongi`, `poi_yoongi` Statement and Last contact, and the `r_yoongi` brief now follow the new recording. `r_yoongi` group 1 no longer accepts the recording or its summary, since he no longer admits supplying; it accepts the July screenshot instead.
- `iv_yoongi.addenda.y_texts`: answers the direct lie (“...Yeah. I lied about that.”).
- **Mingyu** (`c_jimin_mingyu:mot_m1`, `m3`, `m4`; `iv_mingyu.addenda.coach_pressure.q`): the unnamed “kid” is gone. The trigger is now the counsellor’s one-year check-ins with his year (Ahn Jiwon; the peer-support review is already on Seoyoung’s 9 Feb council agenda). Mingyu nearly told her; Jimin tells him that, if it ever comes out, he went in on his own. Motive and evidence keys are unchanged.

**Changed (first pass):**
- `c_yoongi:mot_y1–7`: re-timed 17:14–17:20, after the refusal
- `notes:n_j_motive_y`: 17:26; “still have july” now matches the deleted chat
- `r_yoongi` success: no longer clears him
- `poi_yoongi`: Statement, To Hoseok, Last contact, Tuesday night, Whereabouts × 2, Possible motive
- `d_stmt_yoongi`: from #102
- `devices.jimin.lock`: Y. notification

**Engine:** `NS.evidenceStatus` now colours exhibits used by an unasked interview supplement:
- **Green** when the follow-up is done.
- **Orange** before that.

Previously they showed red (“Not relevant”).

## 6. Choi Sehyun

- #106 merged in. `meta.searchKeywords` now includes `choi sehyun`. The spoiler word is now “planned surname change”; the name itself is no longer a spoiler.
- Speaker labels updated in the scripts #106 missed: `a_s_self`, `a_soup`, `a_sj_vm_s`, `a_s_olymp`, README.
- `test/yoongi-arc.js` asserts that no player-visible record or French string says “Kim Sehyun” or 김세현, and that only the registry (`d_registry`), bible and meta mention the planned surname change.

## 7. For Astra: voice polish wanted

Structural meaning must stay. Wording is yours:
- Every `y_*` message.
- The four supplements (`iv_yoongi.addenda`).
- `r_yoongi`, `r_y_motive` and `e_y_alibi` lines. Note that `me` lines are **Seokjin reporting to Namjoon** and `msg` lines are Namjoon.
- `d_yoongi_alibi` body.
- `h_y_motive` steps.
- All French in the block “Yoongi's blackmail storyline” at the end of `src/locale-data.js`.

**Keep:**
- the facts in section 1;
- the times in section 2;
- “i'm done” and “answer me” as the first and last texts (the card and the timeline quote them);
- each supplement’s two-source structure.
