# Final editorial, narrative and experience review

**Writer reference. Contains the solution and both endings. Never part of the player build:** `prepare-player.py` ships only `_site/index.html`, `_site/media/` and `_site/player-experience.js`.

Reviewer: Claude (narrative and worldbuilding). Requested by the author in the final comprehensive review brief, together with one explicit ask: *Jaehyun’s and Mingyu’s phones are thin next to the others; make them full and accurate.*

Baseline: released main `a31576c` (Ultimate Edition plus #88–#99). Pending PRs are reviewed where they change the story: #100, #93, #97, #89 and #101–#103.

## Files

| # | Deliverable | File |
|---|---|---|
| 1 | Audit: findings register, severity, status | [01-audit.md](01-audit.md) |
| 2 | Master chronology (deltas to `docs/canon/TIMELINE.md`, the crime night minute by minute) | [02-chronology.md](02-chronology.md) |
| 3 | Knowledge and relationship matrix | [03-knowledge-matrix.md](03-knowledge-matrix.md) |
| 4 | Evidence dependency inventory and proof pairings | [04-evidence-dependencies.md](04-evidence-dependencies.md) |
| 5 | Plot holes | [05-plot-holes.md](05-plot-holes.md) |
| 6 | Intentional contradictions and red herrings | [06-contradictions.md](06-contradictions.md) |
| 7 | Jaehyun and Mingyu review | [07-jaehyun-mingyu.md](07-jaehyun-mingyu.md) |
| 8 | EN/FR report | [08-en-fr.md](08-en-fr.md) |
| 9 | App realism report | [09-app-realism.md](09-app-realism.md) |
| 10 | Implemented corrections, with files | [10-corrections.md](10-corrections.md) |
| 11 | Blockers and author decisions | [11-author-decisions.md](11-author-decisions.md) |
| 12 | Branches, commits, PR status | below |
| 13 | Codex handoff | [13-codex-handoff.md](13-codex-handoff.md) |

## Method and its limits

- **The original fan fiction is not available to me.** I audited against `content/bible.json`, the author’s recorded decisions (#20), `docs/canon/ULTIMATE-EDITION.md` (written from the author’s two-chapter HTML, which I have not seen) and the shipped records. Where this review says “canon” it means those sources, not the fic.
- **Playthrough.** I played as a new reader in two ways:
  - By reading every phone in order.
  - With `test/browser/full-investigation.spec.js`, from empty storage, Chromium only. It ran on each of #101, #102 and #103: English to the canon ending (10 leads, 5 statements) and French to the alternate ending (12 leads, 7 statements). All passed.
  - On **main itself the same spec fails** before the first lead: a notification banner covers the photo viewer’s close button at the moment it is hit-tested. I hid banners at that one check to get these runs; see the handoff.
- **WebKit is not installed in this environment.** Nothing here was checked in Safari or WebKit.
- **What I treated as fixed.** Recordings and the six original interviews are fixed. Their bilingual scripts are hash-locked by `test/interview-scripts.sha256.json`, so every summary was aligned **to** them, never the other way round.
- **Quotes.** All quotations below come from the game’s own content.

## 12. Branches, commits and PRs

| PR | Branch | Head | What | Status (5–6 Dec 2026) |
|---|---|---|---|---|
| #101 | `claude/witness-everyday` | `040a7ee` | Jaehyun and Mingyu: notes, calendar, parent threads, searches, camera roll (my slice of #88) | Open; CI green; both endings pass in Chromium; awaiting review |
| #102 | `claude/testimony-fidelity` | `10059cb` | Summaries and People cards quote only what recordings say; FR fixes (QA-FR-02/03/05); Notes previews translate; roof footage duration | Open; later commits pass `check.sh` locally; both endings pass (Chromium) |
| #103 | `claude/fr-glossary-pass` | `ef4bb3a` | French glossary pass (34 keys): auditions, visitor car park, album de promo, pellicule | Open; both endings pass |
| this PR | `claude/review-docs` | — | These documents | Open |
| #54, #56 | `claude/l10n-*` | — | Old French passes | **Closed as superseded**: 111/112 values and all glossary rows already on main |
| #100 | (ChatGPT) | `a72280e` | Independent motives for four suspects | Reviewed: no hard blockers, five continuity points ([review](https://github.com/artygguks/who-killed-park-jimin/pull/100#pullrequestreview-6206724663)) |

Nothing in this review is published until the PRs are merged and Pages redeploys. A change on a branch is not a change on the live game.
