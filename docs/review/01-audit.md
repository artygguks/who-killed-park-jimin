# 1. Audit: findings register

Severity:
- **P0** breaks the solution, the canon, an ending or a save.
- **P1** misleads a fair-playing reader, or is clearly wrong on screen.
- **P2** visible quality or continuity defect.
- **P3** polish.

Status values: *fixed in #N* (on a branch, **not live** until merged and deployed), *open*, *author*, *Codex*, *ChatGPT*.

**Bottom line:**
- **No P0 found.** The culprit, the motive, the relationships, both endings, the six original recordings and save compatibility are intact on main and on all three of my branches. EN canon and FR alternate endings play through from empty storage.
- **The biggest real problem was testimony fidelity.** After the interview rewrite (#85), the police paperwork kept quoting the *old* recordings. A careful reader who listens and then reads the file finds the police “quoting” words nobody says. That undermines the one thing a detective game must get right.
- **The second was French police and exhibit vocabulary** left from machine translation, including the title of a key exhibit.

## Register

| ID | Sev | Area | Finding | Evidence | Status |
|---|---|---|---|---|---|
| CR-01 | P1 | Testimony | Interview summaries and People cards quote lines that are not in the current recordings: “Jimin was perfect”, “He loved himself too much”, “Jimin drew the line”, “knew exactly where to press on people until they broke”, “party favours”, Jimin “chose” him, “thought about wanting Jimin gone”. | `docs:d_stmt_hoseok`, `d_stmt_tae`, `d_stmt_yoongi`; `poi_hoseok`, `poi_jungkook`, `poi_yoongi` against `audio:a_int_*`. A script now confirms every remaining quote occurs verbatim in its recording or in the message it is gated on. | fixed in #102 |
| CR-02 | P1 | Fair play | Yoongi’s summary said he “supplied drugs and alcohol”, which is the answer lead `r_yoongi` asks the player to find. | `requests:r_yoongi` brief vs `d_stmt_yoongi` | fixed in #102 |
| CR-03 | P1 | French | Key exhibit titled « Terrain de visite de l’Est — rondins » (*rondins* = logs of wood). Police interviews rendered « entretien / entrevue / réentrevue »; yearbook « annuaire »; film roll « rouleau ». All contradict the approved glossary. | `docs:d_parking` title; 34 strings, listed in 08 | fixed in #103 |
| CR-04 | P1 | French UI | In French every Notes row on every phone shows its date and first line in English (“Wednesday  coach let me run warm-ups”). | `src/apps.js` notes row | fixed in #102 |
| CR-05 | P1 | QA harness | `test/browser/full-investigation.spec.js` **fails on main `a31576c`**: a notification banner (`notifGo`) covers the viewer’s close button when the spec hit-tests it. CI doesn’t run browser specs, so it went unnoticed. A banner over the top of an app is normal iOS behaviour; the assertion is what needs changing. | Debug run, 375×667 | Codex |
| CR-06 | P1 | Continuity (#100) | On 7 Feb #100 places Jimin’s July blackmail of Yoongi (17:03–17:09) *before* the existing “ok. i’ll wait till you restock then” (17:10) and “don’t wait jimin” (17:12). Read in order, Jimin threatens and then backs down. | `c_yoongi` | open in #100 (ChatGPT) |
| CR-07 | P2 | French | People card labels were machine-literal: « D’où vient » (Whereabouts), « Retenu », « Motifs », « Historique », « Attribution », « Ce qu’il a oublié ». | `poi.json` labels | fixed in #102 |
| CR-08 | P2 | French chronology | Hoseok’s note titled “feb 13” displays « 12 février ». | `notes:n_h_night` (QA-FR-02) | fixed in #102 |
| CR-09 | P2 | Source parity | Reddit quotes post #1184 in a gendered wording that differs from the French board itself. | `rposts:rp_bamboo_board` vs `web:w_bamboo` (QA-FR-02) | fixed in #102 |
| CR-10 | P2 | French | Content warning: « quelqu’un que vous avez confiance », « Votre progression enregistre », « Si vous luttez ». | QA-FR-05 | fixed in #102 |
| CR-11 | P2 | Guidance | French guide sends players to « Images forensiques »; the control is « Copies des téléphones ». | `src/reader.js` (QA-FR-03) | fixed in #102 |
| CR-12 | P2 | French UI | Pinned note titles never translate (the 📌 was part of the text). | `notes:n_tae_letter` (QA-FR-05) | fixed in #102 |
| CR-13 | P2 | Calendar realism | Multi-day events show “19:00 – 11:00” on their first day, as if they ended before they began (Jimin’s “🌊 the 20th”, the witnesses’ sea house). iOS shows “from 19:00” and “until 11:00”. | `src/apps.js` day list | Codex |
| CR-14 | P2 | Realism | Mingyu’s follow-up, a 17-year-old with no parent present until the end, is filed at **02:55** on 21 Feb. The timestamp follows the `r_social` case clock (02:58). | `docs:d_iv_mingyu` | author/Codex |
| CR-15 | P2 | Plot (#100) | “some kid asked me about last february today” (Mingyu, 10 Feb): nobody in canon is that kid. | #100 `mot_m1` | author |
| CR-16 | P2 | Character (#100) | Mingyu’s 10 Feb note promises to tell the truth if asked; on 21 Feb he opens with a film alibi. It can be justified, but nothing on screen does. | #100 `n_mg_motive` vs `iv_mingyu` | open in #100 |
| CR-17 | P2 | Proof | `r_family` accepts a call on one date paired with the other phone’s call on another date. | QA-PRF-01 | Codex (pairs proposed in 04) |
| CR-18 | P2 | Proof | `r_last` “last person in contact” accepts Hoseok’s next-morning hearsay and an unrelated dance rehearsal entry. | `m:c_jh:sayingyou`, `cal:ev_speaker` | Codex (proposal in 04) |
| CR-19 | P2 | Docs | `docs/canon/UNLOCK-MAP.md` calls `r_yoongi` and `r_alibi` “side lead, nothing downstream”. In fact `r_contra` requires `req:r_yoongi` and `r_sehyun` requires `req:r_alibi`. | `requests.json` gates | Codex (doc fix) |
| CR-20 | P3 | Names | Namjoon writes “Hoseok Jung” (Western order) once; everywhere else it’s Jung Hoseok. | `requests:r_last` | fixed in #102 |
| CR-21 | P3 | French UI | “Folders”, “Edit”, “No additional text” had no French. | UI | fixed in #102 |
| CR-22 | P3 | French | Jungkook’s subtitle « J’ai vu un tel se lever » is awkward (*tel* = phone in slang, but it reads as “such a one stood up”). The bilingual script is hash-locked. | `a_int_jk` line 10 | author |
| CR-23 | P3 | Rights | Real brand icons (Instagram, X, Spotify, Reddit) and Apple-style system icons ship in `media/`. The author approved them (#64), so I’m flagging risk only. | `content/meta.json` app icons | author |
| CR-24 | P3 | Endings | English canon ending: “You know who pushed Kim Sehyun, and how many hands it took.” The evidence deliberately never shows anyone pushing Sehyun. The French resolves it as « ce qui a poussé Kim Sehyun à bout ». | `endings:canon` | author |
| CR-25 | — | UI | The suspected photo-viewer overlap on “Save to Evidence” **does not reproduce** on `a31576c` (Chromium, 320/375/390 px): the button is hit-testable. | probe | closed |
| CR-26 | P3 | Assets | Camera rolls rely on “Image not recovered” cards with an examiner’s description. It works as a forensic conceit, but unresolved photos are now 95. | `author/UNRESOLVED-ASSETS.md` | author |
| CR-27 | P3 | Thin phones | Jaehyun’s and Mingyu’s phones were mostly the case threads, so they had no ordinary life on them. | author’s explicit ask | fixed in #101 (see 07) |
| CR-28 | — | Testimony | `d_tae_conf` quotes the 2025 library line as “someone should teach him his place”; the recording says “ought to … Sehyun”. The quoted form is how the 2025 messages carry it, so I kept it. | `c_center`, 2025 | accepted |

Items fixed before this pass (in the release candidate, from Codex’s `docs/QA-AUDIT.md`): QA-NAR-01 to 04, WIT-01, QA-NAR-05 (Jungkook summary), QA-NAR-06 (forum title date), and `r_contra` proof pairs (now three matched comparisons).

## What a new reader experiences (narrative read-through)

- **Opening, Jimin’s phone.**
  - The lock screen plus Namjoon’s two texts set the question cleanly.
  - The passcode riddle (Jihyun’s birthday) is fair and points the reader at the family thread before the case threads. That is good characterisation.
- **First interviews.**
  - After #102, each summary is now a faithful, terse police précis, and the voices differ.
  - Hoseok deflects (“He was always good to me.”).
  - Taehyung is hostile but owns his part (“I’m not giving you some heroic version of myself here.”).
  - Yoongi is transactional (“He was a customer.”).
  - Jungkook is precise about what he saw versus what reached his screen.
- **Middle game.**
  - Hoseok, then Taehyung, then the Sehyun archive, then the 2025 file and the footage is the strongest stretch.
  - Each phone re-reads the one before it.
  - The witness phones (#101) now give Jaehyun and Mingyu lives outside the case, so their silence about 2025 reads as a choice rather than an absence.
- **Turn.**
  - `r_contra`’s three matched comparisons are well designed.
  - The weakness is load: `r_contra` requires **all five follow-ups and five initial recordings**.
  - A reader who skipped Yoongi will find the game stalls with little explanation. QA-PRF-02 asked for an accessible nudge; I’d still add one.
- **Endgame.**
  - The two reports, the final question and the epilogue land.
  - The canon ending’s “Knowing the truth was the objective. Deciding what to do with it was the last mystery.” is the thesis of the piece and earns its place.
  - The one false note is CR-24: it overclaims, in a story that has spent ten hours teaching the reader not to.
