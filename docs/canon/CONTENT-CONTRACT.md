# Optional evidence from recovered apps

The Reddit seed follows the contract agreed in [#12](https://github.com/artygguks/who-killed-park-jimin/issues/12). Reddit is installed on Seokjin’s work phone, with one fictional community, `r/WhatHappenedToJimin`.

- `reddit` holds community copy and rules. `rposts` holds posts with stable IDs and `comments` with stable IDs and optional `parent` IDs. The evidence keys are `rposts:<post>` and `rposts:<post>:<comment>`. Preserve them when editing a record.
- `t` uses the case’s Seoul time in `YYYY-MM-DDTHH:MM`. A record and its ancestors must pass `req` and publication time. Each `cites` key refers to an approved public article on the in-game web. The source must already exist and be public in the current branch. Adding a source requires reviewing its public access and adding it to the app’s allowlist. The 2025 articles retain their independent Safari search behavior: a `hidden` page can be cited only by a row gated behind the same search flags, so a Reddit thread about it appears only after the player has found it themselves.
- `fr` holds the French title, body, description or rules alongside the English fields. Dates, user handles and IDs are shared across languages.
- Writer-only `rel`, `verifiedBy`, `disprovedBy`, and `authorNote` stay in Studio. The build strips those fields from public Reddit rows, including nested replies.
- Saving uses the common Evidence list, with no discovery flags. No lead, interview, deduction, or ending depends on Reddit. An attempt to submit a Reddit item alone gets a source-aware response without counting as an incorrect attempt.
- `redditNotice` records acknowledgment of the first-open warning in the reader save. Language switching and reload preserve it. Reset clears it.

The draft contains fourteen threads and thirty-six nested replies. The opening report and the principal’s statement are visible at the start. Later discussions track the afternoon news update, the letter to families, the camera report, and the paper’s correction. The footage and school review threads appear after their public sources. The resignation and plaque updates are gated to the canonical ending, and the arrest and trial updates to the alternate ending. The wider public epilogue and its original social embeds remain tracked in [#12](https://github.com/artygguks/who-killed-park-jimin/issues/12).
