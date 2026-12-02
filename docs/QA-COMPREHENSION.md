# Editorial review for first-time players

**Spoilers for both endings. Editorial sign-off is on hold for the public game at `ec40fff`.** The opening explains whose phone the player holds, how Jimin died, and what the investigation asks of them. The case supports the eventual identification through several independent records. The remaining problems affect what a witness can establish, which evidence the game will accept, and whether the final choice feels consequential.

The public deployment served the same HTML as the checked build. The mobile redesign in #55 changed no story table, required lead, dialogue, recording script or ending between `15afd85` and `ec40fff`. The open witness-phone addition is a separate review at `473d305` (#59), merged locally with the public revision for testing. The fixes on #60–#63, #65, #66 and #69 are separate review branches. The repository had no final audit on its main branch at the time of this review. [Live game](https://artygguks.github.io/who-killed-park-jimin/) · [Live revision](https://github.com/artygguks/who-killed-park-jimin/commit/ec40fff3c9e01edad76e0515659047c862727ac0) · [Technical audit and lead matrix](QA-AUDIT.md)

## What a new player actually understood

| Run and stopping point | Reader's account and next action |
| --- | --- |
| English, new Chromium save, 390×844, public game. Brief, tutorial and work phone. | “I’m looking through Detective Kim Seokjin’s phone. A student was found dead and the school wants discretion. Nobody has established murder yet.” The reader tried the principal’s promised records. There was no attachment to open. |
| Same English run, Jimin’s phone and first lead. | The birthday notification, age and code format were enough to unlock Jimin. The library conversation explained his plan to meet Hoseok. Saving it and presenting it to Namjoon felt motivated. The reader chose the reply about Jimin’s mother. The lead still closed and Hoseok handed over his backup. |
| Same English run, Hoseok and early recordings. | Namjoon mentioned four summaries, recordings on the work phone, and Hoseok’s group chat. The reader followed “Case Files” first. The empty screen suggested the material had not arrived. Hearing Taehyung opened his summary. There was still no open lead, and Stuck? said nothing was blocking progress. The reader eventually located and played Jungkook. This was the limit of this blind run. |
| French, independent fresh WebKit opening at 390×844, plus compact French tutorial check. | The French brief identifies Seokjin as the investigator and explains the borrowed devices and reply choices. A fresh reader opened the work phone. A later automated gesture at Jimin’s lock was inconclusive. The French opening was not taken through an ending. At compact size, the warning and tutorial text and police notifications were readable. |
| English and French endgame, public Chromium and WebKit. | From a post-confrontation save, the reader opened **both** drafts, returned to the conversation and chose silence or the truthful report. The choice, epilogue, branch-specific news and private receipt were checked in the resulting state. These runs cannot establish what an unaided player remembered on arriving there. |

The later stages below are a reconstruction from player-facing records and independent browser checkpoints. No external fanfiction knowledge was required to produce it. No human newcomer was observed. The complete original *No Signs of Foul Play* was unavailable in the supplied materials and project repository. Direct fidelity to that text and human reactions to the endings remain unverified.

## What the player can know, in order

| Stage | Available evidence, relationships and legitimate inference | Open question and a discoverable next step |
| --- | --- | --- |
| 1 · Work phone | Seokjin leads the investigation. Namjoon is his colleague. Jimin is the mayor’s teenage son and a student at Hanseong. The body and a reported fall establish a death. News coverage and school pressure establish the public climate. | Cause, motive and responsibility are open. Open Jimin’s recovered phone. Early Safari access to the prior school death is permitted. A player who finds it has a public history, without proof of a link. |
| 2 · Jimin and Hoseok | The archive shows Jimin arranging to meet Hoseok at the library. Later incoming messages show Hoseok trying to find him. The force of Hoseok’s grief is legible in his private messages and testimony. The voluntary backup explains the next device. | Nobody here witnesses who left with Jimin. Compare the backed-up group chat with the initial witness recordings. The date/meeting puzzle worked in the blind run. The summary signpost failed at this transition (QA-GUIDE-01). |
| 3 · Lunch photograph and private alibis | The original messages divide taking the photo, posting it, supplying the caption and pressing for removal among different people. Jungkook can establish how the post affected him. Taehyung and Jungkook’s time-stamped calculus exchange and the subsequent card-access check undermine a murder theory. Yoongi’s evasions lead back to a real earlier incident. | Motive for hiding wrongdoing is plausible without making any student the killer. Taehyung’s archived friendship-ending text gives a date for his phone. Check claims against a different participant’s copy. |
| 4 · Earlier death | The 2025 press record establishes Sehyun died at Hanseong. Taehyung’s archived conversation gives the reason to investigate whether Jimin was involved. The later-handled historical phone gives voice to Sehyun’s own transfer and counselling attempts. | A reader finding Safari first lacks the private link. A reader finding the text first lacks independent confirmation of the older death. Either order can converge. The historical archive has a fixed date. The name behind “Hyung” is still unproven. |
| 5 · Institutional record | Sehyun’s requests and the replies identify who could have acted. The closed file omits details. Entrance footage and the access log give a way to challenge later statements. The return to the 2025 case has a cause the player can trace. | The door camera gives building entry and exit. It leaves the rooftop scene unseen. Follow up with students whose accounts can now be challenged, then compare what the investigator knew with when he could officially have learned it. The current hint can miss an outstanding prerequisite (QA-PRF-02). |
| 6 · Private phone and family | The dated private note or the transfer remark paired with the access log establishes foreknowledge. Reciprocal calls, matching guardian details and the eventual registry explain the family connection. Taehyung distinguishes what he saw from the scene he imagines. | Contact and opportunity alone cannot establish the killing. Open the full extraction, read the guard’s second statement, and compare the unsent draft and parking evidence. Two unrelated call records currently trigger excessive confidence (QA-PRF-01). |
| 7 · Reconstruction and confrontation | The guard saw a badge, the car log establishes an opportunity, the unsent draft describes an encounter, and the parking recording and omitted forensic details support a reconstruction. Together with the family record, they make the later motive intelligible. | Nobody witnessed every act. The player can identify what is inference. Read both drafts to understand what Namjoon could file. The confidential draft overstates one element of its historical evidence (QA-NAR-02). |
| 8 · Decision and aftermath | Both reports are in hand. Silence leaves the choice with Namjoon. Asking for the truthful report leads to the arrest. The private ending and public reporting have different audiences and acknowledge different things. | The player can understand both choices from the evidence in the game. A canon-only receipt currently dates deletion before the choice (QA-NAR-01). The source of the later anonymous tip can remain unresolved. |

## Remaining editorial findings

The ID links to the same defect in the technical audit. The classification describes the reader’s experience. A later clue can legitimately answer a question left open earlier. Severity reflects the effect on understanding the case.

### Misleading or insufficient evidence

| Severity and ID | Exact location and reader’s reasonable interpretation | Narrative impact and smallest correction |
| --- | --- | --- |
| **High · QA-PRF-01** · insufficient evidence | Evidence → “Something doesn’t add up,” `requests:r_contra`. Submit the 2026 “left alone” message (`t:t_alone`) with the unrelated 2025 closed file (`docs:d_file2025`). For “Who was Hyung?” (`r_family`), submit the Jan 4 call on one phone and Feb 15 call on the other. Both submissions succeed in Chromium and WebKit. The browser probes used legally eligible checkpoints. | A player can unlock the private phone or be told a connection was established without discovering why. Require a compatible pair where a comparison is claimed. Preserve both the matching call or guardian records and the approved standalone dated roof note. The audit lists three other accepted packets and the valid alternatives. |
| **High · QA-NAR-02** · premature certainty | Work phone, final Mail, `docs:d_nj_conf` under **Motive**. Compare `d_cctv_2025`, `d_tae_conf` and the public `w_courier_tip`. The draft asserts eighteen minutes on the roof. The camera timed entry and exit from the building. Taehyung disclaims a view of the roof. | The final report asks the player to treat an inference as a witnessed event before the March 16 roof-footage article. Describe the eighteen minutes as time **in the Main Building**, keeping rooftop events at the level the March 13 sources support. Preserve the final conclusion and approved interview. |
| **High · QA-NAR-05** · witness knowledge | Case Files → `docs:d_stmt_jk`, bullets 3–4, after reviewing `audio:a_int_jk`. Jungkook says Taehyung texted him to look, the post had disappeared, and another scholarship student died at this school. The summary gives him certainty about the takedown and the same roof. | At this point a newcomer can mistakenly identify a witness to the central connection. Amend the two summary bullets in EN/FR to preserve their source and uncertainty. Keep every line of the original recording. |

### Narrative discontinuities

| Severity and ID | Exact location and reader’s reasonable interpretation | Narrative impact and smallest correction |
| --- | --- | --- |
| **High · QA-NAR-01** · contradiction | Namjoon’s canon-only Mail, `mails:ml_nj_records`. The deletion receipt is stamped March 13 at 23:19. The final question appears at 23:40 and the canon choice moves the clock to 23:58 (`e_final_ask`, `dl_final`). | A reader revisiting this phone can reasonably conclude Namjoon deleted the truthful report before they chose silence. Move the receipt to just after the canon filing. Verify the alternate ending never displays it. |
| **Medium · QA-NAR-03** · publication sequence | Canon epilogue, `events:e_epi1` announces the school review while the clock is March 18 at 10:05. Its target `web:w_hanseong_review` is dated March 19 at 09:00. | The school appears to react before it actually publishes. Deliver that existing notification at or after publication. |
| **Low · QA-NAR-06** · calendar wording | Reddit `rp_bamboo_board` calls the Feb 11 post one from “the day he died”. The case dates the death Feb 10 and discovery Feb 11. | Refer to the day he was found. Keep the unreliable poster’s theory and the thread’s later correction. |
| **Medium · QA-WIT-01** · incomplete duty schedule on #59 | Seokjin’s work Calendar, `cal:ev_sjw_int2`, and checked to-do, `notes:n_sjw_todo`, list only Min Y. and Jung H. for Friday. The additional recordings, `a_int_jaehyun` and `a_int_mingyu`, are dated 12:05 and 13:10 that same Friday. | Those comparing his calendar with Voice Memos get two different rosters. Add Lee J. and Kim M. to those two existing Friday lists in EN/FR. Claude independently flagged the two records on #59. |

### Missing context

| Severity and ID | Exact location and reader’s reasonable interpretation | Narrative impact and smallest correction |
| --- | --- | --- |
| **Medium · QA-NAR-04** · unexplained reference | First work-phone inbox, principal’s “Records for Park Jimin,” `ml_sjw_kang`. In English the body says the records are enclosed. The mail has no attachment and the initial Files screen has no named records. | A reader pursues a nonexistent enclosure at the outset. Link the intended existing record if it is approved for the opening, or correct the delivery sentence. |
| **Medium · QA-NAR-07** · missing public epilogue access | Courier live page on the deployed version. Four posts fall after all readable social snapshots, including the school assembly reactions and one canon-only resignation reaction. | Readers lose a public perspective on what institutional reform meant. #52 restores those exact four cards. Thirty-two Chromium/WebKit clock, branch and language cases passed at `2906ffa`. |

### Unclear progression

| Severity and ID | Exact location and reader’s reasonable interpretation | Narrative impact and smallest correction |
| --- | --- | --- |
| **High · QA-GUIDE-01** · unclear progression | Work-phone Case Files and Stuck? after `r_last`, with recordings pending. One message says four summaries are in Case Files. The actual recording instruction is in a later message. A reader taking the first instruction encounters an empty Case Files or a generic “nothing is blocking you” hint. | The blind reader stalled even though they had correctly followed the lead. #66 points to Voice Memos from the two affected screens only while a summary is one recording away. It leaves all dialogue, review gates and proof intact. Both browsers and languages passed the targeted regression. |
| **Medium · QA-PRF-02** · unclear objective | Just before the contradiction lead, a player who leaves Yoongi or a required follow-up outstanding can have no actionable hint naming it. The brief later asks for a comparison although the dated roof note can suffice alone. | Surface the existing outstanding task in the hint. Clarify that an independently dated record can establish the discrepancy. Keep the approved standalone path and leave the question of mandatory prerequisites with the narrative/progression owners. |

### Differences between English and French

| Severity and ID | Exact location and reader’s reasonable interpretation | Narrative impact and smallest correction |
| --- | --- | --- |
| **High · QA-FR-04** · missing public context | French Safari → Bamboo Forest (`web:w_bamboo`). The board shows three posts in French and seven in English. Reddit quotes a missing dated source. | A French reader cannot independently weigh the quotation or challenge the forum’s interpretation. #65 restores parsing for localized date labels. The same seven IDs, their text and dates passed in both languages and both browsers on that branch. |
| **Medium · QA-FR-02** · altered clue meaning | French Hoseok note `n_h_night` shifts Feb 13 to Feb 12. French `web:w_bamboo` #1184 and Reddit `rp_bamboo_board` gender the same anonymous writer differently. French #0861 resolves an ambiguous departure as a transfer. | One language changes the chronology or appears to rule out a witness the other leaves possible. Correct the single date and the affected French clauses. Preserve the author’s ambiguity. |

### Portable copies and early revelations

| Severity and ID | Exact location and reader’s reasonable interpretation | Narrative impact and smallest correction |
| --- | --- | --- |
| **High · QA-WR-03** · premature testimony in portable copies | Download a Reader from the private Writer and enter Case Files after the first lead with Jungkook’s recording unheard. On #63’s exported HTML, `d_stmt_jk` opens and grants its viewed state using `phase:2` alone. At the same checkpoint on Pages it stays hidden until `heard:a_int_jk`. | Standalone copies let a newcomer read the historical-roof claim ahead of the interview. Export the release-prepared player with the author’s edits and test the actual downloaded file on both sides of the hearing requirement. Confirmed in both browsers. [Issue #70](https://github.com/artygguks/who-killed-park-jimin/issues/70) |

## Character relationships and expanded witnesses

The initial interview in #59 introduces Jaehyun as someone who sat at Jimin’s table and acknowledges their friendship before minimizing his role. Mingyu places himself in the same group, then describes basketball and Jimin’s council duties. The player learns their relationship from what they say and do. Neither self-reported Tuesday alibi becomes police corroboration. The cafeteria record and later interviews distinguish the person who took the picture, the person who posted it, the caption writer and the person who pressed for removal.

The shared conversation (`c_jaehyun_mingyu`, 38 messages) moves from a borrowed charger and basketball jokes to grief, deflection and the February 16 admission that they entered the building. A newcomer reaching it after the CCTV and both existing follow-ups can identify the building and understand why Jaehyun wants to change the subject. Neither witness claims to have seen the fall. Both silent recordings played their opening question and then switched speaker and caption at the timed response in English and French in both browsers. The two recovered phones showed 38 messages, with Mingyu’s admission correctly switching between an outgoing and an incoming bubble. Chromium and WebKit verified this from an older v2 checkpoint in both languages. The initial audio is optional after `r_last`. The limited phones require the existing `r_social`, CCTV view and both follow-up flags. Each device identifies the basis of its limited extraction. No additional clue or new suspect is needed to finish either ending. The documented dates and consent are adaptation details, beyond the available original-source verification. [Witness PR and narrative brief](https://github.com/artygguks/who-killed-park-jimin/pull/59)

The six original recordings have the same speakers, timings, English lines and French lines on the public build and the combined witness build. The five existing interactive follow-ups, required leads, reconstruction, dialogue options and ending tables also compare equal in the built players. The publisher’s collaboration rules protect the six recordings. QA-NAR-05 concerns the separate written summary.

## Unexplained references

| Question and classification | Introduced → where a player can resolve or qualify it |
| --- | --- |
| Last library meeting · later answer | Jimin and Hoseok’s messages → volunteered backup and Hoseok’s interview. Planning to meet is distinct from seeing Jimin leave. |
| Who took, captioned, posted and removed the lunch photo? · later answer | Jungkook’s experience → group timestamps, takedown exchange and Jaehyun’s follow-up. His hurt and relief both make sense without implying guilt. |
| Why conceal the sea-house incident, calculus contact or group messages? · red herrings with payoffs | Party messages, evasive statements and Taehyung’s riddle → Yoongi’s follow-up, Jungkook’s circumstances, calculus exchange and the archived thread. They have reasons to hide conduct independent of the death. |
| Did the school fail Sehyun? · later answer | Public statement and memorial language → private transfer correspondence, counselling replies, closed file and later public material. The player sees why official language and private records differ. |
| Did a camera prove a student fell or was pushed? · deliberate limit | Private entrance report → Taehyung’s explicit limits → later public disclosure of a separate roof camera. The roof sequence he imagines is intentional. The March 13 overstatement is the specific defect. |
| Who was Hyung, and why was the first investigation steered? · later answer | Masked contact → dated foreknowledge, calls, guardian records and official registry → private investigation and final reports. Keep independent historical Safari searches available. |
| Anonymous board author and anonymous film tip · intentional ambiguity | Anonymous posts and public reporting. The two sources do not establish the speaker’s identity. Neither is required to identify the killer. French should preserve that uncertainty. |
| Parked car photo and changed duty roster · red herrings with payoffs | Public car photo → date correction and fundraiser record. Conflicting rota impressions → amended sheet and message from the Chief. Both are optional. |
| Enclosed school records · missing context | Principal’s first email promises an enclosure that the player cannot open. This is the concrete unresolved thread in the examined opening records (QA-NAR-04). |

### Abandoned storylines

The missing enclosure is an actionable promise without a destination. The source of the film tip and the exact words spoken on the historical roof remain deliberately open in the available records. The dating, closure and confidence problems in the editorial findings are narrower than an unresolved central plot.

## Ending comprehension and emotional impact

In the canonical ending, the player has read the truthful draft and the draft that closes the case. Silence means Namjoon must decide what to put on record. The empty desk, the public plaque and the private receipt give different meanings to “case closed.” The later reform acknowledges harm while leaving the player with the personal cost of concealment. The receipt timestamp undermines that sequence. Preserve the silence itself and the unresolved source of the tip.

In the alternate ending, Seokjin asks for the truthful report, offers to be at his desk at nine, and asks that his mother be told before the press. The arrest and trial article follow from that choice. The case leaves room for disagreement about justice while answering what happened procedurally. The scheduled trial provides an ending without inventing a verdict. The two paths share later revelations about the school. That overlap is supported by their respective epilogues.

## Publication decision

The public release is accessible now. Hold an unrestricted first-time-player recommendation until reviewers resolve the unsupported evidence pairings, witness attribution, final report and receipt, and verify the early interview signpost and French source on Pages. A second open tab can erase newer evidence on the live game. [PR #69](https://github.com/artygguks/who-killed-park-jimin/pull/69) passed the two-tab regression in both browsers and awaits peer review. Hold portable HTML distribution for the separate premature-summary issue. Its smallest reproduction is in the [technical audit](QA-AUDIT.md).

A controlled spoiler-free playtest is appropriate for the next verification. The eight full fresh-save engine/language/ending combinations remain open. No amount of automated branch coverage establishes that a new human reader independently earned the ending.
