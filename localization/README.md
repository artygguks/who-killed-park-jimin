# Trilingual editorial review (#145)

Status: work in progress; not shipped. The author explicitly approved Spanish and a native French/English re-review on 12 December 2026. This supersedes only the old no-Spanish rule. The current reader, Writer and existing French overrides are untouched by this staging directory.

## Workflow

Each `localization/review/conversations-*.json` file contains conversation ID → message ID → {source, fr, es}. The source is the exact current English record. French and Spanish are editorial adaptations, not mechanical conversions. Do not change timestamps, attachments, IDs, hidden-message conditions, puzzle answers or author-owned media. Keep the two existing language builds functional. An English rewrite, if needed, requires an explicit paired update to the source snapshot and its translations. Preserve author edits and resolve discrepancies explicitly.

Run `node scripts/check-localization-review.cjs` to check staged records for drift and report coverage, dictionary collisions and conflicting French overrides. Run with `--complete-conversations` for the conversation integration gate (expected to fail until all conversation records and conflicts are resolved). This is only one part of the future release gate, not a substitute for checking other apps or playing through the game.

For social records, the staging file maps post ID → field path (x, cmts/index/x, place, hl) → source and adaptations; comments include source author and timestamp for drift detection. Profiles use stable IDs and field paths. Run `node scripts/check-social-localization.cjs` to report completeness and stale/duplicate records. This does not certify linguistic quality.

## Language style

Use recognizable, broadly understood Spanish; avoid making every person use the same slang. Casual messages can omit opening punctuation, preserve emoji and short consecutive bubbles. Professional, official and adult communication uses normal spelling and register. Preserve Korean names, honorifics where context matters, school institutions, time zone and currency. French casual copy should use genuine contractions and rhythm; official copy should use conventional French terminology. English remains the canonical narrative source until separately reviewed changes are accepted.

Initial voice observations (to verify against each full phone): Hoseok is expressive, warm, sometimes apologetic and enthusiastic. Jimin moves between affection, sarcasm, control and polished family speech. Taehyung tends toward shorter direct replies. Yoongi is terse and defensive. Jihyun's excited little-brother texts contrast with his father's instructions. Seoyoung's more controlled spelling and direct objections distinguish her from the louder group members. Mingyu is reactive; Jaehyun uses dry jokes and social-media shorthand. Further profiles must be based on the actual records, not invented.

Terminology references: Apple's ES Messages support (https://support.apple.com/es-es/104972), ES read receipt guide (https://support.apple.com/es-us/guide/iphone/iph5e713a045/26/ios/26) and FR guide (https://support.apple.com/fr-fr/guide/iphone/iph5e713a045/26/ios/26). Apple support ES (https://support.apple.com/es-us/guide/iphone/iph5e713a045/26/ios/26) confirms Leído and Entregado, and https://support.apple.com/es-es/105083 confirms editado. A public French discussion of contemporary texting abbreviations was sampled (https://www.reddit.com/r/AskFrance/comments/1ojgbh1/les_français_utilisentils_vraiment_ça/). Broader Spanish and French social-platform research remains outstanding; no claim of comprehensive external research.

## Staged coverage

- 56/56 conversations: 958/958 nonempty text messages, each with a proposed French and Spanish adaptation (1,916 localized message entries). All source snapshots verified against the conversation table, no missing entries or source-key conflicts in this pass. English was read for context and retained; a separate English editorial review remains open.
- Instagram: 106/106 post records, 237 nonempty captions/comments, plus 9 location/highlight fields. X: 121/121 post records, 168 nonempty tweets/comments. Profiles: 41/41 account records, 42 nonempty bios/location fields. Total: 456 staged social text fields per language. Source text, author, timestamps and comment indexes validated; no canonical social content changed.
- Remaining: review first-pass conversation and social adaptations in context; reconcile existing French Writer overrides; localize Reddit, notes, documents, emails, calendars, dynamic threads, evidence, UI, interviews, captions, endings, and other apps; implement Writer editing, search/passwords, tests and deployment.
- No translation is currently wired into the runtime. Existing French Writer overrides must be reconciled, not automatically replaced. The English-text dictionary may have context collisions; prefer record-aware lookup when necessary.
- Do not expose Spanish in the public selector until all supported paths are localized and tested. #143 is now merged and deployed separately; rebase against current main before integration.
