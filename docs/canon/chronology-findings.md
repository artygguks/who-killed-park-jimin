# Chronology findings

**Status (after `claude/chronology-remaining`):** F-01 to F-14 and the author's decisions 3-8 below are resolved or intended. All fourteen findings are now resolved or intended. `node test/chronology.js` runs in `scripts/check.sh` and has regressions for F-01 (check `f-evidence`), F-12 (a photo dated after the message that sends it is now an error) and F-13 (overlapping calls, or the phone's owner texting during one of their own calls). Computed "earliest reachable" clock floors quoted in this file and in `TIMELINE.md` are approximations (they ignore the creep with real time).

Scope: story times, ordering, weekdays, ages and the case clock in `content/*.json` as built on branch `claude/chronology-draft` (main at the time of writing). Nothing was changed in the content; every fix below is a suggestion.

How each finding was established is marked **[test]** (reported by `node test/chronology.js`, which I ran) or **[read]** (found by reading the records and cross-checking with code or the bible; not machine-verified). "Confidence" is how sure I am that it is a real inconsistency, not that the suggested fix is right.

Severity: **High** = the data contradicts itself in a way a careful player or a reviewer would notice, or content is lost. **Medium** = a clear mismatch with a small visible effect. **Low** = detail.

## Summary

| ID | Severity | One line |
|---|---|---|
| F-01 | High | **Resolved.** The evidence that triggers the 4 March confrontation is dated after the confrontation |
| F-02 | High | **Resolved.** Hoseok's backup is dated 22:41 but holds an 22:51 message and a 23:52 note edit (test error) |
| F-03 | Medium | **Resolved.** Namjoon's epilogue phone is "imaged" 2026-03-13T23:30 but holds items up to 2026-09-14 |
| F-04 | Medium | **Resolved.** Hoseok mentions the library meeting at 20:37, ten minutes before Jimin invites him (20:47) |
| F-05 | Medium | **Intentional, no change.** "delete that / clear tonight" is sent at 23:20, three minutes before the estimated fall (23:23) |
| F-06 | Medium | **Resolved.** Taehyung's mother quotes the school email 70 minutes before it is dated |
| F-07 | Medium | **Resolved.** The Courier roof-camera article (09:30) predates the reporter/Seokjin attribution exchange (09:40) |
| F-08 | Medium | **Resolved.** 26 posts are dated after every social-app phone's clock and can never be seen |
| F-09 | Low | **Resolved.** Hoseok's lock-screen preview of Yoongi's text differs from the real message |
| F-10 | Low | **Resolved.** "I'll go Sunday" is sent on Sunday 15 February. Now "I'll go next Sunday." |
| F-11 | Low | **Resolved.** Jimin's voicemail lock preview says 1 min 4 s; the audio is 35 s |
| F-12 | Low | **Resolved.** A photo dated 12:33 is sent in a message at 12:31 |
| F-13 | Low | **Resolved.** Seokjin texts "I'm up" at 05:31 during a 94-second call that started at 05:30 |
| F-14 | Low | **Resolved.** Hoseok's mother has "seen the news" at 09:40; the first news item in the data is 11:00 |

Counts: 2 High, 6 Medium, 6 Low (14 total); all resolved or intended. Needs the author: see the last section.

---

## High

### F-01 The reconstruction evidence is dated after the confrontation it triggers **[read + test]**
**RESOLVED (author's decision, option B).** The final confrontation moved to Thursday 5 March 2026, around 3 a.m. Changed: `deduction:main.success` clocks 03-04T02:51 / 03:58 / 04:20 → 03-05T02:51 / 03:58 / 04:20; `convs:c_nj_sj:n3` 03:58 and `notgoing` 04:01, `convs:c_nj_wife:n3` 04:12 / `n4` 04:30 / `n5` 04:31 and `audio:a_sjw_memo42` 04:12, all by one day; `bible:b_timeline` row "5 Mar 2026, 3 a.m." (French key updated); `hints:h_wait` "It's late on 4 March" (French updated). The evidence (`d_guard2` 11:30, `c_sms_nj_guard` 11:58-12:06, `d_parking` 12:10, `d_fullext` 13:00, all 4 March) is now before the confrontation, and `d_nj_timeline` (03-05 01:00) is two hours before it. No "4 March", weekday or "last night" wording elsewhere needed to change. Guarded by `test/chronology.js` check f-evidence.

Confidence: high that the dates contradict the flow; the right fix is the author's call (see "Needs the author").

- The deduction (`deduction:main`) requires, in the shipped build, `view:d_guard2`, `view:d_parking`, `view:d_registry`, `view:d_cctv_2025` and the flag `fullext` (checked in the release story decoded from `_site/index.html`; `r_night` requires the same plus `heard:a_sj_parking`).
- Solving it runs the clocks `2026-03-04T02:51`, `03:58`, `04:20` (`deduction:main.success`) and the confrontation texts (`c_nj_sj:n3` 03:58, `notgoing` 04:01, `c_nj_wife:n3` 04:12, `audio:a_sjw_memo42` 04:12). `bible:b_timeline` says "4 Mar 2026, 3 a.m.".
- But the documents the player must have read first are dated later on the same day:
  - `docs:d_guard2` 2026-03-04T11:30
  - `convs:c_sms_nj_guard` 11:58 to 12:06 (guard found the log; Namjoon will "collect it myself this afternoon")
  - `docs:d_parking` 12:10
  - `docs:d_fullext` 13:00
  - (not required, but same day: `cal:ev_stamps` 09:15)
- `docs:d_registry` (00:40) and the Taehyung statement (03-03) are fine.
- Suggested fix, option A (move the evidence): re-date `d_guard2`, `d_parking`, `d_fullext` and the `c_sms_nj_guard` thread to between 2026-03-03T23:45 and 2026-03-04T02:30, and reword "this afternoon" in `c_sms_nj_guard:n2` ("tonight"). Option B (move the confrontation): shift the three `deduction:main.success` clocks and the five confrontation items by a day (2026-03-05, which also follows `docs:d_nj_timeline` at 03-05T01:00), at the cost of contradicting the bible's "4 Mar, 3 a.m.". Do not leave it as is.
- Test coverage: the clock logic is not machine-flagged because the evidence docs live on the non-live `evidence` pseudo-device, which the engine does not time-filter. `test/solve.js` passes on this content. **Not covered by the test; only read.**

### F-02 Hoseok's backup contains items newer than the backup **[test]**
**RESOLVED.** `convs:c_hy:n6` 22:51 → 22:38; `notes:n_h_memorial.t` 23:52 → 22:39 (order and meaning kept). The 22:41 image time is unchanged; 23:10 stays the handoff.

Confidence: high. `test/chronology.js` fails on this (2 errors, check `e-snapshot`).

- `devices:hoseok`: `now` 2026-02-13T22:41, `sub` "Backup taken 13 Feb 2026, 22:41".
- `convs:c_hy:n6` (Yoongi to Hoseok, "because you're the only one who'll actually care") is 22:51, ten minutes after the backup.
- `notes:n_h_memorial` ("things i want to say") has `t` 2026-02-13T23:52 (created 2026-02-12T02:10): an edit 71 minutes after the backup.
- Suggested fix: change `c_hy:n6` to 22:38-22:40 and `n_h_memorial.t` to 22:30 or earlier (both are Hoseok's own words; an author may prefer another time). Do not move the device time later: the unlock step `requests:r_last` sets the case clock to 23:10 and the test also checks that no phone image is newer than the clock when it is handed over.
- Related: the lock-screen preview for this thread is F-09.

---

## Medium

### F-03 Namjoon's phone is older than its contents **[test]**
**RESOLVED.** `devices:namjoon.now` 2026-03-13T23:30 → 2026-09-14T22:00 (his last item is `n_nj_after`); the final case-clock step in `events:e_epi2` and `events:e_epiA1` 2026-09-14T16:20 → 2026-09-14T22:00 so the clock never trails the image.

Confidence: high that `now` and content disagree; it is a warning because the phone is an epilogue "bonus" and the author may treat `now` as the opening state.
- `devices:namjoon`: `now` 2026-03-13T23:30, `sub` "Det. Kim Namjoon's phone, after".
- Items later than that: `convs:c_nj_tae:dahye/n8/n9` (03-23), `convs:c_nj_sj:n5/n6` (04-06), `photos:p_nj_badge` `p_nj_letter` (04-06), `photos:p_nj_plaque` (09-14T16:00), `notes:n_nj_after` (09-14T22:00), `mails:ml_nj_chief2` (03-14T09:02). 12 items.
- Suggested fix: set `now` to the last item (2026-09-14T22:00 or later), but note the handover step (`e_epi2`/`e_epiA1`) sets the case clock to 2026-09-14T16:20, so the test's "image not newer than the clock" rule would then fail; move the final clock to the same value, or set `n_nj_after.t` to 16:10.

### F-04 Hoseok refers to the library plan before Jimin makes it **[read]**
**RESOLVED (author: they had already agreed verbally).** Hoseok's 20:37 text is kept. `convs:c_jh:lib` now reads "at the library till 9. still coming by after? wanna go over the 20th" (French updated) and `timeline:tl_lib` quotes it.

Confidence: medium. Needs the author (see below): the prior arrangement may have been spoken.
- `convs:c_sms_warmup:library` (Hoseok to Yuna): 20:37 "meeting jimin at the library after 9".
- `convs:c_jh:lib` (Jimin to Hoseok): 20:47 "at the library till 9. come by after?"; `n32` Hoseok 20:49 "yes!!".
- Every downstream record treats 20:47 as the invitation: `timeline:tl_lib`, `docs:d_iv_hoseok` ("10 Feb, 20:47: Jimin texted him to come to the library after nine"), `docs:d_nj_timeline`, `bible:b_timeline`.
- Also earlier: `cal:ev_h_lib` (21:00, "library w/ jimin (after 9)") and the Safari history `web:w_hanseong_lib` (20:23) on Hoseok's phone.
- Suggested fix: move `c_sms_warmup:library` and the following `n3`, `n4` to 20:50 or later, and the history entry to 20:50.

### F-05 "Delete that" precedes the estimated time of the fall **[read]**
**INTENTIONAL (author).** The 23:20 cleanup precedes the fall (23:23) because they were already hiding the harassment. Checked that their reaction to the death is clearly later and distinct (Hoseok's ambulances message 23:52, Jimin's "let's all be respectful today" the next morning 08:10); no record treats the cleanup as that reaction. No content changed.

Confidence: medium. Needs the author.
- `convs:c_center:insane` 23:19 "that was insane lmao", `n26` 23:20 "jaehyun delete that", `deletethat` 23:20 "actually everyone clear tonight from this chat. now pls". The three left the building at 23:15 (`photos:p_cctv3`).
- The fall is estimated at 23:23 (`docs:d_file2025`, `docs:d_cctv_2025`, `timeline:tl_s4`). The chat says "clear tonight" three minutes before anyone could know anything had happened. The group learns of the ambulances only at 23:52 (`c_center:ambulances`).
- It may be intended (they were cleaning up the harassment), but the deletion then does not read as a reaction to the death, which is how `docs:d_fullext` and `docs:d_nj_timeline` use it.
- Suggested fix: move 23:19-23:20 to 23:50-23:55 (after the ambulances), or reword `deletethat` to refer to the roof visit, not "tonight".

### F-06 The school's email is quoted before it is sent **[read]**
**RESOLVED.** `convs:c_tmom:n5b` / `n5c` / `n5d` / `n5e` 2026-02-11T18:20 / 18:21 / 18:40 / 18:41 → 20:00 / 20:01 / 20:20 / 20:21. The letter (19:30) and Taehyung's reading of it (19:50) are untouched; the thread stays in order (n5 13:41 before, n6 on 14 Feb after). Text unchanged, so no French change.

Confidence: medium-high.
- `convs:c_tmom:n5b` 2026-02-11T18:20: "The school's email to parents calls it 'a tragic accident'". The email is `web:w_hanseong_parents`, dated 19:30, first read on Taehyung's phone at 19:50. It does say "tragic accident".
- Suggested fix: move `c_tmom:n5b`-`n5e` to 20:00-20:30, or set the letter's `t` to 18:15 and Taehyung's history entry to 18:20+. (`w_hanseong_stmt26` at 13:00 is a different statement.)

### F-07 The press article is published before the agreed attribution **[read]**
**RESOLVED.** `convs:c_x_press:n5` 2026-02-12T09:40 → 09:20 and `n6` 09:41 → 09:21 (after the reporter's question at 09:12, before the article, `ch_c2` and the history entry at 09:30-09:32). Moving n5 also stops Seokjin texting at the exact minute he is recorded taking the librarian's statement (`d_stmt_librarian` 09:40). Text unchanged.

Confidence: medium.
- `convs:c_x_press:n4` (09:12, reporter: "Can I say police are aware of the fault?"), `n5` (09:40, Seokjin: "Say the school confirmed it. Not us"), `n6` (09:41, "We'll attribute it to the school").
- The finished article `web:w_courier_cams` is dated 09:30 (seokjin_work history 09:32) and the Chirp post `posts:ch_c2` is 09:30, both 10 minutes before the answer. The article says "the school confirmed on Thursday" and "Police declined to comment on the cameras".
- Suggested fix: move `n5`/`n6` to 09:20-09:22, or move the article, `ch_c2`/`ch_c2_scope` and the history entry to 09:45 or later.

### F-08 26 posts can never appear **[test]**
**RESOLVED (author decision: reachable through public sources).** 22 of the 26 were already embedded in the Courier's live page "Hanseong: what people are saying" (`web:w_courier_updates`, `pressEntries`), which is bookmarked in Safari on Seokjin's work phone. The other four (`ch_schoolhours`, `ch_resign_parent`, `ch_hall`, `ch_assembly_doors`) are added. No phone snapshot changes, and each post keeps its own gate, so the canon-only resignation posts never show in the alternate ending. Reddit threads reference the same public moments (#51). `test/chronology.js` now treats a post on a news page as reachable, and errors if such a post's profile is private.

Confidence: high that the code never shows them; whether it is a bug depends on the author.
- Every social-app phone has a fixed clock (`devices.jimin.socialNow` 2026-02-10T21:06, `taehyung.now` 2026-02-14T15:20, `sehyun.socialNow` 2025-02-15T22:40). `postVisible()` in `src/apps.js` drops any post later than that phone's clock; no other code path lists posts.
- 26 of 190 posts are after 2026-02-14T15:20 and so are never shown, including the whole epilogue layer: `po_sunday`, `ch_name`, `ch_name_frog`, `ch_year`, `ch_schoolhours`, `ch_team`, `ch_rehearsal`, `ch_leak`, `ch_leak_two`, `ch_leak_rep`, `ch_leak_dahye`, `ch_resign`, `ch_resign_parent`, `ch_hall`, `ch_assembly_mic`, `ch_assembly_doors`, `po_assembly`, `ch_abril`, `ch_may`, `ch_june`, `po_summer`, `po_holiday`, `ch_plaque`, `ch_plaque_name`, `ch_plaque_minho`, `po_wall` (run `node test/chronology.js --all` for the exact list).
- Their photos (`p_news_roof`, `p_news_mayor`, `p_po_assembly`, `p_po_plaque`) still show inside the matching Courier articles in the browser, so the visual story survives; only the feed copies are lost.
- Suggested fix: needs the author (see below). The social-app constraint (no social apps on Seokjin's or Namjoon's phones) rules out the easy fix of giving Namjoon's phone Chirp.

---

## Low

### F-09 Hoseok's lock screen quotes a message that does not exist **[test]**
**RESOLVED (author: exact line "I'm sure of it, someone killed him.").** `convs:c_hy:sure` and `devices:hoseok.lock[0]` both use it; French "J’en suis sûr, quelqu’un l’a tué."

Confidence: high. `devices:hoseok.lock[0]` (Min Yoongi, 21:58): "I'm sure of it, someone killed him." The real message at that minute is `convs:c_hy:sure`: "the police talked to me for an hour today. i don't think he fell". The bible and `d_stmt_yoongi` use the stronger line. Fix: use the same wording in both places (author's choice which).

### F-10 "I'll go Sunday" on a Sunday **[read]**
**RESOLVED.** `convs:c_sj_mom:n12` "I'll go Sunday." → "I'll go next Sunday." (French "J’irai dimanche prochain"). Seokjin's work calendar also gets the ordinary "Dinner at Mom's" that evening (author's idea, `cal:ev_sjw_mom`).

Confidence: medium. `convs:c_sj_mom:n11` (Sunday 2026-02-15 17:00) says "One year today. I went to the columbarium"; `n12` (17:30) Seokjin: "I'll go Sunday." Today is Sunday. Probably meant next Sunday (22 Feb); say so ("next Sunday") or use "tomorrow".

### F-11 Voicemail length on the lock screen **[test]**
**RESOLVED.** `devices:jimin.lock[5]` "Dad · 1 min 4 sec" → "Dad · 35 sec" (the audio is untouched). French key `Dad · 35 sec` → "Papa · 35 sec" replaces the old one in `src/locale-data.js`.

Confidence: high. `devices:jimin.lock[5]` (phone, 07:41) "Dad · 1 min 4 sec" versus `audio:a_vm_appa` (`dur` 34.505 s, about 35 s). Fix: "Dad · 35 sec" (or adjust the audio).

### F-12 Photo older than the message that sends it, by minutes **[test]**
**RESOLVED.** `photos:p_jk_lunch.t` 2026-01-27T12:33 → 12:30 (the 12:31 message and 12:35 post, `po_u_jk`, are unchanged). `test/chronology.js` now treats a photo dated after the message that sends it as an error.

Confidence: medium. `convs:c_center:n32` is 2026-01-27T12:31 and carries `photos:p_jk_lunch` dated 12:33. A photo cannot be sent before it is taken. Fix: `p_jk_lunch.t` to 12:30 (and keep Mingyu's 12:31 send) or move the message to 12:33 and shift the 12:32-12:36 messages.

### F-13 Texting during the call **[read]**
**RESOLVED.** `calls:k_sjw1.t` 2026-02-11T05:30 → 05:32 (94 s, ends 05:33:34). Now the Chief's "Call me when you're up" (05:29), Seokjin's "I'm up" (05:31), the call and call k_sjw2 (05:36) run in a natural order with no overlap. Namjoon's incoming "On my way" (05:33) lands during the call's last seconds, which is fine (Seokjin only answers at 05:34). New test: calls on one phone may not overlap, and a phone's owner may not text inside an answered call of that phone (intentional exceptions go in `TEXT_DURING_CALL_OK`).

Confidence: low-medium. `c_sjw_chief:extra_n4` (Chief, 05:29 "Call me when you're up"), `calls:k_sjw1` (Chief calls, 05:30, 94 s), `c_sjw_chief:extra_n5` (Seokjin, 05:31 "I'm up"). Reply-by-text after a call that has started makes little sense. Fix: `extra_n5` at 05:29-05:30 or the call at 05:32 (Namjoon's "Chief called you too?" at 05:33 still holds).

### F-14 News before the first news item **[read]**
**RESOLVED.** `convs:c_hmom:n7` "Hoseok, I saw the news. Call me." → "Hoseok, I heard the news. Call me." (time unchanged; "heard" fits word of mouth from other parents before the 11:02 Courier item). French "Hoseok, j’ai appris la nouvelle. Appelle-moi" replaces the old key in `src/locale-data.js` (`frenchEdits` in `content/meta.json` is empty, no override needed). The unrelated line "I saw the news. The same school..." (Seokjin's mother) is a different record and is untouched.

Confidence: low. `convs:c_hmom:n7` 2026-02-11T09:40 "I saw the news"; the earliest news item is `photos:p_news_courtyard` 11:00 / `web:w_courier_jimin` and `posts:ch_c1` 11:02. Fix: "I heard" or move to 11:05.

---

## Needs the author

**Answered by the author (issue #20):** 1 option B (5 March); 2 designed separately, still open; 3 intentional; 4 agreed verbally; 5 the bible line; 6 move the phone image after the epilogue; 7 acknowledge Hoseok's birthday subtly: added `cal:ev_j_hbday` (all-day 2026-02-18 on Jimin's phone, "Hoseok’s birthday 🎂", French "Anniversaire de Hoseok 🎂"; the test's birthday warning is now silent); 8 `audio:a_t_practice` moved 23:10 → 23:52 (after his 23:38-23:44 searches on giving a statement; nothing else referenced its time).

These are decisions, not corrections.

1. **Which way to repair F-01?** (a) Evidence earlier than the confrontation (re-date four records), keeping the bible's "4 Mar, 3 a.m."; or (b) confrontation later (2026-03-05), which fits `docs:d_nj_timeline` (03-05T01:00) but changes the bible row. Also confirm that the guard's paper log (`c_sms_nj_guard`) belongs before the confrontation.
2. **F-08: should the epilogue posts be reachable?** If yes, how? Options: a social clock that advances (not currently supported by the engine: `devices.*.socialNow` is static); make the Courier/school posts Evidence-notebook items; or accept that the epilogue posts are authoring-only and mark them `archived`. Remember the fixed constraint about social apps on Seokjin's and Namjoon's phones.
3. **F-05: was the chat cleanup meant to be before the fall?** (The deletion at 23:20 reads as pre-meditated aftermath planning; the 23:23 fall time is "estimate".)
4. **F-04: was the library plan agreed before the 20:47 text?** If yes, add a line to Jimin's text ("as we said"), if no, move Hoseok's 20:37 text.
5. **F-09: which wording for Yoongi's text?** "I'm sure of it, someone killed him" is the bible's line; the chat has a softer one.
6. **F-03: should Namjoon's phone image carry a clock after the epilogue?** (`now` 2026-03-13T23:30 vs content to 2026-09-14.)
7. **Hoseok's birthday.** `contacts:k_j_hoseok` has 18 February. Hoseok turns 18 a week after the case day and nothing in the story marks it (the test prints this as an informational warning). If he is meant to be 18 in the story's epilogue, the character age and `d_stmt_hoseok` ("Jung Hoseok, 17") are fine for Feb 2026 but would be stale in Sept 2026.
8. **A coincidence?** Taehyung's 02-13 23:10 voice memo (`a_t_practice`) lands on the same minute as the first clock step (`r_last`, 23:10). Probably a coincidence; flagging it in case it was copied.

---

## Checked and found consistent

**Run by the test (ran `node test/chronology.js` on the built story; `--release` run on the shipped build gave the same errors and warnings; only the live-phone stage count differs, 16 against 18):**

- 1,433 timestamp fields, all `YYYY-MM-DDTHH:MM`, naive, calendar-valid (KST convention). The only seconds in the data are the on-image overlays of five generated CCTV/news stills (`photos.*.gen.ts`), which agree with their records' minutes.
- 548 messages in 43 conversations: non-decreasing time in every thread. The one deliberate exception is the unsent draft `c_jh:draft` (21:09), which sits last in the file and is skipped by design.
- Replies (`re=`), shared posts (`post=`), post comments, `replyTo`/`quote` posts and voicemail dates are all after what they refer to.
- 34 explicit "weekday + date" pairs (for example "Friday 13 February", "Saturday 15 February 2025", "Monday 16 February", "Thursday 13 February to Monday 17 February 2025", "Friday 20 March", "Monday 23 March") all match the real calendar. Also true for the unqualified day names I checked by reading ("approved Friday", "Tuesday off", "Sunday", "the seventh = Saturday", "Council Thu 4pm").
- Ages and birthdays: Jihyun 13 on 11 Feb, born 2012-02-14, so the passcode 120214 and "im gonna be 14" agree; Sehyun born 15 Aug 2007 (`contacts:k_sj_s`, `docs:d_registry`) is 17 at his death; Seokjin born 8 Jan 1991 (`docs:d_registry`, `mails:ml_sjw_hr`) is 35; Jimin's 17th birthday message is on his contact birthday (13 Oct) and makes him 17 on the case day; "Name, NN" ages in documents, notes, posts and web pages agree with `characters`.
- Phone images vs the case clock: every device handed over (`hoseok`, `taehyung`, `sehyun`, `seokjin`, `namjoon`) has an image time not later than the case clock at its unlock step, and Taehyung's, Sehyun's, Seokjin's phones contain nothing newer than their image time.
- Clock steps are strictly increasing within each action list; the engine ignores a clock earlier than the current one and none is.

**Read, not machine-checked:** all the canon rows in `bible:b_timeline` that have matching records (Sehyun's death sequence 22:52 / 22:57 / 23:15 / 23:23 / 23:47, the 12 Feb 2025 call at 23:52, the 6 March 2025 contractor clip, 3 and 14-17 November 2025, 10 Feb 2026 19:41 / 20:47 / 20:58 / 21:08 / 21:09 / 21:47, 11 Feb 03:10 / 05:20 / 05:47, 19-21 Feb 2026, 3 March, 10 March, 13 March, 16 / 18 / 23 March, 6 April, September) are consistent with the records, apart from F-01 (the 4 March time).

**What I did not verify:** whether the clock logic holds when the player does steps in an unusual order. I relied on `test/solve.js` and `validate-progression.cjs` (both pass in `scripts/check.sh`), which solve both endings but with one strategy. Dates inside interview audio and the AO3 fiction pages were not charted.
