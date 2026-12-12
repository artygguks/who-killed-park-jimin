# Native Spanish and French localization — #144

Status: **draft, not integrated or deployed**. The author requested Spanish and a fresh French native-language review. Source snapshot: `baed21fde24afa0de3a866e234a14460b88cbd46`. Coordinate the startup language-picker change in #143 before integrating.

## Inventory and technical constraints

- Canonical records are in `content/*.json`. Keep all IDs, timestamps, access requirements, evidence references, attachments, assets and branches unchanged.
- `src/locale-data.js` and `src/edition-fr.js` contain English-keyed French translations; `content/meta.json` contains Writer French overrides. Never replace an override silently. The audit found 917 override keys and approximately 8,086 distinct entries in the bundled translation files (line-based extraction; not a full JavaScript evaluation).
- `src/reader.js` controls dictionary, language, startup, dates, search and DOM rendering. `src/os.js`, `src/core.js`, `player-experience.js`, `prepare-player.py`, and `writer-inline.js` contain bilingual assumptions. Inventory all other source files and dynamic UI.
- `build.js` renders the common template; `prepare-player.py` adds release-specific behavior; `prepare-writer.py` builds the Writer. Check all three outputs and the private hosting sync. Do not edit generated HTML or restore removed audio.
- Read `docs/COLLABORATION.md` and issue #18. The historical "No Spanish" constraint has been superseded by explicit author authorization for #144; update policy in the integration PR.

## Draft format and coverage

`es/conversations.json` stores conversation ID → message ID → exact English source and adapted Spanish copy. IDs and source snapshots are deliberate: repeated English phrases can have different speakers, and a later source rewrite must invalidate affected drafts rather than quietly reuse them. This file is not yet a runtime dictionary. Five complete conversations have been adapted; 134 of 958 nonempty message text entries covered, 824 missing. An attachment-only message does not require text. The French review file has eight proposals for the same five conversations, including an unresolved time discrepancy; none are applied. Review other message fields (edited text, drafts, reactions, titles, receipts) separately.

Run `node scripts/audit-localization-draft.cjs --list` to enumerate remaining messages, or `--complete` to fail on missing copy. The source-drift and orphan checks run in either mode. This is a draft audit, not a full release validator; it does not certify translation quality or coverage beyond message text. Equivalent checks of records were run through the GitHub connector, yielding zero stale or orphaned entries. The committed script itself has not yet been executed in a checkout.

## Editorial approach

Spanish: broadly comprehensible conversational Spanish; keep register coherent and avoid regional caricatures. Natural lower-case messages, short reactions, omissions, restrained abbreviations and laughter where warranted. French: contemporary informal French where appropriate, not mechanically correct literary prose; preserve nuance, awkwardness and intentional errors. Use a distinct register for officials and family elders. Do not add information to clarify an intentionally vague clue. Retain Korean names, locations, honorifics where context warrants, won, and fictional institutions. No source posts copied.

Initial voice hypotheses for the reviewed threads: Hoseok is expressive, sends follow-ups, uses warmth and emojis, sometimes apologizes quickly; Jimin adjusts his wording by relationship (casual teasing, polished parental register, clipped pressure); Jihyun's messages are impulsive and childlike; his mother uses warmer complete sentences; his father uses short, controlling formal instructions. Confirm these profiles against the remaining texts, and establish separate profiles for all other characters before adapting them. No new canon inferred.

Initial UI glossary: Messages = Mensajes / Messages; Delivered = Entregado / Distribué; Read = Leído / Lu; Edited = Editado / Modifié; Evidence = Pruebas / Preuves; Evidence Board = Tablero de investigación / Tableau d’enquête (check current app labels); Interview Room = Sala de interrogatorios / Salle d’interrogatoire (check actual role and existing labels); Timeline = Cronología / Chronologie; Settings = Ajustes / Réglages. Consult official localized app terminology. Initial Apple references: https://support.apple.com/es-es/105083 and https://support.apple.com/es-es/guide/personal-safety/ipsdccb7919d/web ; compare Spain and Latin America conventions. Initial public Reddit samples are insufficient for a full cross-platform language study; Twitter/X, Instagram, TikTok and further French/Spanish community research remain open.

## Release checklist

- [x] Initial repository and dev chat audit; branch and issue created.
- [x] First five message threads drafted and corresponding French reviewed.
- [ ] Latest editorial integration and complete inventory, including secondary and dynamic text.
- [ ] All remaining phones, apps, platforms, narrative, UI and metadata adapted/reviewed.
- [ ] Resolve flagged French factual discrepancies with canon, reconcile and protect Writer overrides.
- [ ] Runtime dictionary/record resolution, language selection, persistence, search/password equivalence, writer edits/export and release layer.
- [ ] Complete coverage and drift validation across records and UI; no silent fallback.
- [ ] Independent whole-conversation/character linguistic pass in ES and FR.
- [ ] All three languages: both endings, saves, fresh/restart, language switching, gates, browser/mobile regression and offline/Writer export.
- [ ] Review, CI, merge, actual public reader and private Writer deployment verification.

Resume by adapting remaining conversation IDs from the validator, then inventory each other content table and source application. Do not advertise Spanish as available until the entire release checklist passes.
