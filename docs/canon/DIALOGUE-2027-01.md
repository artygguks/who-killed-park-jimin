# Interactive dialogue: inventory, branch map, issues, tests (January 2027)

Scope: every conversation in which the reader chooses what Seokjin says. Companion to [CONTINUITY-2027-01.md](CONTINUITY-2027-01.md). Spoilers.

## 1. Inventory

| Mechanism | Where | Count | Reader's choices |
|---|---|---|---|
| Follow-up interviews | `content/interviews.json`, `src/interact.js` | 7 (Hoseok, Jaehyun, Yoongi, Taehyung, Mingyu, Jungkook, Kang) | 17 questions, 8 disputed topics, 17 supplements |
| Replies to Namjoon | `content/dialogues.json` | 11 exchanges, 32 replies | includes silence, 2 endings |
| Lead selection | `dl_leads`, `dl_next_1–3`, `dl_round2`, `dl_round2_next` | 6 leads | one active lead at a time |
| Evidence reports | `content/requests.json` | 16 | which exhibits to attach |
| Single queued replies | `me` lines in events and reports | sent by tapping | no alternatives |
| Reconstruction | `content/deduction.json` | 8 steps | name, choices, exhibits, classification |

The first interviews (`a_int_*`) are recordings. They have no choices and no line of them changed.

## 2. Branch map

**Interview.** Questions (at least one, any order) → each disputed topic in turn → end. Within a topic:

`claim` → optional follow-up question (`press`) → **leave it** (`skip`; nothing disclosed, can be reopened) or **show an exhibit** → `denial` → one of four openings (three tones or silence) → clarification (gentle, precise, hostile) → `ok` (the admission). Tone moves `trust` and `strain`; high strain makes a witness refuse a precise question once, or ask for a break. A wrong exhibit gets a refusal and, after two tries, a pointer.

The statement reaches Case Files only when every topic is settled, so its content is always something that was said. Supplements open afterwards.

| Interview | Topic | Leaving it means |
|---|---|---|
| Hoseok | `kind`: could he disagree with Jimin? | no statement, lead stays open |
| Jaehyun | `posted`, then `caption` (needs `posted`) | the caption is not discussed until he admits posting |
| Yoongi | `july`: was anyone hurt? | `blackmail`, `y_future` supplements wait |
| Taehyung | `alibi`: nine to ten on the 10th | no statement |
| Mingyu | `night2025` | no phone request, `coach_pressure` waits |
| Jungkook, Kang (optional) | `scope` | nothing else depends on them |

**Messages.**

| Exchange | Replies → Namjoon | Consequence | Withdrawn when |
|---|---|---|---|
| `dl_report_jimin` | "I got into…" → "Already?"; "His brother's birthday worked" → "I'll tell his mother it helped" | same assignment | `r_last` |
| `dl_start` | On it / already on it (+2 lines, `nj_doubt1`) / his mother | none / doubt / none | `r_last` |
| `dl_leads`, `dl_next_*` | each lead has its own answer and opens only that lead | recording, then phone or report | chosen |
| `dl_sehyun` | Park had it / everyone remembers / silence (`nj_doubt2`) | doubt | `r_inst`; not answering counts as silence |
| `dl_round2`, `dl_round2_next` | Jaehyun / Mingyu | phone or recording | chosen |
| `dl_photos` | late camera / habit (`nj_doubt3`) / silence | doubt | `r_family` |
| `dl_final` | silence / the true one | ending | chosen |

## 3. Conditions available to writers

All are plain fields in `interviews.json`, editable in the Writer's JSON fields, and use stable IDs, never display text.

| Field | On | Meaning |
|---|---|---|
| `ev` / `noEv` | denial lines, openings | only if the exhibit shown is / is not in this list |
| `unpressed` | openings | hidden if the follow-up question was already asked |
| `needs` | topic | waits until that topic is settled |
| `again` (with `revisit`) | topic | what is said when the topic is reopened, instead of replaying the claim |
| `after` / `before` | supplement lines | only once / until that supplement has been discussed |

## 4. Issue register

All fixes are in EN, FR and ES. "Branches" = `test/dialogue-branches.js`; "read" = every exhibit group and reply read in sequence in the three languages.

| # | Conversation · option | Problem | Root cause | Correction | Verified |
|---|---|---|---|---|---|
| 1 | Jaehyun · leave "who posted it?" | He denied posting, then said of the caption "Mine. I write all of them." | Shared next topic | `needs: posted` | branches, read |
| 2 | Hoseok · show Jimin's apology, either private note, or Jimin's list | "That's just how we talked. He was kidding" | One denial for ten exhibits | Four denials by exhibit | branches, read |
| 3 | Hoseok · "What were you apologising for?" | Most exhibits show no apology | Shared reply | "Who usually said sorry first, you or him?" | read |
| 4 | Hoseok · "Even at lunch that day?" | No day had been mentioned | Missing antecedent | Names the photo of Jungkook | read |
| 5 | Yoongi · opening | Asked about parties, answered "I already told you where I was on Tuesday" | Disconnected line | Answers the question, then objects | read |
| 6 | Yoongi · "why were people asking for medical help?" | Untrue of his own messages to Jimin | Shared reply | That exhibit has its own question | branches |
| 7 | Yoongi · "Someone made that decision" | No decision had been mentioned | Missing antecedent | "Nobody took her to hospital. Whose decision was that?" | read |
| 8 | Yoongi · four messages | "I thought he'd sent them": *them* undefined unless another supplement came first | Optional knowledge | "sent my dad something" | read |
| 9 | Taehyung · denial | "Why are you going through his messages?", about his own phone | Unclear pronoun | "I gave you my phone because of Jimin…" | read |
| 10 | Taehyung · "I need you to answer" | "I killed him": the previous *him* is Jungkook | Pronoun | Names Jimin | read |
| 11 | Mingyu · "Now you're saying you went to the building?" | He had said no such thing | Line written for another branch | "That isn't what happened, is it?" | read |
| 12 | Mingyu · after practice | Asked between two questions about February 2025, without a date | Missing date | Names the 10th | read |
| 13 | Mingyu · pause | The break note put his father in the room; he then asks for his father, who arrives at the end | Shared pause text | He phones him; "He's on his way" | branches |
| 14 | Mingyu · show Jimin's cover story | "That was a different night" | Shared denial | Own denial | branches |
| 15 | Mingyu · which three | The statement named three people; one path named none | Convergence | Both paths name them | read |
| 16 | Jungkook · show Jaehyun's chat | "That's Tae telling me it would go" | One denial for three exhibits | Two denials | branches |
| 17 | Jungkook · the call | Same question and answer twice | Duplicate lines | Distinct follow-up and answer | branches |
| 18 | Jungkook · what he saw | "Twice" against "kept opening the link" | Contradictory lines | One account | read |
| 19 | Jungkook · "Can I read what you wrote first?" | Ignored | Missing answer | Namjoon hands it over | read |
| 20 | Kang · which field | Same question twice; "no entry with that name" answered a question about a name | Duplicate, ambiguity | `unpressed`; "no such field on the form" | branches |
| 21 | Kang · admission (FR, ES) | Implied that a meeting had happened | Localisation | Conditional | read |
| 22 | All · reopen a topic | The first exchange was replayed word for word | Engine | `again` | branches |
| 23 | All · second break | Same return line again; spent hostile replies offered again | Engine | Said once; spent replies stay spent | branches |
| 24 | Jaehyun · supplements | After admitting he was in Ms Ahn's office he could still claim he went back to the game | Order not tracked | `after` / `before` | branches |
| 25 | Jaehyun, Yoongi, Mingyu · supplements | Could be asked before the admission they assume | Missing condition | Require the interview | branches |
| 26 | All · Namjoon | Present but silent | Never written | He asks, checks a time or a name in each | branches, read |
| 27 | `dl_start`, `dl_sehyun`, `dl_photos` | An ignored question could be answered days later, or cover the current one | No expiry | Withdrawn; silence has the same consequence | `dialogue-state.spec` |
| 28 | `dl_report_jimin` | Two replies, one meaning, one answer | Duplicate | Two purposes, two answers, one assignment | branches |
| 29 | `e_round2_next` | "That leaves the other one from the footage" | Generic line | Names Mingyu or Jaehyun | branches |
| 30 | `r_alibi` | Namjoon answered a report Seokjin never sent | Missing line | Seokjin reports first | read |
| 31 | `r_sehyun` | "Choi Sehyun" out of nowhere | Missing link | Refers to what was sent | read |
| 32 | `r_photo_date` | No reply at all | Missing | Three lines; Namjoon rules out the photo, not a car | read |
| 33 | `e_next_1`, `r_social` | "Good." after bad news; *him* and *those photos* three messages away | Automatic praise, pronoun | Removed; named | read |
| 34 | `dl_sehyun` | "In Busan that month": his leave was five days | Canon | "that week" | read |
| 35 | Statements (Hoseok, Yoongi) | Recorded an apology and a call for help not heard on every path | Static text | Only what was said, or what Jimin's phone shows | read |
| 36 | Reconstruction · Mingyu or Jaehyun | "Nothing places either of them there": Jaehyun was on campus | Too broad | "on the roof" | read |

**Intentional, unchanged:** Taehyung's "on my own", Mingyu's film, Jaehyun's "I was still on at two", Yoongi's "nobody got hurt" and "I didn't message him", Kang's "handled", Seokjin's slips (`t_alone`, `t_transfer`, `nj_doubt*`), silence after `r_family`. `r_duty_copy` has no reply because it concerns Seokjin's own rota.

## 5. Localisation

94 interview strings and 14 message strings written in each language. Students say *vous/usted* to the detectives, who say *tú/tu* to students and *vous/usted* to Yoongi and Kang. Spanish stays European (*estabais*, *comisteis*). Differences in wording: EN "field", FR "case", ES "casilla"; FR "d'après Taehyung", ES "según Taehyung" for "told by Taehyung". 69 retired lines keep their translation so older saves still read correctly.

## 6. Tests

**Automated**
* `test/dialogue-branches.js`: 1,852 complete interview paths (every exhibit, asked or not, every opening, every order of clarifications, refusals and breaks), leaving and reopening each topic, supplement order, every message reply. Checks that each choice is answered by the witness, no character repeats a line, nothing undisclosed is mentioned and no path is stuck.
* `test/browser/dialogue-state.spec.js`: withdrawn questions, reload mid-confrontation, language switch, older wording.
* Browser playthroughs in EN, FR and ES; saves from the previous public build at four checkpoints.

**Read by hand:** every line of the seven interviews and all message exchanges, assembled by branch, in the three languages.

**Follow-up (same day).** In a confrontation the heading filled the reply panel and pushed every reply below the screen, in all browsers. Fixed; `test/browser/interview-layout.spec.js` checks that replies are visible, at four sizes in three languages. Full playthroughs also pass in WebKitGTK 2.52 (Safari's engine family) in EN, FR and ES.

**Limits:** no physical iPhone. Ease of reading by native speakers was not tested with people. Witness tone does not carry over from one interview to the next. Old transcripts keep the wording they were played with.
