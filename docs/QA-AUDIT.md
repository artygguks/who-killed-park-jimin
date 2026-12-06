# WKPJ independent audit

**Status:** Findings below contain investigation and ending spoilers. This is a working audit. Completion requires the full fresh-save matrix and checking the unresolved story questions with the source or author.

## Scope and evidence standard

The audit began on release commit `15afd85`, including the #50 consistency corrections and #51's 17 Reddit threads and 97 replies. The separately reviewed mobile redesign shipped during the audit at `ec40fff`. Findings name the revision or build that produced them. Scope includes the public game, its matching local build, and the separate private Writer.

I checked the repository, supplied files, and canon references for the original *No Signs of Foul Play*. The full fanfiction was unavailable. The private story bible, recorded author decisions, and the adaptation itself are the accessible sources. The adaptation's other linked fiction does not establish faithfulness to the source. [Confirmed chronology decisions](https://github.com/artygguks/who-killed-park-jimin/issues/20) · [Later Safari search decision](https://github.com/artygguks/who-killed-park-jimin/pull/27)

- **Browser reproduced** means a real player or Writer control exhibited the behavior. A checkpoint isolates the issue **at** a known milestone. Only runs beginning with no save and reaching the epilogue through ordinary controls count as full natural runs.
- **Source confirmed** means accessible records or action schedules establish the discrepancy. It does not imply the complete route was replayed.
- **Design question** means the records support more than one reading, or an author-approved shortcut may intentionally accept weaker proof. These findings do not authorize a canon change.
- **Verified locally** means a correction has passed its stated test build. **Live verified** requires checking the deployed bytes and public behavior.

### Sources consulted

[Collaboration rules](COLLABORATION.md), [canon index](canon/README.md), [master timeline](canon/TIMELINE.md), [chronology findings](canon/chronology-findings.md), [unlock map](canon/UNLOCK-MAP.md), [clue matrix](canon/CLUE-MATRIX.md), [spoiler audit](canon/spoiler-audit.md), [content contract](canon/CONTENT-CONTRACT.md), [Spotify notes](canon/SPOTIFY.md), and the author-only bible (record IDs `b_overview`, `b_timeline`, `b_adapt`, `b_progress`). Some reference tables describe older builds. Where they disagree with `15afd85`, use the current actual release data and record the divergence. The glossary in #49 was pending when this audit began. [Team discussion](https://github.com/artygguks/who-killed-park-jimin/issues/18) · [Playthrough issue](https://github.com/artygguks/who-killed-park-jimin/issues/15)

The [dedicated editorial and comprehension review](QA-COMPREHENSION.md) records player knowledge by stage, the witness-phone review, and the publication decision.

## Findings register

| ID | Severity | Category | Finding | Owner | Status |
| --- | --- | --- | --- | --- | --- |
| QA-WR-01 | High | Writer | Pulling a newer record can make an older full draft publishable over it | Codex | Mock remote reproduction, fix verified in [#62](https://github.com/artygguks/who-killed-park-jimin/pull/62) |
| QA-WR-02 | High | Writer privacy | Portable Reader download retains private Reddit classifications and notes | Codex | Downloaded Reader verified in [#63](https://github.com/artygguks/who-killed-park-jimin/pull/63) |
| QA-NAR-01 | High | Ending chronology | Canon Records System receipt predates the choice that generates it | Claude | Source confirmed, open |
| QA-NAR-02 | High | Investigative logic | Confidential report claims actual roof presence from proof documenting building entry and exit | Claude | Source confirmed, explanation or wording correction needed |
| QA-NAR-03 | Medium | Ending chronology | Canon school review notification announces publication before the article date | Claude | Source confirmed, open |
| QA-NAR-04 | Medium | Phone realism | Principal's first email says records are enclosed but includes no attachment | Claude | Fresh browser reproduced, open |
| QA-PRF-01 | High | Evidence acceptance | Some required leads accept records that neither corroborate each other nor prove the requested proposition | Claude + Codex | Legal milestone browser probes reproduced, proof rules need design review |
| QA-PRF-02 | Medium | Player guidance | “Two records” contradiction wording and lead signposting diverge from accepted and required paths | Claude | Browser/source confirmed, canon/design question |
| QA-FR-01 | Medium | Localization / discovery | Notes and Mail cannot find titles as displayed in French | Codex | Browser reproduced, correction verified locally |
| QA-FR-02 | Medium | Localization / clue fidelity | One chronology note shifts a day and a public quotation adds or changes identifying information | Claude | Source confirmed, open |
| QA-FR-03 | Low | Localization / navigation | Tutorial uses a different name from the actual device picker | Claude + ChatGPT | Source confirmed, open |
| QA-UI-01 | Medium | Compact iPhone | Dynamic Island partially intercepts the return-to-Evidence control on recovered phones | Codex | Browser reproduced, correction verified locally |
| QA-UI-02 | Medium | Compact iPhone | Old forum dark surface leaves dark system chrome difficult to read | Codex | Reproduced on old build, redesign addresses default light appearance |
| QA-WR-03 | High | Portable Reader | Exported Case Files opens Jungkook’s summary before the recording | ChatGPT | Chromium and WebKit confirmed, [#70](https://github.com/artygguks/who-killed-park-jimin/issues/70) |
| QA-WIT-01 | Medium | Witness schedule | #59’s additional Friday interviews are missing from the work-phone roster | ChatGPT + Claude | Confirmed on the draft in two records, [#59](https://github.com/artygguks/who-killed-park-jimin/pull/59) |
| QA-SV-01 | Critical | Player save | A second, older tab can erase newly saved evidence | ChatGPT + Codex | Verified in both browsers on [#69](https://github.com/artygguks/who-killed-park-jimin/pull/69), pending peer review on this snapshot |
| QA-SV-02 | Medium | Phone switching | A deferred passcode check can unlock a phone after the player leaves | Codex | Baseline reproduction, verified on [#45](https://github.com/artygguks/who-killed-park-jimin/pull/45) |
| QA-GUIDE-01 | High | Player guidance | When the first interviews arrive, an empty Case Files screen and a generic hint can strand a player | Codex | First-time run, correction in [#66](https://github.com/artygguks/who-killed-park-jimin/pull/66) |
| QA-FR-04 | High | French public sources | Bamboo Forest drops four dated posts, including the source of a Reddit thread | Codex | Fixed locally in [#65](https://github.com/artygguks/who-killed-park-jimin/pull/65) |
| QA-FR-05 | Low | French presentation | A pinned title bypasses translation and the opening warning has grammatical errors | Claude + ChatGPT | Browser reproduced, open |
| QA-NAR-05 | High | Testimony | Jungkook’s interview summary attributes facts to him that he did not testify to | Claude | Recording and summary compared, open |
| QA-NAR-06 | Low | Public chronology | A forum thread confuses the day of death and the day of discovery | Claude | Dated source comparison, open |
| QA-NAR-07 | Medium | Public epilogue | Four public posts had no readable path in the deployed epilogue | Claude | [#52](https://github.com/artygguks/who-killed-park-jimin/pull/52) passed 32 timed browser cases |

### QA-WR-01 — Stale draft after Get latest

- **Reproduction:** In a clean private Writer, edit only a note's title. Before publishing, simulate another editor changing its body on GitHub. Publish to get a conflict, choose Get latest, then publish the same draft again. Reproduction used a mocked repository and isolated browser storage.
- **Expected:** Keep the newer remote body and the original local draft until the author explicitly rebases or reapplies their edit. A refresh should preserve this safety.
- **Observed:** Get latest updates the cached basis used by the comparison. The stale full draft then writes over the remote body even though the author edited only the title. Record `notes:n_j_todo`. `writer-github.js` conflict comparison and pull cache.
- **Reference and correction:** Writer edit preservation in [collaboration rules](COLLABORATION.md). Track the baseline seen when each draft starts, independently from the pull cache, across reload. Verify rejection after pull and reload, and recovery via an explicit fresh edit. No live credential or publish was used.

### QA-WR-02 — Writer-only forum data in a portable Reader

- **Reproduction:** In `15afd85` Writer, open Overview and export Reader HTML. Inspect the downloaded Reader's ordinary story records, then compare to the public build. Record `rposts:rp_first_reports` and nested replies.
- **Expected:** Strip `rel`, `authorNote`, `verifiedBy`, and `disprovedBy` from public and exported Reddit rows recursively. Keep public copy, citations, record IDs, and gates. Omit the bible.
- **Observed:** The Pages build removes these fields. The portable export excludes the bible but includes post and comment classifications.
- **Reference and correction:** [Content contract](canon/CONTENT-CONTRACT.md). Public build and portable Writer export now use a shared record serializer on the correction branch. A real downloaded Reader passed recursive data checks in Chromium and WebKit, including public draft edits and stable comment IDs. The separate QA-WR-03 reproduction confirms a progression difference in that same exported format.

### QA-NAR-01 — Final filing receipt timing

- **Reproduction:** Complete the canonical ending, unlock Namjoon's phone, and open the Records System receipt in Mail. Compare `mails:ml_nj_records` with `events:e_final_ask` and `dialogues:dl_final`.
- **Expected:** The receipt for deleting the confidential report reflects the choice that determines its fate. **Observed:** The receipt is marked 13 March 23:19. The final question arrives at 23:40, and the canon choice advances the clock to 23:58 before the ending is recorded.
- **Canon and resolution:** `b_overview` and `b_progress`, [master timeline](canon/TIMELINE.md). Have Claude reconcile the receipt date with the approved ending. Verify both language versions and the alternate ending's exclusion.

### QA-NAR-02 — Report claims more than the displayed sources show

- **Reproduction:** Read the final confidential report `docs:d_nj_conf` from the work phone. Compare “eighteen minutes on the roof” with the camera location in `docs:d_cctv_2025` and the witness limitation in `docs:d_tae_conf`. Check the eventual `web:w_courier_tip` date.
- **Expected:** A pre-decision report separates observed movement and inferred motive. **Observed:** The documents show eighteen minutes in the Main Building. The witness disclaims seeing the roof. The later public tip, dated 16 March, establishes roof footage. The report asserts roof presence as a fact on 13 March. A private acquisition of footage is part of the bible, but its transfer to Namjoon before this conclusion was not established in the inspected records.
- **Canon and resolution:** `b_overview`, [clue matrix](canon/CLUE-MATRIX.md). Claude should identify an available source or limit the report to the building window. Leave actual historical events unchanged. Regression needed for both translations and both report choices.

### QA-NAR-03 — School review published after its own notification

- **Reproduction:** Follow the canon epilogue and compare the school review notification with its destination `web:w_hanseong_review` and the active clock. In `events:e_epi1` the notification follows the 18 March 10:05 clock and precedes the 23 March jump. The article is dated 19 March 09:00.
- **Expected:** The announcement and its link become available together on or after publication. **Observed:** The action schedule announces the outcome earlier. The notification can send players to an article before its date.
- **Canon and resolution:** [Timeline](canon/TIMELINE.md), public source visibility in [content contract](canon/CONTENT-CONTRACT.md). Align the action schedule with the article date and replay the actual notification. The canon mailing, Reddit discussions, and public dated records should agree.

### QA-NAR-04 — Missing attachment in the first work-phone inbox

- **Reproduction:** From a fresh public game, open Seokjin's police phone → Mail → Inbox → “Records for Park Jimin” (`ml_sjw_kang`). Compare the body with the attachment area and initial Files Recents.
- **Expected:** The enclosed records are attached or the message accurately explains their disposition. **Observed:** The body says academic and disciplinary records are enclosed. The mail has no `att` field or link. The initial Files Recents do not include the named records.
- **Canon and resolution:** Early institutional questions in [clue matrix](canon/CLUE-MATRIX.md). Claude should check the intended record and either connect an existing permissible attachment or revise the email. Verify both languages with the first accessible snapshot. No new disciplinary history is implied.

### QA-PRF-01 — Accepted packets that do not support the stated conclusion

- **Reproduction:** At each lawful lead checkpoint, open the records, save the following, go to Evidence → applicable lead → Attach evidence, select the listed packet, and submit. Chromium and WebKit accepted all five.
  - `r_last`: `posts:po_j_lib` and `m:c_jh:sayingyou` (next-morning hearsay does not establish last contact).
  - `r_alibi`: `m:c_tk:minho` and `m:c_tk:curfew` (a text and a curfew mention alone do not place the two people for the relevant interval).
  - `r_contra`: `t:t_alone` and `docs:d_file2025` (different years and events, with no meaningful comparison).
  - `r_family`: `calls:k_s_0104` and `calls:k_sj_0215` (different dates, opposite sides of different calls).
  - `r_night`: `docs:d_guard2` and `web:w_hanseong_lib` (public library hours do not establish someone's knowledge of an individual's routine).
- **Expected:** The accepted packet demonstrably supports both propositions, or the lead frames it as a lead worth pursuing and delays the stronger conclusion. **Observed:** Independent OR groups recognize each item's key, so unrelated items can satisfy a purported comparison.
- **Canon and resolution:** [Clue matrix](canon/CLUE-MATRIX.md), `b_progress`. Claude should approve compatible alternatives. Codex can then enforce compatible pairings in the engine when needed, with negative tests alongside each valid path. Preserve legitimate single items that actually support multiple propositions. Check that stricter proof still remains discoverable in both languages.

### QA-PRF-02 — Contradiction framing and missing signposting

- **Reproduction:** From an eligible `r_contra` checkpoint attach only `notes:n_sjw_roof` in Chromium, in EN and FR. Before lead eligibility, compare the live task cards, `h_contra` and the Yoongi lead/interview state.
- **Expected:** Players distinguish a self-contained clue from a required two-record comparison and can identify prerequisites still pending. **Observed:** The brief asks for two sides of a comparison but accepts the note alone. The author-only progression notes explicitly permit it as an alternative. Those notes also describe Yoongi as optional, while the shipped gate requires `req:r_yoongi` and other recordings and follow-ups, with its contradiction hint hidden until eligibility.
- **Resolution:** Design and guidance discrepancy, with no established softlock. Claude should align player-facing evidence language and check whether there is an accessible nudge for pending prerequisites. Keep the approved standalone clue path unless the author decides otherwise. [Unlock map](canon/UNLOCK-MAP.md)

### QA-FR-01 — Search uses English while displaying French

- **Reproduction:** With Sehyun's unlocked archived phone in French, open Notes → All. Search for the displayed title of `n_s_seoul`, « des choses que j'aime chez Seoul ». Then open Mail → Sent and search for the displayed subject of `ml_s_transfer`, « Demande de transfert ». Chromium at 375×667.
- **Expected:** Searches find records using their displayed language and do not index protected note text. **Observed:** The French queries hide both records while the English originals match.
- **Resolution:** [PR #60](https://github.com/artygguks/who-killed-park-jimin/pull/60) passed targeted Chromium and WebKit tests. Index translations using the game's active dictionary in addition to original text. Keep note body exclusion while locked. Verify English, French, accented queries, unlocked titles, and locked note confidentiality.

### QA-FR-02 — Chronology and source quotation parity

- **Reproduction:** Compare EN/FR `notes:n_h_night`, then compare `web:w_bamboo` posts #1184 and #0861 with `rposts:rp_bamboo_board`. This was a source comparison of the baseline and pending French PR file scopes.
- **Expected:** Hoseok's note retains 13 February. The anonymous poster stays ungendered in both the French source and its quotation. The school departure keeps the original ambiguity. **Observed:** French text says 12 February. The same French #1184 quotation is feminine in Safari and masculine in Reddit. #0861 in French Safari adds the explicit claim of a school transfer.
- **Resolution:** Claude should align French wording with the source meaning and same-speaker quotation, preserving ambiguity. Separately, `docs:d_inc_report` renders dark sneakers as dress shoes on this baseline. That correction is in #54. [Glossary work](https://github.com/artygguks/who-killed-park-jimin/pull/49) · [Work-phone translation](https://github.com/artygguks/who-killed-park-jimin/pull/54)

### QA-FR-03 — Device finder terminology

- **Reproduction:** Open the French introductory guide and then the Evidence app's device picker or the first passcode hint (`h_pass`). **Expected:** The guide quotes the control a player can find. **Observed:** Guide uses « Images forensiques » and the control/hint use « Copies des téléphones ». Sources `src/reader.js`, `src/locale-data.js`.
- **Resolution:** Align with the approved glossary after #49. Verify from a clean French browser before the second phone opens.

### QA-UI-01 — Status control partly behind the Island

- **Reproduction:** Open a recovered phone such as Jimin's via Evidence on a compact 320×548 viewport. Tap the trailing edge of the French « Preuves » status-bar button.
- **Expected:** The whole visible return control and signal area clear the Dynamic Island. **Observed:** The button spans approximately x=48–105, Island x=98–222, and the overlapping portion hits the Island. Signal controls also cross that boundary. Desktop geometry cleared it.
- **Resolution:** [PR #61](https://github.com/artygguks/who-killed-park-jimin/pull/61) passed the targeted Chromium and WebKit checks. Keep status-bar hit targets and system indicators in the available side columns without redesigning the screen. Verify taps and clearances in EN/FR, Chromium and WebKit.

### QA-UI-02 — Dark Reddit obscures system chrome

- **Reproduction:** On the previous public build, open Reddit in French on the work phone at 320×548. **Expected:** Status indicators and the home bar stay legible. **Observed:** Dark indicators sit over dark surfaces. The refreshed #55 default light forum restores readable contrast on the tested viewport.
- **Resolution and verification:** #55, visually compared in compact Chromium. Continue explicit dark-mode checks. Local screenshots `chromium-live-compact-reddit.png` and `chromium-pr55-compact-reddit.png` document the old build and refreshed view.

### Other reproductions and corrections

| Finding | How to reproduce and what it means | Smallest correction and verification |
| --- | --- | --- |
| QA-SV-01 | Open the same saved Jimin Notes session in two tabs. In A, bookmark `notes:n_j_todo`. In B, change language. Reload A. Its bookmark disappears because `src/core.js` writes B’s older full state. Reproduced in Chromium and WebKit. | Detect a newer stored investigation before replacing it. Tell the stale player how to resume or keep a separate copy. Verify a two-tab bookmark and intentional import/reset. Both engines verified the new bookmark survives, explicit import and reset work, and an older tab cannot resurrect the reset case on #69 (`42084fc`). |
| QA-SV-02 | Enter Jimin’s correct code and switch to the work phone before the scheduled keypad completion. Return to Jimin. The unobserved attempt has unlocked the phone. | Cancel the pending check when leaving its phone. Chromium reproduced on the baseline and passed the earlier #45 head `0427495`. |
| QA-GUIDE-01 | Submit the opening library lead, open the Case Files and Stuck? screens before completing any interview. The message says four summaries are in Case Files, which can read “No case files yet.” The hint later says “Nothing is blocking you right now” with no open lead. The attachment redirects to a recording. The actual dependency is completing the relevant recordings. | #66 names Voice Memos and offers the appropriate route without exposing testimony. The normal recording guard remains. Chromium and WebKit checked both languages. See the [comprehension review](QA-COMPREHENSION.md). |
| QA-FR-04 | After the board becomes public, open `web:w_bamboo` through Safari in French and compare English. The French board omits #1184, #1179, #0861 and #0602. Reddit’s quotation cannot be checked in its own source. `src/sites.js` accepted only numeric dates. | #65 parses the localized date heading. All seven IDs, quotes and dates, including inherited dates, and the publication gate passed in both languages and both browsers on its branch. |
| QA-FR-05 | View Taehyung’s pinned note in French. Its list title remains “📌 to sehyun (unsent)” even with the #56 translations. In the first warning, the shipped text includes « quelqu’un que vous avez confiance » and « Votre progression enregistre ». | Render the pin separately from the translated title. Correct the two warning phrases in the active dictionary. Check the first French session and the pinned row. |
| QA-NAR-05 | After listening to `a_int_jk`, open `docs:d_stmt_jk`. Jungkook says Taehyung asked him to check and the post was gone. He learned about a student who died **at the school** from dorm mates. The summary attributes the takedown and the **same roof** to him. | Limit the two summary bullets to his account in EN/FR. Preserve the approved recording. Independent corroboration remains in `c_tk` and the historical file. |
| QA-NAR-06 | Open `rposts:rp_bamboo_board`. Its title calls #1184 (11 Feb) a post from the day Jimin died. The case dates his death to 10 Feb and discovery to 11 Feb. | In the forum title, refer to the day he was found in both languages. Keep the poster’s interpretation and later public correction. |
| QA-NAR-07 | The live Courier page omits `ch_schoolhours`, `ch_resign_parent`, `ch_hall`, and `ch_assembly_doors`. The available social phone snapshots predate those posts. | #52 includes the four cards with their existing clock and branch conditions. See the verified cases below. |

QA-WR-03 uses an actual downloaded Reader from #63. From a first-lead checkpoint in both engines, Case Files → Jungkook’s summary displayed its full text and set `view:d_stmt_jk` with `heard:a_int_jk` false. Pages correctly omitted the row. Its document requires both `phase:2` and the recording. The export only requires `phase:2`. Reuse the prepared public progression data and guard code in the export while retaining Writer edits. Retest the downloaded HTML before and after the recording. [Issue #70](https://github.com/artygguks/who-killed-park-jimin/issues/70)

QA-WIT-01 is limited to #59. Open Seokjin’s 13 February Calendar entry `ev_sjw_int2` and his checked work-note roster `n_sjw_todo`. They list Min Y. and Jung H. for Friday. In Voice Memos the two additional interviews took place that Friday at 12:05 and 13:10. Add Lee J. and Kim M. to the two Friday lists in EN/FR, then compare them with the recordings. [Independent editorial review](QA-COMPREHENSION.md)

## Player and release test ledger

| Run | Start | Scope and result |
| --- | --- | --- |
| First-time Chromium, English at 390×844 | No save, normal public UI, no story guide | Opening, first passcode inference and the unlinked school email. Extended run documented below |
| Standard repository suite | Exact checked source and deployment | Both solver paths, reader/pacing, chronology, spoiler fixtures, Writer build and content privacy. The solver automatically enumerates reachable evidence and grants discovery flags, so a green solver does not establish player fairness |
| #55 browser regression | Targeted app and legacy fixtures | Chromium and WebKit app flows, compact navigation, refresh, preserved evidence, and separate private Writer edits. Claude independently reviewed its combination with #51 |
| #55 public deployment | GitHub Pages commit `ec40fff` | [Successful build and deployment](https://github.com/artygguks/who-killed-park-jimin/actions/runs/46958721558). Served HTML matched the checked local build byte-for-byte. Both Writer routes returned 404 |
| Ending coverage | Confrontation checkpoints and automated solver | On live `ec40fff`, both choices passed from a post-confrontation save in both languages and both engines. Reopening the report after reload, the final choice, the canon memorial/alternate trial article and alternate arrest news, plus the private receipt gate and bonus phone, matched each path. #52 received separate coverage |

The fresh English reader identified their role, inferred Jimin’s passcode, saved the library exchange, submitted the first lead and obtained Hoseok’s backup. They chose the optional reply about his mother. They followed the advertised summaries into the Case Files dead end, heard Taehyung’s recording, and subsequently reached Jungkook’s original interview. They did not reach an ending. In a fresh French WebKit press-first run, the reader completed the tutorial and read the current Courier article before the first lead. Searching “Hanseong 2025” opened the earlier French article naming Sehyun without granting the family link, private phone or CCTV view. A separate French run’s later Jimin keypad interaction was inconclusive. The [comprehension report](QA-COMPREHENSION.md) distinguishes these observations from later-stage source reconstruction.

On the public Chromium build we also refreshed during the first conversation, confirmed that a wrong PIN increments once, returned to the prior phone, switched EN → FR → reload → EN, bookmarked a specific message, submitted it, and recovered the Hoseok unlock on reload. Separate fixtures checked an old v2 save with omitted fields and preservation of malformed raw JSON for recovery. A short partially reviewed recording kept its covered time interval across refresh without unlocking the summary. Cross-app navigation, saved item keys and compact scrolling passed on public Chromium.

Private Writer controls were exercised on desktop Chromium and WebKit for a direct message, contact, group picture, social caption, photo, note, mail, case document, original subtitle line, French playlist and French Reddit reply. Drafts reloaded with sibling records and stable IDs preserved. Mock GitHub requests covered publish conflicts. A real publish using the author’s account and physical iPhone Safari remain untested.

## Required full-playthrough matrix

A cell closes only with a fresh browser session, ordinary progression through all required leads and follow-up interviews, final choice, and public/private epilogue verification. Desktop and compact viewport coverage must accompany the engine/language matrix. Physical iPhone Safari was unavailable.

| Ending | Language | Chromium fresh | WebKit fresh |
| --- | --- | --- | --- |
| Canon | English | Open | Open |
| Canon | French | Open | Open |
| Alternate | English | Open | Open |
| Alternate | French | Open | Open |

## Chronology, witnesses and player proof

### Chronology cross-check

`node build.js` and `node test/chronology.js --all` on the baseline parsed 1,752 timestamp fields, checked 35 weekday/date pairs, ordered 548 messages, and compared seven device clocks. There were zero errors and one warning for entries later than every social feed snapshot. The warning is broader than observed unreachability, as 22 already have a public alternative route.

| Time (KST) | What happened and what the records establish |
|---|---|
| 2024-07-20 | The sea-house party establishes a pattern of concealment and specific witnesses. Voicing a wish to conceal it is not evidence that these people killed Jimin. `d_iv_yoongi`, `iv_yoongi`, Bible `b_timeline`. |
| 2024-10-08–2025-02-08 | Early harassment, counselling answer, transfer request dated Jan 4, refusal Feb 1, then Sehyun stops attending from Feb 8. The student and school each had information absent from the formal police file. `ml_s_counsel1`, `ml_s_counsel_auto`, `ml_s_transfer`, `ml_s_denial`, `a_tae_conf`. |
| 2025-02-12 23:52 | Sehyun and his brother's matched 846-second call precedes his death. Their archived numbers and contact records corroborate who was on the call. The registry settles exact kinship later. `k_s_0212`, `k_sj_0212`, `d_registry`. |
| 2025-02-15 22:52–23:47 | Entrance CCTV records Sehyun at 22:52, three students entering at 22:57 and leaving at 23:15. Estimated fall 23:23, reported 23:47. The 23:20 deletion talk is intentional and author-confirmed, and precedes reactions to the death. The entrance camera does not show who was at the roof edge. `d_file2025`, `d_cctv_2025`, `c_center`, #20. |
| 2025-02-16–02-18 | Historical phone is imaged and archived. Namjoon returns from leave and countersigns Park's closure. Principal's archive and public brief remain independently findable with the relevant search on the first day of the 2026 case. `d_file2025`, `ml_nj_leave`, `devices:sehyun`, `w_courier_2025`, `w_hanseong_stmt25`, #27. |
| 2025-03-06 and 2025-11-03–17 | Seokjin obtains private entrance-camera material, inspects the site and seeks reopening. The Chief refuses. The unsolicited/private records and formal school-request log are separate sources. `ml_sj_contractor`, `n_sj_s`, `n_sjw_roof`, `d_access_log`. |
| 2026-01-27 to 02-09 | Jungkook's cafeteria photograph establishes exactly who sent, authored, posted and removed material. The documented Feb 1 access-camera fault, Feb 3 facilities notice, Feb 9 civic budget article, and photographed school routine are public context with independent dates. `c_center`, `w_hanseong_facilities`, `w_courier_budget`. |
| 2026-02-10 19:41–21:47 | Car arrives at 19:41, memo 19:46, library text 20:47 and post 20:58, guard around 21:08, unsent draft 21:09, Hoseok arrives after departure, estimated fall around 21:20, car leaves at 21:47. Alibi statements and police timing aren't individually conclusive. `d_parking`, `a_sj_parking`, `c_jh`, `po_j_lib`, `d_guard2`, `d_nj_timeline`. |
| 2026-02-11 03:10–14:14 | Private message precedes 05:20 discovery, 05:22 report and 05:47 official arrival. The principal gives his private interview at 07:10 and a public statement at 13:00. The compiled news article includes its 14:10 update before the playable 14:14 start. `c_s_hyung:done`, `d_inc_report`, `a_int_kang`, `w_hanseong_stmt26`, `w_courier_jimin`, `meta:main`. |
| 2026-02-13–02-21 | The first lead prompts Hoseok's restricted backup and interviews. Taehyung's phone precedes Sehyun's archive access. The institutional trail prompts Namjoon to obtain the closed file and entrance footage, despite Seokjin's deliberate reluctance. `r_last`, `r_photo`, `r_sehyun`, `r_inst`, `r_social`, `e_nj_file`, `d_access_log`. |
| 2026-03-03–05 | Taehyung gives a voluntary statement and expressly disclaims rooftop eyewitness knowledge. The new family certificate, March 4 extraction and guard/parking records precede the approved March 5 confrontation. `a_tae_conf`, `d_tae_conf`, `d_registry`, `d_fullext`, `d_guard2`, `d_parking`, `deduction:main`, #20. |
| 2026-03-13–14 | Two drafts appear in work Mail after the confrontation. The final choice controls what Namjoon files. Canon records a closure. Alternate records arrest/charge. Two documentary inconsistencies are listed below. `ml_sjw_reports`, `e_final_ask`, `dl_final`, `d_closure`, `d_arrest`. |
| 2026-03-16–09-14 | Both timelines receive the new roof-camera report and memorial process. Canon shows the mayor's statement, the empty desk and the closure under the policy reform. Alternate shows the reported arrest and a trial set for October. The original source leaves the tipster ambiguous according to Bible `b_adapt`. `w_courier_tip`, `w_hanseong_review`, `e_epi2`, `w_courier_plaque`, `w_courier_trial`. |

### Knowledge and relationship matrix

| Character | Knows, claims, or conceals | What another character or the player can establish |
|---|---|---|
| Park Jimin | Controls the student-council social circle. Cared for Hoseok and his younger brother. Actively participated in scholarship-student harassment. Privately authors the cafeteria caption and avoids a visible posting trail. | Group messages assign caption and posting to different participants. The 21:09 draft indicates a detective and the roof. It was never sent to Hoseok. `c_center`, `d_iv_jaehyun`, `c_jh:draft`, `n_daily_j_sizes`. |
| Choi Sehyun | Mathematically gifted scholarship student. Asked for counselling and transfer. Confided in his older brother. Anonymous board posts capture the school context without naming the speaker or supplying a sworn account. | Letters and old phone establish responses and the privately saved contact. Formal registry proves maternal half-siblings. Entrance footage places him and the other pupils in the building, while the actual roof footage enters public knowledge later. `ml_s_transfer`, `ml_s_denial`, `k_s_0212`, `d_registry`, `w_courier_tip`. |
| Det. Kim Seokjin | Knows the sibling relationship and transfer history, compiles private materials from March 2025, hides them from colleagues, uses first official reports to steer the case, and already knows Jimin's routine. | The official records show his missing guard encounter and omission of the arms examination, then the private note, log, draft and reconstruction establish the concealed context. He has no obligation to be candid as a suspect. `t_transfer`, `n_sj_s`, `d_summary_sj`, `d_guard1`, `d_guard2`, `d_nj_conf`. |
| Det. Kim Namjoon | Was away during the 2025 inquiry and countersigned afterward. Gives weight to witness facts, requests originals, identifies discrepancies, and wrestles with whether to file the truth. | Leave receipt and closed file settle the first responsibility. Request log and both drafts independently establish the later decision. `ml_nj_leave`, `d_file2025`, `d_access_log`, `n_nj_law`, `dl_final`. |
| Jung Hoseok | Remembers the childhood rescue and argues for Jimin personally. Knows the planned library meeting and that he arrived too late, yet saw neither departure nor roof. | His interview corroborates his own movements. His loyalty does not disprove the later harassment pattern. `a_int_hoseok`, `d_iv_hoseok`, `c_jh:lib`, `c_jh:here`. |
| Kim Taehyung | Former close friend, saw conduct toward Sehyun and remembers the building door on the 2025 night. Hides his contact with Jungkook in 2026 to protect him. Uses imagined roof scenes to process what he failed to stop. | Phone messages corroborate the calculus contact and direct request to remove the image. His own March statement distinguishes what he saw from the imagined scene. `c_tk`, `d_iv_taehyung`, `a_tae_conf`. |
| Jeon Jungkook | Learns of Sehyun from dorm mates and Taehyung, saw the cafeteria incident from the receiving side, and fears that relief makes him a suspect. | His protected interview establishes reported sight and opinions. Group records supply authorship and removal evidence separately. The interview summary currently overattributes two details. `a_int_jk`, `d_stmt_jk`, `c_center`, `c_tk:tookdown`. |
| Min Yoongi | Sold party supplies and knew the sea-house incident. Claims to have been at his father's corporate dinner on Feb 10. His suspicion that Jimin was killed is a personal assessment. | The character's private and public “customer” language fits the relationship. Namjoon gives an independently checked alibi in the live result after the lead. `a_int_yoongi`, `c_yoongi`, `d_iv_yoongi`, `r_yoongi`. |
| Lee Jaehyun / Kim Mingyu | Participate in the social account and know the invented movie story. Jaehyun posted and copied the caption. Mingyu photographed/sent the image. Mingyu eventually admits being at the building, claims he stayed on the stairs. | Group chat and dated footage challenge the old alibi. Identification in entrance footage remains probable at first. The exact position of each pupil on the roof is not established by that camera. `d_iv_jaehyun`, `d_iv_mingyu`, `d_cctv_2025`, `c_center`. |
| Principal Kang / Chief Oh / Detective Park | Know different institutional slices. Kang's formal statements foreground academic pressure and wellbeing, Oh refuses to reopen, and Park signed the original closure. | The conflicting family's letter, help request, report, and archive create discoverable institutional self-protection. They aren't interchangeable narrators. `a_int_kang`, `w_hanseong_stmt25`, `w_hanseong_parents`, `d_file2025`, `n_sj_s`. |
| Kim Mira / Mayor Park / Seoyeon / Jihyun | Mira knows both sons. The mayor and Seoyeon are Jimin's parents, Jihyun is his younger brother. The mayor asks for discretion and later leaves office. | Household and personnel records reveal specific ties at different stages. Kinship is not claimed before the proper certificate or alternate press report. The discreet anniversary calendar is author-approved. `c_sj_mom`, `d_registry`, `a_int_kang`, `ev_sjw_mom`, `w_courier_resign`, `w_courier_trial`. |
| Choi Byungho / Seo Yuri | The guard sees a badge and a student but not the badge-holder's face, passes the encounter to the first interviewer, and later repeats it. The librarian observes an arrival, not a departure. | Both are limited witnesses. Their contrast lets the player recognize the investigator's uncorroborated “alone” statement. `d_guard1`, `d_guard2`, `d_stmt_librarian`, `t_alone`. |
| Moon Iseul / public posters | The reporter learns the repair account from the school and asks whether police can be quoted. She knows the article she is about to publish. Reddit sees public material plus reader interpretation. | A journalist seeing her own tip moments before publication is consistent. Public theories do not identify the culprit until the branch-specific arrest article. `c_x_press:n4–n7`, `w_courier_cams`, `w_courier_tip`, `rp_arrest`. |

### Content read-through and intentional ambiguity

- The revised #51 corpus has 17 threads and 97 replies, across the case timeline. I read the visible English claims and traced quoted reporting to the cited records. The camera theory, the anonymous-board “relief” interpretation, the budget motive, and closed-door inference all overreach in character, and the thread supplies appropriately dated disagreements. Neither a suspect guess nor an anonymous post is authoritative proof. The first independent search for the 2025 articles remains allowed by the author. Full French parity and all restored routes were outside this sub-audit.
- I inspected all 37 day-to-day note and mail bodies. Practice, library, household and workplace records match the cast's routine. Sehyun's last eight Spotify sessions fit his absence from school and do not play during the documented 23:52 call or on the date of death. Jimin and Taehyung's histories end on Feb 9, so they do not supply a Feb 10 alibi. In #50, the locked-note passcode is no longer a playlist title and Namjoon's replacement mail no longer invokes a second emergency-contact review.
- The six recorded interviews comprise the five early recordings and Taehyung's March voluntary statement. The five new playable follow-ups are separate. I compared the six script speakers/subtitles with their named summaries and dates. The approved recordings preserve witness limits, particularly Hoseok’s lack of any seen departure, Jungkook’s hearsay, Yoongi’s distinction between opinion and alibi, and Taehyung's visualized scene. No physical listening/pacing run was made here.
- The ending card's phrasing about who “pushed” Sehyun can be read as systemic and collective causality. The same sentence refers to many hands, and entrance footage places the others outside before the fall. Preserve the difference between physical causation, abusive pressure and institutional responsibility. Source fidelity for the exact metaphor is unresolved, rather than a proven plot hole.
- The mayor's resignation is stated within the alternate trial article even though the stand-alone resignation article is canon-only. That is a cross-ending fact carried by two different public presentations, not evidence that the official closed-case wording leaks into the alternate ending. The two leaked-camera stories refer to different years and views, and Taehyung's imagined roof scene remains speculation by author decision.

### Separate PR #52 verification

Exact proposed head `2906ffa4d9bd39c68a58863ce6758fc0978db874`. The branch adds the four missing post IDs to the Courier's `pressEntries` list, and its own full `scripts/check.sh` run passed. Its chronology suite reported zero warnings. This was a targeted checkpoint audit in the locally built player. Complete playthroughs and live deployment are separate evidence.

At 375 × 667, I rendered the actual work-phone Safari Courier page in Chromium and WebKit, separately in English and French. Each configuration passed all eight cases for a total of 32 cases. The matrix checked the moment before the school-hours embed and its exact publication minute, the moment before the canon resignation reaction and its exact publication minute, both school-assembly publication times, the final alternate state, and a synthetic late clock without any ending selected. The four expected rows agreed with `NS.pressHas` and the rendered page, the early school-hours card rendered in the selected language, and no private profile cards or JavaScript errors appeared. [PR #52 and independent review](https://github.com/artygguks/who-killed-park-jimin/pull/52)

### Lead-by-lead interpretation

| Lead | Discovery and a sufficient route | What it establishes, what follows, and where the claim is weaker |
|---|---|---|
| `r_last` | Unlock Jimin. `m:c_jh:lib` is the documented one-item route. The library post/appointment and the accompanying replies build context. | Library until nine and a direct exchange with Hoseok. Phase 2 makes Hoseok’s backup and recorded interviews available. Incoming texts after the relevant interval and planned calendar events do not prove reciprocal contact (QA-PRF-01). |
| `r_photo` | Open Hoseok backup and review Jungkook’s original recording. In “center table,” save `m:c_center:post`, `:cap`, and `:down` (posting admission, matching caption, takedown pressure). | Clear attribution across three adjacent messages. Opens Jimin’s Hidden album and unlocks Taehyung’s image. `m:c_j_jaehyun_dm:n1` in isolation says “look at the comments” and is a weaker poster attribution. A later `d_iv_jaehyun` legitimately covers poster and caption together. |
| `r_yoongi` | Hoseok backup and reviewed Yoongi recording at phase 2. `audio:a_int_yoongi` or `docs:d_stmt_yoongi` plus `m:c_yoongi:dont` (Feb 7). | The recording supplies drugs/alcohol context and the message establishes the contact. Earlier “party favors,” “you got lucky” or “I handled it” alone are suggestive, but the reviewed recording is already a requirement. The reply independently corroborates the Gangnam dinner. The lead later gates `r_contra` (QA-PRF-02). |
| `r_alibi` | Taehyung unlock, reviewed original Taehyung recording. Building C sign-in `m:c_tk:curfew` and calculus reply `m:c_tk:calc2`, plus context nearby. | Corroborates Jungkook’s location and exchange. Namjoon supplies the independent Hall B keycard check. Unlocks the ability to pursue `r_sehyun`. Curfew is a sole content key. Unrelated accepted replies are QA-PRF-01. |
| `r_sehyun` | Photo and alibi closed, Jungkook recording reviewed, Taehyung unlocked. Public `w_courier_2025` and archived `m:c_jt:saw` plus `:name` context, or Taehyung’s dated letter. | Identifies the earlier death and places Jimin near the older incident, not on the roof or at the fall. Releases Sehyun archive. `w_bamboo` discusses an unnamed student and transfer rumor without an independent death record. “let’s be respectful” and the ambulance question are weaker accepted ties. Keep early independent Safari search, verify ties by corroboration. |
| `r_inst` | Find request evidence on Sehyun, then match `mails:ml_s_transfer` with `mails:ml_s_denial` or `ml_s_counsel1` with `ml_s_counsel_auto`. | Real correspondence demonstrates the obstacles. Phase 5 releases the 2025 file. A draft and the calendar reminder are preparatory evidence. The two groups also accept a transfer request paired with the unrelated counselling autoresponder. That is a lower-priority same-question matching refinement. |
| `r_social` | Open `docs:d_file2025` after the file event. October `photos:p_s_unfilt_shot` proves both the bullying and Jimin’s reaction in the same screenshot. An accepted original post also includes Jimin’s reaction in its comments. | Adds the footage analysis and access log. Anonymized messages support bullying but no perpetrator. Jimin’s unrelated-sounding tray post is a weak standalone tie. The original deleted post gated on `req:r_social` cannot be a first-solve alternative, although the screenshot clearly can. |
| `r_contra` | Close social and Yoongi. Review both archive documents, all five relevant recordings, and all five follow-ups. `t:t_transfer` + `docs:d_access_log` or the displayed Nov 2025 creation date on `notes:n_sjw_roof`. | Establishes suspicious foreknowledge relative to official records. Insufficient by itself to call the historical case solved. Opens personal phone and voluntary statement. See QA-PRF-01 and QA-PRF-02. |
| `r_family` | Open personal phone, fully review `a_tae_conf` and `a_sj_vm_s`, open `d_tae_conf`. Match one of the recorded reciprocal call pairs or both sides of the guardian/emergency-contact record. | Supports identity of the masked contact, then unlocks the archive conversation and registry certificate. The exact family relationship is established by the certificate, beyond what a saved name or call alone can show (QA-PRF-01). |
| `r_night` | After full extraction, read `d_parking`, `d_guard2`, `d_registry`, review the personal recording, and find the unsent draft. Plate log, draft/guard, and detailed routine from `n_sj_s` support the three groups together. | Gains phase 8 and reconstruction. Do not equate the plate log alone with proof of who drove, or the guard’s badge-holder with a positive identification. Narrative triangulation works. Permissive knowledge alternative is QA-PRF-01. |
| `r_photo_date` | Open and save the X correction `ch_carcorr` (witness recognizes mitten from the December fundraiser) and dated Courier `w_auction`. Decoration observation `ch_carsalllook` is context. | Clears misleading photo timing without changing a main-story gate. `w_auction` is the only expected original. |
| `r_duty_copy` | Compare `cal:ev_desk_rota` (amended sheet, Chief has first printout) with `m:c_sjw_chief:extra_rota` (approved day off). | Explains discrepant rota without requiring a second timeline. A blank “Off” calendar row is weak alone but can corroborate the explicit desk exchange. Side lead and no ending dependency. |

### Reconstruction and choices

- `deduction.main` requires the prior proof and hard-open checks, so weak accepted keys do not provide a route from a clean game straight to the ending. Its relationship group nevertheless accepts the one-sided call or “I know, Mom. I’m on my way” in place of `d_registry`. Opportunity accepts the unidentified “some detective” draft. Aftermath accepts “It’s just a case” and the initial vague guard statement. That wording (“shows who they were related,” “puts him at Hanseong,” “what he did”) overstates individual accepted items. Consider contextual supporting evidence versus direct proof, as the classification task itself teaches. These were source-read, not independently submitted.
- The 2025 revised presence conclusion rests on both the enhanced but probable IDs in footage and corroborating witnesses. It does not show what was said on the roof. The 2026 push is correctly asked as an inference. The classification and report layers should keep those confidence thresholds separate.
- `dl_start` (3 options), `dl_leads` (2), `dl_sehyun` (3), and `dl_photos` (3) change replies or flags `nj_doubt1–3`. Those flags only add later dialogue once the two final reports are opened. No prerequisite references their option flags. Both `dl_final` responses schedule exclusive endings. Static dependency inspection does not certify timing/reload for every choice. Run interactive cases separately.

### Puzzle and device notes

| Puzzle or device | Evidence and order | Fairness and caveats |
|---|---|---|
| Work phone | Initial brief → swipe. Evidence role and live channels. | No passcode. Live clock and explicit record gates apply. |
| Jimin passcode | `e_start` provisions phone. Jihyun’s 10 Feb lock notification says birthday Saturday and age 14. 11 Feb 2026 case date plus the mother’s YYMMDD phrase yields the required digits. `h_pass` goes location → inference → answer. | Fair with a legible lock notification and deliberate format. “His last evening” requires `in:jimin`, no bypass inferred. Usually the first time the interface needs actual calendar reasoning. |
| Hoseok backup | `r_last` accepts evidence then live text explains he volunteered. | Swipe, restricted app assortment, and group chat signposting are coherent. |
| Taehyung passcode | `r_photo` adds device, riddle points to the exact dated archived `c_jt:end` message on Jimin, 16 Feb 2025. `h_tae` does location → message → answer with YYMMDD. | Reasonable after Archives are discovered. An isolated “day I stopped being his friend” can naturally suggest the night of the death. The dated message and hint resolve that. |
| Taehyung’s locked letter | `n_tae_letter`, note hint “the night it happened.” Public 2025 articles supply 15 Feb. Second rung specifies date and canonical format, with alternate formats accepted. | Different natural ordering from handset keypad, but note-level guidance disambiguates and accepts multiple variants. It is not the only way to link the earlier case. |
| Jimin’s locked “ecosystem” | `n_j_eco` points to the sea-house Wi‑Fi. In-game photo `p_wifi` and its text alternative. | Optional character evidence and interview alternative. Hint points to the specific photo before giving its content. |
| Sehyun archived phone and locked “list” | `r_sehyun` → archive transfer → swipe. `n_s_quiet` asks “my bus” and potentially ambiguous from unrelated material, resolved by `n_s_seoul` and its two-rung hint. | #50 removes the playlist-title answer. Raw data confirms the intended note reference remains. Message identity and portrait mask defer the family reveal. A static scan found no visible Notes, audio, files, photos, mail or messages dated beyond the recovered snapshot in the devices examined. This does not test all app renderers. |
| Personal phone | `r_contra` triggers Namjoon’s new extraction. Swipe. | Personal records and voicemail are intentional contextual groundwork for `r_family`, with direct conversation withheld until completion. |
| Namjoon’s bonus device | Provisioned by the selected epilogue path. Swipe. | Both paths structurally add it after the story resolves. Targeted ending runs cover this handoff. Full fresh runs remain open. |

Spoiler spot checks read source for current build and author constraints: `w_courier_2025` and `w_hanseong_stmt25` remain searchable from the start by confirmed author decision. `rp_2025_student` is search-gated and Reddit gates every result through the post, parent and public source. The call and contact icon on Sehyun masks real identity before `req:r_family` (`src/os.js:h.av`), and work-phone final report attachments require confrontation and a valid mail route. The full suite protects those contracts, but restored routes, press archive, Writer and live first-time finding exposure are tracked separately.
