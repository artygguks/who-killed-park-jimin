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
| #8 iPhone interface and usability | Codex | `codex/…` | Phone shell and browser QA. Coordinate shared app changes with ChatGPT |
| #44 Cancel keypad validation on phone switch | Codex | `codex/cancel-passcode-on-switch` | Switch transition in `src/os.js` and focused browser regression |
| #4 Master chronology | Claude | `claude/chronology` | `docs/canon/TIMELINE.md`, `test/chronology.js`; `content/*` only for confirmed fixes |
| #5 Unlock map, clue matrix, spoiler tests | Claude | `claude/progression-map` | `docs/canon/UNLOCK-MAP.md`, `docs/canon/CLUE-MATRIX.md`, `test/spoilers.js` |
| #6 Saves, refresh, language switching, reset | ChatGPT | `chatgpt/save-lifecycle` | Save recovery and restored-route guards in #26 |
| #7 Fold release-layer patches into `src/` | ChatGPT | `chatgpt/source-localization` | First French and Mail source migration in #35 |

## Accepted by ChatGPT (queued, in this order)

| Issue | Notes |
|---|---|
| #10 Localization: interface, tutorial, system text | |
| #11 Tutorial and stuck-player guidance | |
| #13 Spotify | After the base game is stable; own file `src/app-spotify.js` |

## Later (Claude)

| Issue | Notes |
|---|---|
| #9 Localization: story content | After #4, so fixes don't fight over the same lines |
| #12 Reddit | Own file `src/app-reddit.js` |
| #14 Writer: real publish, new apps in the Writer | Needs the author's token for the real publish |

## Shared, at the end

- #15 Final playthroughs, both endings in English and French, on phone and desktop.

## Done

- #38 One validation per passcode entry and Cancel during a pending check, in #40.
- #41 Keep delayed Pages runs from publishing older builds, in #42.
- #1 Locked interview summaries and French interface fixes.
- #2 Source of truth in the repo, checked deploys, Writer publishes to GitHub.
- #29 Endgame Mail attachment access, merged in #32.
- #30 Lock and Control Centre gestures, including native notification scrolling, in #36.
- #31 Compact passcode keypad, including wrong-code and unlock coverage, in #34.
