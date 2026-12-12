# WKPJ localization · #145

The author approved Spanish on 12 December 2026, superseding the earlier two-language constraint. The default build includes English, French and Spanish. The public Reader, private Writer and offline export use the same catalog. For deployment status, see [the release thread](https://github.com/artygguks/who-killed-park-jimin/issues/145).

## Editing the case

In the private Writer, open **Translations**. Search by text or ID, then select a field. Each language has its own text box. A change to English keeps the previous wording in the other two boxes. Choose **Needs review** to find fields that are new or whose source changed. Save the updated translation against the current English. A stale translation stays available in the editor while the Reader displays the current source for that field.

Draft, publish, conflict handling and offline export use the existing Writer paths. The translation map lives in `meta/main.localizedEdits`. Never publish the Writer HTML as a Reader. Never add a token to the case data. Signed-in production editing is separate from local tests.

## How a field resolves

`localization/catalog.cjs` compiles both `review/` and `narrative/` into the distribution. A reviewed row has the exact English snapshot and two adaptations. Message and Reddit child IDs use an @ prefix. Social comments with no stable ID use a position plus author and timestamp checks. Keep IDs, field paths and time values unchanged.

1. English comes from the current story. A current, field-specific Writer edit has first priority for French or Spanish.
2. French also respects per-record French wording and legacy `frenchEdits`. The 202 conflicting conversation entries have individual decisions in `french-review.json`. The game keeps 198 and uses four display corrections tied to both the old value and the proposal. Changing that old value cancels the correction. The original edits stay intact.
3. Otherwise use the bundled field for that language. A stale or missing value returns the current English text. Always translate a full field before shortening it for a preview. Use `NS.field(row, key)` for contextual story text and `NS.copy` for controls and formatted text. Identical English phrases with competing translations are excluded from the shared story dictionary.
4. The Writer derives editable paths for new records from the existing text fields. Add a catalog example for each new type of field. Keep media, passwords, codes, flags, hidden conditions and timestamps out of that schema.

## Release inventory

The reviewed snapshot contains 4,621 source fields, or 9,242 French and Spanish values, across 28 tables. All are compiled and tested with the runtime field resolver. The counts measure individual fields. They do not measure screen visits or linguistic quality.

| Area | Source fields by table |
|---|---|
| Conversations and social | convs 972, posts 414, profiles 42, rposts 182, reddit 4 |
| Personal apps | cal 104, mails 180, notes 169, photos 573, playlists 17, calls 7, contacts 49 |
| Case materials | docs 162, audio 293, web 234, devices 154 |
| Investigation | interviews 400, requests 143, hints 53, board 24, timeline 33, deduction 70, poi 77 |
| Narrative | characters 109, meta 37, dialogues 45, events 68, endings 6 |

The conversation total includes 958 text messages in 56 conversations. The audio table includes 244 subtitle lines. Recordings remain silent. UI strings and aliases are counted separately. The snapshot contains 1,129 Spanish interface entries, 428 additional French interface entries alongside the existing French overlays and 292 Spanish search aliases. Search uses the original eligibility checks. A partial match in Spotlight cannot expose a locked note or unheard transcript. A broad search like “becas” does not qualify as a search for a particular incident.

## Editorial approach

The original English story and author-owned records remain the source. Keep private exchanges short when the speakers are familiar. Leave everyday chatter and silences in place. Maintain the difference between polished public posts, arguments in a group chat, formal statements and uncertain allegations. Preserve Korean names, relationships, school context, currency and dates. Use broadly accessible contemporary Spanish. A register change should follow a speaker or a situation. Use Choi Sehyun consistently.

Public examples consulted for register included [French texting](https://www.reddit.com/r/AskFrance/comments/1ojgbh1/les_français_utilisentils_vraiment_ça/), [Spanish family messages](https://www.reddit.com/r/Spanish/comments/1xfwn9l/my_mum_texts_me_xq_and_tqm_and_my_a1_brain_needs/), [an English group-chat dispute](https://www.reddit.com/r/AITAH/comments/1722hnh), [French student posts](https://diplomeo.com/actualite-bac_philo_2025_meilleurs_tweets), [Spanish student posts](https://www.publico.es/tremending/he-ido-selectividad-fomo-mejores-memes-primer-dia-pau-2025.html) and [graduation captions](https://www.elimparcial.com/locurioso/2024/05/19/estudiantes-de-veterinaria-de-la-unam-se-toman-foto-de-graduacion-con-sus-lomitos/). These informed tone and formatting. No individual post is source dialogue for the game.

## Verification

Run `bash scripts/check.sh` to build both distributions and test the packaged language data. Run `WKPJ_STRICT_LOCALIZATION=1 bash scripts/check.sh` on a reviewed snapshot for strict source drift, conflicts, social and document checks and the three-language resolver and solver tests. The strict comparison deliberately reports new English edits until the corresponding snapshots are reconciled. Use `node localization/catalog.cjs` for current counts.

With Playwright installed and the public build served at BASE_URL, run the following from the repository root.

```sh
node test/browser/trilingual.spec.js
MOBILE=1 BROWSER=webkit node test/browser/trilingual.spec.js
node test/browser/trilingual-search.spec.js
node test/browser/trilingual-writer.spec.js
```

The canonical run skips optional interviews. The alternative route includes all seven, reverses an early evidence choice and exercises supplemental testimony. The Writer test uses a local file and isolated browser storage. Never use live author credentials or publish test text to the case. Browser-engine emulation cannot certify physical iPhone performance. Ongoing editorial review should include in-context readings of conditional dialogue, quoted evidence and new Writer edits.
