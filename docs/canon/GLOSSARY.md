# Glossary and register rules (EN / FR)

Started with the Jimin phone pass (issue #9). Extend it when you localize another phone or the interface. Scope of the first version: Jimin's phone only; "Open" lists conflicts with older French that I did not touch.

## Rules for French

- French lives in `src/locale-data.js`, keyed by the exact English string. Several `Object.assign` blocks exist and the last one wins, so update every occurrence of a key.
- Author's own French (`meta.json` `frenchEdits`) always wins. None exist yet.
- Texting: lowercase, no final full stop, teen forms (t'es, j'sais pas, y a, faut, grave, trop, ouais, mdr where it fits, stp, relax). A full stop inside a bubble still splits it into two bubbles (`NS.textBubbles`), as in English.
- Times: teens write `21h`, `17h`; adults, school and formal mail write `21 h`. Keep the same ambiguity as the English (for example "7" stays "7").
- Apostrophe is the typographic one (’). Quotes inside a bubble: « ... » with normal spaces. Space before `:`, `?`, `!`.
- Never make a clue more explicit than the English (for example "party favors" stays "petits cadeaux pour les invités", no quotation marks).

## tu / vous

| Pair | Register |
|---|---|
| Teens among themselves, siblings | tu, casual |
| Jimin and his parents | tu both ways. Jimin keeps a stiff mask with his father: "Oui, père", "Merci, père" (not "papa"). Jihyun says "papa" and "maman" |
| Mayor to Jimin | tu, curt, cold, no emoji. "Pas de nouveau retard" |
| Mother | tu to Jimin, warm, proper punctuation and capitals. "vous" only for the whole family group |
| School office to students | "vous" for the school; third person for instructions ("Les élèves sont priés de ...") |
| University, shops | "vous" |
| Teachers (reported) | "M. Seo", "mme yoon" (lowercase in a teen text) |
| Notes Jimin writes to himself | lowercase, names lowercase, no tu/vous |

## Voices (Jimin's circle)

- Jimin: dry, controlled, short, ironic; "ok maman 😊" is sarcasm. Cold under pressure ("hobi.").
- Hoseok: warm, eager, "!!", emoji, "trop", "mdr", apologises first.
- Taehyung: terse, no emoji, no hedging ("m’écris plus").
- Mingyu: loud, CAPS, "MDRRR", 💀.
- Jaehyun: smug, 💅, "franchement".
- Seoyoung: proper, calm, complete sentences.
- Jihyun (13): kid texting, "hyung", "maman", "papa".
- Yoongi: minimal, careful ("m’écris pas ça. appelle").

## Korean and place terms kept

hyung, oppa, -ah / -ie suffixes (Jimin-ah, jihyunie, hobi), hagwon, Hanseong, Sorae, Cheongdam, Gangneung, SNU, Yonsei, won, japchae. "Hanseong Academy" is "l'Académie Hanseong" in formal text, "Hanseong" or "le lycée" in teen speech.

## Fixed pairs

| EN | FR |
|---|---|
| detective | inspecteur (abbreviated "Dét.") |
| principal / headmaster | proviseur ("Kang Minho, proviseur" in signatures, "Proviseur Kang" as a name, "Monsieur le Proviseur" in letters) |
| scholarship student / kid | boursier |
| student council / council | conseil des élèves / le conseil |
| council president | président du conseil |
| budget hearings | auditions budgétaires |
| talking points | éléments de langage |
| peer support programme | programme de soutien par les pairs |
| counsellors (school) | équipe d’écoute |
| sea house | la maison de la mer |
| yearbook | album de promo (never "annuaire") |
| sophomore / junior / senior | seconde / première / terminale (grade for grade: US 10th–12th = Korean high school years 1–3 = French lycée) |
| senior study | l’étude des terminales |
| Facilities | services techniques |
| mayor's office | cabinet du maire |
| library (teen) / (formal) | la bibli / la bibliothèque |
| lunch / breakfast (teen) | le déj / le petit-déj |
| unfiltered (account) | unfiltered (kept) |
| Herald profile | le portrait pour le Herald |
| delete / clear (chat) | supprimer / effacer |

## Open (not changed in this pass)

- "Académie Hanseong" vs "lycée Hanseong" vs "Hanseong Academy" across other records.
- Fallback fragment keys: `NS.md` translates a note or mail body as one key, so the whole-body entries are what players see. The older per-line and per-" — " fragments of the same bodies (some are rough machine translations, e.g. Jimin's `n_j_eco` and `n_j_todo` lines) are only a fallback and can be pruned in the #7 source consolidation.
