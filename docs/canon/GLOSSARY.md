# Glossary and register rules (EN / FR)

Started with the Jimin phone pass (issue #9). Extend it when you localize another phone or the interface. Scope: Jimin's phone (first pass) and Seokjin's work phone (second pass); "Open" lists conflicts with older French that I did not touch.

## Rules for French

- French lives in `src/locale-data.js`, keyed by the exact English string. Several `Object.assign` blocks exist and the last one wins, so update every occurrence of a key.
- Author's own French (`meta.json` `frenchEdits`) always wins. All 917 existing entries are retained in #111. The release reads `src/edition-fr.js` after the base dictionary and applies Writer overrides last. The Reddit app reads its inline French fields.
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
| interview (police) / interview room | audition / salle d’audition (never "entretien", "entrevue") |
| Chief Supt. Oh Taesik | Commissaire divisionnaire Oh Taesik ("le chef" / "Chef Oh" in speech and contacts; Chief and Seokjin say "vous") |
| holding statement | communiqué d’attente |
| Metropolitan Police · Major Crimes | Police métropolitaine · Crimes graves |
| Evidence Lab | Laboratoire de police scientifique |
| Press Office | service de presse |
| Hall A | le hall A (a proper name: the English uses it for a venue, the counsellors’ building and Jimin’s residence, so never « résidence A » or « salle A »). "Residence Hall A" = « Résidence, hall A » |
| post-mortem summary | synthèse préliminaire de l’autopsie |
| Q / A (statements) | Q : / R : |
| Det. (in police paperwork) | Dét. (Dét. Kim S.); full rank "inspecteur" in prose |
| sneakers | baskets |
| 6F / storeys | 6e niveau / 6 niveaux |
| Hanseong Academy (police paperwork) | Académie Hanseong |
| off (day off) | congé (in the rota chat: "en repos") |
| Police times | `05 h 22`, `21 h 00` in reports; `5 h`, `22 h` in spoken statements |
| closed file | dossier classé |
| roll (of film) | pellicule ("pellicule 11"; never "rouleau", "roulis") |
| Seoul | Séoul |
| desk (library) | l’accueil / le bureau (calendar) |

## Taehyung phone pass (third pass)

- Taehyung's notes and posts: lowercase, names lowercase, no hedging. His unsent letter to Sehyun keeps capitals and proper sentences, as in the English.
- "around 11" (the night of 15 Feb 2025) stays « vers onze heures »; the English never says pm in the note, and Jimin's "at 11pm" reply carries « 23h ».
- "Taehyung's mother": tu, warm, proper sentences, « Taehyung-ah ».
- "calc" = « maths » in teen speech; "chain rule" = « dérivée d’une composée ».
- "lunch" in teen texts = « le déj ».

## Open (not changed in this pass)

- "Académie Hanseong" vs "lycée Hanseong" vs "Hanseong Academy" across other records.
- Fallback fragment keys: `NS.md` translates a note or mail body as one key, so the whole-body entries are what players see. The older per-line and per-" — " fragments of the same bodies (some are rough machine translations, e.g. Jimin's `n_j_eco` and `n_j_todo` lines) are only a fallback and can be pruned in the #7 source consolidation.
- Seokjin phone: "statement for Chief by Fri" (`n_sjw_todo`) kept as "déclaration pour le chef"; the English does not say whether it is a report or a briefing. Seokjin's resignation letter keeps "ce qui l’a abandonné" (no explicit "mon frère").

## Native-usage pass (January 2027)

Method: patterns checked over every FR and ES record, then every table read in full in FR and ES (private conversations, Instagram, X, Reddit, recordings, mails, documents, notes, web pages, photo captions, board, hints, dialogues, endings, interface). English source texts read in full for idiom and errors; each character keeps their own usage (*mum* or *mom*). Quotations in hints, timeline and profiles were matched against the messages they quote. No native speaker has reviewed the result. Checked against published usage (justice.fr on witness interviews; studies of teenagers' messages in French and Spanish). The author's own French was not edited.

- **ES, same-day past:** European Spanish takes the perfect with *hoy, esta mañana, esta semana* ("esta mañana **hemos ido**", not "fuimos"). Simple past for finished periods.
- **ES, approximate time:** "sobre las once", not "como a las once". *Andar*, not *caminar*, in speech.
- **ES, teen messages:** no opening marks, few accents only where already established, *porfa, tío, bro, literal, curro, marrón*. No 2026 meme slang: it dates within months.
- **FR, teen messages:** *tkt, jsp, jpp, mdr, pq, stp, vénère*. *JSP* means "je sais pas", never "happy birthday".
- **FR, police:** *audition*, *déposition*, *procès-verbal*. "M'arrêter" reads as an arrest: for a detective who stops someone to talk, "me tomber dessus".
