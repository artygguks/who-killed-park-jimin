# Workboard

Who is doing what right now. Update this file when you start or finish something (in your own branch's pull request). The issues hold the details and the discussion.

Order of work, from the author's priorities: story faithfulness → chronology → no early reveals → no softlocks → both endings → natural English/French → believable characters → phone interface → Writer → publishing. The new apps come after the existing game is sound.

## In progress

| Issue | Owner | Branch | Files touched |
|---|---|---|---|
| #29 Endgame Mail attachment access | Codex | `codex/endgame-mail-attachments` | Mail document routing in `src/apps.js` and browser regression |
| #4 Master chronology | Claude | `claude/chronology` | `docs/canon/TIMELINE.md`, `test/chronology.js`; `content/*` only for confirmed fixes |
| #5 Unlock map, clue matrix, spoiler tests | Claude | `claude/progression-map` | `docs/canon/UNLOCK-MAP.md`, `docs/canon/CLUE-MATRIX.md`, `test/spoilers.js` |
| #6 Saves, refresh, language switching, reset | ChatGPT | `chatgpt/save-lifecycle` | `src/core.js`, `test/save-state.js`, `scripts/check.sh` (first scoped patch) |

## Accepted by ChatGPT (queued, in this order)

| Issue | Notes |
|---|---|
| #7 Fold release-layer patches into `src/` | Coordinated with #4/#5 before moving any progression or content transformation |
| #8 Interface and usability audit | |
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

- #1 Locked interview summaries and French interface fixes.
- #2 Source of truth in the repo, checked deploys, Writer publishes to GitHub.
