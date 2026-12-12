# Trilingual editorial review (#145)

Status: work in progress; not shipped. The author explicitly approved Spanish and a native French/English re-review on 12 December 2026. This supersedes only the old no-Spanish rule. The current reader, Writer and existing French overrides are untouched by this staging directory.

## Workflow

Each `localization/review/conversations-*.json` file contains conversation ID → message ID → {source, fr, es}. The source is the exact current English record. French and Spanish are editorial adaptations, not mechanical conversions. Do not change timestamps, attachments, IDs, hidden-message conditions, puzzle answers or author-owned media. Keep the two existing language builds functional. An English rewrite, if needed, requires an explicit paired update to the source snapshot and its translations. Preserve author edits and resolve discrepancies explicitly.

Run `node scripts/check-localization-review.cjs` to check staged records for drift and report coverage, dictionary collisions and conflicting French overrides. Run with `--complete-conversations` for the conversation integration gate (expected to fail until all conversation records and conflicts are resolved). This is only one part of the future release gate, not a substitute for checking other apps or playing through the game.

## Language style

Use recognizable, broadly understood Spanish; avoid making every person use the same slang. Casual messages can omit opening punctuation, preserve emoji and short consecutive bubbles. Professional, official and adult communication uses normal spelling and register. Preserve Korean names, honorifics where context matters, school institutions, time zone and currency. French casual copy should use genuine contractions and rhythm; official copy should use conventional French terminology. English remains the canonical narrative source until separately reviewed changes are accepted.

Initial voice observations (to verify against each full phone): Hoseok is expressive, warm, sometimes apologetic and enthusiastic. Jimin moves between affection, sarcasm, control and polished family speech. Taehyung tends toward shorter direct replies. Yoongi is terse and defensive. Jihyun's excited little-brother texts contrast with his father's instructions. Seoyoung's more controlled spelling and direct objections distinguish her from the louder group members. Mingyu is reactive; Jaehyun uses dry jokes and social-media shorthand. Further profiles must be based on the actual records, not invented.

Terminology references: Apple's ES Messages support (https://support.apple.com/es-es/104972), ES read receipt guide (https://support.apple.com/es-us/guide/iphone/iph5e713a045/26/ios/26) and FR guide (https://support.apple.com/fr-fr/guide/iphone/iph5e713a045/26/ios/26). Public Spanish Reddit threads were sampled for informal rhythms (not copied); broader X/Instagram/TikTok and French online research remains outstanding.

## Staged coverage

- 14 conversations: 292 text messages, each with a proposed French and Spanish adaptation. English source was read for context and retained; a separate English editorial review remains open.
- Remaining: 42 conversations (666 text messages), all other applications, interface, dynamic strings, interviews, captions, writer editing, search/passwords, tests and deployment.
- No translation is currently wired into the runtime. Existing French Writer overrides must be reconciled, not automatically replaced. The English-text dictionary may have context collisions; prefer record-aware lookup when necessary.
- Do not expose Spanish in the public selector until all supported paths are localized and tested. Keep #143 startup-language fix independent; rebase against current main before integration.
