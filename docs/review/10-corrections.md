# 10. Implemented corrections

Everything below is on a branch, **not live**. It goes live only after review, merge and a Pages deploy.

## #101: Jaehyun and Mingyu, everyday life (`claude/witness-everyday`, `040a7ee`)

| File | Change |
|---|---|
| `content/characters.json` | `jh_dad`, `jh_mom`, `mg_mom`, `mg_dad`, `coach_yoon` |
| `content/notes.json` | 9 notes (5 Jaehyun, 4 Mingyu) |
| `content/cal.json` | 14 events (6 Jaehyun, 8 Mingyu) |
| `content/photos.json` | 11 camera-roll items: 5 pending photographs, 6 generated document cards |
| `content/convs.json` | `c_w_jh_dad` (13 messages), `c_w_mg_mom` (16 messages) |
| `content/devices.json` | 4 more Safari searches on each phone |
| `src/apps.js` | Messages list: the owner’s own last message in a group now previews as “You:” (it showed his surname) |
| `src/locale-data.js` | A separate French block for all of the above |
| `author/UNRESOLVED-ASSETS.md`, `.csv` | 5 photo entries (95 total); CRLF kept in the CSV |

## #102: testimony and evidence fidelity (`claude/testimony-fidelity`)

| Commit | Files | Change |
|---|---|---|
| `1ce5963` | `content/docs.json`, `content/poi.json`, `content/rposts.json`, `src/apps.js`, `src/edition-fr.js`, `src/reader.js` | Summaries and cards quote only the recordings. Yoongi summary no longer gives away `r_yoongi`. Yoongi’s “someone killed him” is gated on its message. French: card labels, Hoseok’s 13 Feb title, the #1184 quote, content warning, guide naming, pinned title. |
| `945735e` | `src/edition-fr.js` | Glossary terms in the new French summaries |
| `bcab26c` | `content/requests.json`, `src/edition-fr.js` | “Jung Hoseok” in Korean order |
| `1c195fe` | `src/apps.js`, `src/edition-fr.js` | Notes list date and preview translate; Folders/Edit/No additional text |
| `10059cb` | `content/web.json`, `content/rposts.json`, `src/edition-fr.js` | Roof footage: “most of a quarter of an hour”, not eighteen minutes (PH-02) |

## #103: French glossary pass (`claude/fr-glossary-pass`, `ef4bb3a`)

| File | Change |
|---|---|
| `src/edition-fr.js` | 34 overrides in a new first block: police “audition”, east visitor car park and plate log, album de promo, pellicule, maison de la mer, escalier de service, guard Q/R |

## Housekeeping

- #54 and #56 closed as superseded, after verifying that 111/112 values and every glossary row are on main.
- PR #100 reviewed (comment review, five points).

## Verification run on each branch

- `bash scripts/check.sh`: all checks pass.
- `test/browser/full-investigation.spec.js`, Chromium, from empty storage, with banners hidden at the gallery hit-test (CR-05): **EN canon and FR alternate pass on #101, #102 and #103.**
- Script check: every quotation in the changed summaries and cards occurs verbatim in its recording, or in the message it is gated on.
- Effective French dictionary dumped from each built player: every changed key resolves.
- **Not done:** WebKit/Safari (not installed here), real devices, and a human French proofread of the new summaries.
