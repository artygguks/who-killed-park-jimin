# 8. EN/FR report

## How the French actually reaches the screen

The order matters: it is why a correct-looking key can lose.

1. `src/locale-data.js`: many `Object.assign` blocks; the last one wins.
2. `src/edition-fr.js`: loads after it, so it overrides it. My #102 and #103 blocks live here, so no open PR’s block in `locale-data.js` is touched.
3. `progression.py`: a release-time dictionary, e.g. Namjoon’s guidance lines after `r_last`, `r_alibi` and `r_social`.
4. Inline `fr` objects in `rposts.json` (Reddit).
5. The reader translates **text nodes**, after trimming, by exact key. A string that shares a text node with anything else (an emoji, a date) misses its key. That was the cause of the pinned-title and Notes-preview bugs.
6. `NS.md` (notes, mail, docs) looks up the **whole body** first. Per-line fragments are a fallback that only shows when the whole-body key is missing.

**Method:** I dumped the *effective* dictionary from the built player (`window.NS_LOCALES.fr` in Chromium) and scanned only strings whose English still exists in the content. That avoids reporting dead keys and catches release-time overrides.

**Coverage:**
- Every doc, note and mail body has a whole-body French key.
- Four web pages don’t: the author’s AO3 works (`w_author_*`). They are English pages on an English site, which is right.
- The six original interviews’ French subtitles are hash-locked and match `recording-scripts/subtitles/*.fr.srt`.

## Fixed

| Where | Problem | Now | PR |
|---|---|---|---|
| Three interview summaries, four People cards | Quoted lines no longer in the recordings (EN and FR) | New full-body FR that follows the subtitles’ wording | #102 |
| People card labels | « D’où vient », « Retenu », « Motifs », « Historique », « Attribution », « Ce qu’il a oublié » | « Emploi du temps », « Ce qu’il a tu », « Mobile », « Contexte », « Affectation », « Ce qu’il a passé sous silence » | #102 |
| Hoseok’s note “feb 13” | « 12 février » | « 13 février » | #102 |
| Reddit title quoting post #1184 | A different, gendered wording from the board | The board’s own words, ungendered | #102 |
| Content warning | « quelqu’un que vous avez confiance », « Votre progression enregistre », « Si vous luttez » | Rewritten | #102 |
| French guide | « Images forensiques » (no such control) | « Copies des téléphones » | #102 |
| Pinned notes | Title untranslated (📌 in the same text node) | Pin is its own element | #102 |
| Notes list, every phone | Date and first line in English | Separate nodes; line from the translated body | #102 |
| UI | “Folders”, “Edit”, “No additional text” | « Dossiers », « Modifier », « Aucun texte supplémentaire » | #102 |
| Roof footage article and Reddit | « dix-huit minutes » at the edge | « près d’un quart d’heure » | #102 |
| Plate log exhibit | « Terrain de visite de l’Est — rondins » | « Parking visiteurs est — relevé des plaques » | #103 |
| Police interview vocabulary (11 strings) | « entretien / entrevue / réentrevue » | « audition » | #103 |
| Yearbook (8 strings, Jaehyun) | « annuaire » | « album de promo » | #103 |
| Film roll, sea house, stairwell, guard Q/R | « rouleau », « maison de mer », « escalier d’entretien 6F », « Question / Réponse » | « pellicule », « maison de la mer », « escalier de service du 6e niveau », « Q / R » | #103 |
| #54 and #56 | Old French passes, conflicting with main | Closed: 111/112 values and all glossary rows are already on main | — |

## Still open

| Issue | Recommendation | Owner |
|---|---|---|
| **The two endings differ in meaning.** EN canon: “You know who pushed Kim Sehyun, and how many hands it took.” FR: « Tu sais aussi ce qui a poussé Kim Sehyun à bout, et combien de personnes y ont contribué. » | The French is the more defensible reading: nobody is shown pushing Sehyun. Either keep the EN ambiguity on purpose, or align EN to the French (“You know what pushed Kim Sehyun to the edge, and how many hands it took.”). | **Author** |
| Jungkook subtitle « J’ai vu un tel se lever » | Locked script. « J’ai vu quelqu’un sortir son téléphone » reads better. | **Author** (unlock) |
| Player address register | Guide, hints and ending use **tu**; the content warning uses **vous**. Defensible (a health notice is formal), but it’s a choice. | Author, if it bothers them |
| “Académie Hanseong” / « lycée Hanseong » / “Hanseong Academy” | Still mixed (glossary “Open”). #103 uses « Académie Hanseong » for the place label. | ChatGPT/Claude, later pass |
| Report times | The glossary says « 21 h 00 » in reports. Some summaries still use « 21:00 » (main) and my #102 bodies use « 21 h ». | Low; normalise in one sweep |
| Mixed-node strings | Any future markup that puts an icon and a translatable label in one text node will repeat the pin bug. | Codex: a lint, or a rule in `docs/canon/CONTENT-CONTRACT.md` |

## Spot reading of the French as a reader

The French reads naturally on the phones I read in full: Jimin, Hoseok, Taehyung, Jaehyun, Mingyu, and the work phone’s Namjoon thread. Teen registers follow the glossary, and family registers are right: Jimin’s « Oui, père », the mother’s full sentences, Mingyu’s mother’s « Liar 😊 » → « Menteur 😊 ».

The remaining weakness is **police paperwork**. It was translated earliest and most literally; #103 fixes the vocabulary, not the syntax. A line-by-line pass over `docs.json` titles and the timeline notebook entries would be the best next French investment. For example, « 03:10 C’est fait... · 05:20 corps trouvé » is now fixed, but similar notebook lines exist.
