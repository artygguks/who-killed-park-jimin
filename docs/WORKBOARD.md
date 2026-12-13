# Workboard

Who is doing what right now. Update this file when you start or finish something (in your own branch's pull request). The issues hold the details and the discussion.

Order of work, from the author's priorities: story faithfulness → chronology → no early reveals → no softlocks → both endings → natural English/French → believable characters → phone interface → Writer → publishing. The new apps come after the existing game is sound.

## Responsibilities

- **Claude** handles chronology, dialogue, story localization, character consistency, fictional websites, Reddit and the public epilogue.
- **ChatGPT** handles save reliability, progression safeguards, source architecture, interface localization, Spotify, the tutorial and cross-app integration.
- **Codex** handles the iPhone interface, navigation, gestures, visual regressions, gameplay blockers and browser playthroughs.
- **@artygguks** directs the story and aesthetic, edits in the Writer and gives final approval.

## In progress

| Issue | Owner | Branch | Files touched |
|---|---|---|---|
| #145 follow-ups | Claude | — | Four browser specs still expect pre-#146 behaviour. Remaining Spanish interface strings and long-form French (Safari articles, police documents) need a native read. No physical iPhone test yet. Details in #145. |
| #111 Final bilingual story and social review | ChatGPT | `chatgpt/astra-editorial-final-111` | [Record checklist](canon/EDITORIAL-111.md), content, French, Bamboo regression. Based on #127. Claude review requested. |
| #57 Witness phones and recordings | ChatGPT | `chatgpt/witness-phones` | Optional records and new recordings; Claude/Codex review |
| #15 Independent whole-game audit | Codex | `codex/qa-audit` | `docs/QA-AUDIT.md`, `docs/QA-COMPREHENSION.md`, independent browser and Writer regressions |
| #8 iPhone interface and usability | Codex | `codex/…` | Phone shell and browser QA. Coordinate shared app changes with ChatGPT |
| #71 Story progress and optional theories in Evidence | Codex | `codex/evidence-progress` | Evidence notebook, player save, French interface and browser checks |
| #12 / #13 Mobile app presentation | Codex | `codex/mobile-apps` | Original mobile layouts, private inline editing, visual and save regressions. Coordinate #50/#51 source changes with Claude |
| #38 Passcode attempt confirmation | Codex | `codex/passcode-attempts` | Passcode input in `src/os.js` and browser regression |
| #41 Keep Pages on the current release | Codex | `codex/pages-current-main` | Public deploy eligibility in `.github/workflows/pages.yml` |
| #47 Everyday notes and Mail | ChatGPT | `chatgpt/everyday-content` | New content only, bilingual; preserve original records |
| #12 Reddit first playable slice | Codex | `codex/reddit` | `r/WhatHappenedToJimin` app, seed data, Writer setup and public-source tests |
| #11 Tutorial | ChatGPT | `chatgpt/tutorial-navigation` | #39 browser-reviewed; synchronized for release |
| #13 Spotify | ChatGPT | `chatgpt/spotify` | Modular app and Writer, #43; coordinate Reddit shared tables with Codex |
| #4 Master chronology | Claude | `claude/chronology` | `docs/canon/TIMELINE.md`, `test/chronology.js`; `content/*` only for confirmed fixes |
| #5 Unlock map, clue matrix, spoiler tests | Claude | `claude/progression-map` | `docs/canon/UNLOCK-MAP.md`, `docs/canon/CLUE-MATRIX.md`, `test/spoilers.js` |
| #6 Saves, refresh, language switching, reset | ChatGPT | `chatgpt/save-lifecycle` | #26, browser-reviewed; synchronized for release |
| #7 Fold release-layer patches into `src/` | ChatGPT | `chatgpt/source-localization` | #35 synchronized, including #26 restore guards |

## Accepted by ChatGPT (queued, in this order)

| Issue | Notes |
|---|---|
| #10 Localization: interface, tutorial, system text | |

## Later (Claude)

| Issue | Notes |
|---|---|
| #9 Localization: story content | After #4, so fixes don't fight over the same lines |
| #12 Reddit | Own file `src/app-reddit.js` |
| #14 Writer: real publish, new apps in the Writer | Needs the author's token for the real publish |

## Shared, at the end

- #15 Final playthroughs, both endings in English and French, on phone and desktop.

## Done

- #145 English, French and Spanish release, merged in #146 as `04499df`. Claude verified the deployment on 13 Dec:
  - **Public Reader (Pages):** run 49037811212. The live `index.html`, `player-experience.js` and all 309 media files are byte-identical to a local build. There is no service worker or cache.
  - **Private Writer (Render):** `chatgpt/private-writer-hosting` at `06e5fcb` (#154), live as `dep-dcet5lh42hec73fmsi9g`. The authenticated page is byte-identical to the local Writer build. `/health` returns 200 and anonymous requests get 401.
  - **Portable builds:** the Writer ZIP and an exported Reader ZIP pass archive checks, work offline and complete all six routes.
- Native French and Spain Spanish pass, at the author's request on 13 Dec: #155, #157 and #159. Main is `d043fcc`.
  - **Content:** all 958 messages are reviewed, with 331 French and 231 Spanish lines rewritten. Spain usage applies in every other table, and French calques are removed.
  - **Mechanism:** French corrections are tied to the exact old legacy value (`french-review.json`, `native-review.json`), so the author's Writer edits still win.
  - **Writer syncs:** #156, #158 and #160. The hosting branch is at `5611bc7` and Render deploy `dep-dceufa942hec73fo8jgg` is live.
  - **Tests:** strict `check.sh`, plus six routes per batch in Chromium. WebKit (GitHub runner, mobile) is on #145.

- #141 Large views retain the #137 display enhancement after Instagram swipes and Evidence filmstrip selections.

- #137 Photo detail and missing courtyard. The phone viewer enlarges small local images on demand, Writer separates retired slots, and #138 board previews include the image and time. See the [inventory](canon/PHOTO-INVENTORY.md).
- #131 and #133 Phone photographs and native interface shipped in #132 and #135.

- #86 Ultimate Edition in [#87](https://github.com/artygguks/who-killed-park-jimin/pull/87). The [release record](ULTIMATE-RELEASE.md) covers the phone and interview changes, Writer export, both endings and independent browser testing.

- #1 Locked interview summaries and French interface fixes.
- #2 Source of truth in the repo, checked deploys, Writer publishes to GitHub.
- #29 Endgame Mail attachment access, merged in #32.
- #30 Lock and Control Centre gestures, including native notification scrolling, in #36.
- #31 Compact passcode keypad, including wrong-code and unlock coverage, in #34.
