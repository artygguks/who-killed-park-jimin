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
| Trilingual audit (author's brief, 2 Jan 2027) | Claude, ChatGPT | `claude/trilingual-field-audit` (contains #203) | All 6,159 fields read once. [Report](audit-2027/AUDIT-REPORT.md), [register](audit-2027/FIELD-REGISTER.tsv), [voice bible](audit-2027/VOICE-BIBLE.md), [research](audit-2027/RESEARCH-LOG.md). Waiting for ChatGPT's cross-review before merge. |
| Continuity overhaul (author's brief, 1 Jan 2027) | Claude | `claude/continuity-overhaul` | Fictional case clock (`src/core.js`, `player-experience.js`), second-round dates, joint follow-ups, EN/FR/ES corrections. See [CONTINUITY-2027-01.md](canon/CONTINUITY-2027-01.md). Overlaps #172 in meaning, not in files. |
| Investigation flow overhaul (author's brief, 14 Dec) | Claude | `claude/investigation-flow` | One active lead, one step at a time inside each lead, Seokjin's conclusions, Jaehyun and Mingyu as a second round, sourced Namjoon/Seokjin exchanges, `r_hoseok`, `r_mingyu`, progress, social timestamps, old-save migration. Story tables (`requests`, `events`, `dialogues`, `audio`, `interviews`, `hints`, `poi`, `devices`, `convs`, `cal`, `notes`), `localization/narrative/{talk,clues,iv1}.json`, `src/{core,evidence,interact,apps,os,reader-release,studio}.js`, browser specs. Overlaps #172 in `src/apps.js`/`src/os.js` timestamp labels. See [INVESTIGATION-FLOW.md](canon/INVESTIGATION-FLOW.md). |
| #145 Trilingual Reader and Writer | ChatGPT | `chatgpt/trilingual-localization` | #146 reviewed. [Runtime coverage and verification](../localization/README.md). Follow #145 for both production deployments. |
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

- Trilingual audit, January 2027, #204 (contains #203). [Report](audit-2027/AUDIT-REPORT.md), [second reading](audit-2027/SECOND-READING.md), [register](audit-2027/FIELD-REGISTER.tsv).

- #191 Shared Instagram/X avatars: explicit account pairs, shared Writer editing, and conflict protection. Existing Instagram images are the initial reference; IDs, contact pictures and anonymous profiles stay separate.

- #141 Large views retain the #137 display enhancement after Instagram swipes and Evidence filmstrip selections.

- #137 Photo detail and missing courtyard. The phone viewer enlarges small local images on demand, Writer separates retired slots, and #138 board previews include the image and time. See the [inventory](canon/PHOTO-INVENTORY.md).
- #131 and #133 Phone photographs and native interface shipped in #132 and #135.

- #86 Ultimate Edition in [#87](https://github.com/artygguks/who-killed-park-jimin/pull/87). The [release record](ULTIMATE-RELEASE.md) covers the phone and interview changes, Writer export, both endings and independent browser testing.

- #1 Locked interview summaries and French interface fixes.
- #2 Source of truth in the repo, checked deploys, Writer publishes to GitHub.
- #29 Endgame Mail attachment access, merged in #32.
- #30 Lock and Control Centre gestures, including native notification scrolling, in #36.
- #31 Compact passcode keypad, including wrong-code and unlock coverage, in #34.
