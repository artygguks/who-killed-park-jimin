# Full three-language review, in progress

Baseline main: 36c4e81a58747959f82bbba93c5e1dbdfc2abb01. Production remains on the last verified release until the complete audit is reviewed.

## Inventory

- 4787 catalogue story fields, covering every current row emitted by localization/catalog.cjs. All matched current English and the social identity/timestamp checks at the baseline.
- 1208 unique interface dictionary keys (1203 ES entries, 625 FR entries). Legacy UI overlays and dynamically generated strings still need inspection.
- 82 invariant social names and handles reviewed without edits. All characters with both IG and X accounts already use the same avatar reference; image pixels have not been independently reviewed.
- 642 catalogue fields received a contextual first-language review in social feeds, bios, comments, Reddit threads and community rules. 65 of those have proposed changes. English sources unchanged. The narrative and independent cross-review columns remain pending.
- 4145 catalogue fields still awaiting this first-language pass. Additional noncatalogued text, names, UI overlays, embedded image text, runtime output and full Writer coverage are not yet inventoried. Do not equate catalogue coverage with full-game coverage.

## Review method

Individual field paths and language statuses are under fields/. Each row references the baseline tree and a short FNV-1a change indicator for each currently resolved text; compare exact strings against the baseline or the reviewed commit when reconciling later changes. For social fields the reviewer read English, French and Spanish including current field-specific Writer values and older French overlays, plus post/comment order and profile identity. Some photos were replaced by the author; verify the image-caption relationship in the actual Reader. For non-social rows, no editorial review is claimed. Phone/scope is taken from source metadata when present; shared records require mapping to actual device availability. Narrative facts, gate completeness and rendered output require Claude's independent review and browser testing.

Legacy French values remain intact. Necessary display corrections are exact-value guarded in localization/native-review.json, so a newer author edit still wins. No IDs, chronology, photos, accounts, underlying English, or raw author overrides are changed.

## Open cross-review findings

- rp_camera_gap/camera_scope: English and ES say the entrance cameras were working; legacy FR added the residence hall. Proposed display wording follows the English only. Check both versions against the Courier corrections.
- p_sh_demo: ES originally says the speaker removes her own shoes. The joke concerns the other subject completing a lap. Proposed ES uses le quito. Check the original robotics context.
- rp_family_letter: ensure all quoted FR phrasing matches the official letter, including the title and subsequent comment. The proposed longer quotation uses the actual letter's wording.
- rp_facilities_notice: FR and ES debate the nuance of closed versus locked; compare with the current exact school notice. Do not turn speculation into fact.
- Maintain unresolved Namjoon tip, camera attribution, and the 14 prior story corrections. No new canon choices.

## Research notes

Public examples are observations of informal register, not source dialogue. Prior research already recorded in localization/README.md. Supplementary examples:
- English online replies: https://www.reddit.com/r/TeenagersButBetter/comments/1lrglfi (4 July 2025). Fragmented responses, capital emphasis, terse reactions, repeated jokes; preserve individual voice and reply timing.
- French public discussion: https://www.reddit.com/r/suisjeletroudeballe/comments/1q8zce2/ (January 2026). Mix of full paragraphs and conversational contractions, dry disagreement and mdr; distinguish public discussion from short friend messages.
- Spanish discussion: https://www.reddit.com/r/RedditPregunta/comments/1l17o6m/ (June 2025). Varied laughter, irregular punctuation and spontaneous register; this is a mixed regional community, so do not import Latin American lexical choices into this game's established Spain register. Established Spanish usage sources in localization/README.md remain relevant.

Research on public posts is supplementary evidence, not proof of any speaker's age or private messaging habits. No verbatim external dialogue inserted. Further platform-specific research and cross-platform consistency still pending.

## Second batch

Reviewed 334 additional catalogue fields in the two Notes review files, calendar, contacts, call labels and playlist descriptions. 30 additional proposed field corrections. Total first-language pass: 976 of 4787 catalogue fields, 3811 pending. Narrative and runtime review still pending. Claude claims the narrative catalogues including details; the contacts/call/playlist changes here are confined to individually identified paths within those shared catalogues.

Notable semantic issues for cross-review: the Spanish credits note refers to readability from the back of a screening room, not the credits at the end; the transfer request needs a stamp and signature (FR previously said date); translated GPA is a specific scale; the basketball gear specifies sleeves rather than kneepads; 'station' in Namjoon's note appears to mean television channel given the immediate TV reference, please check. The four author-edited heart playlist titles remain unchanged.

Claude reported a more complete runtime inventory (4,911 story + 1,208 UI = 6,119). We will adopt his register once it is pushed, matching exact resolved strings before transferring the reviewed statuses. No complete release claimed.

## Third batch

Reviewed all 570 previously catalogued photo text fields and added French and Spanish translations for the 124 source alt strings omitted after recent Writer uploads. 108 generic Instagram alt labels are intentionally kept generic because those pictures have not been opened and verified. Descriptions for the other 16 are translated from the author's source text. No media or English captions altered. Total catalogue entries now 4,911, matching Claude's runtime story inventory; 1670 have a first contextual language review (including the newly added alt translations), 3241 remain pending. 115 previously present fields have proposed corrections and 124 have newly translated alt text. Image-caption and embedded image text fidelity still require visual review. Confirm the duplicated screenshot transcripts and the Hall C location using actual Reader views.

## Fourth batch

All 154 catalogued device text fields reviewed: lock screens, search queries, unlock hints, device labels and extraction descriptions. 6 proposed language corrections. The device search for knee sleeves clarifies the earlier Mingyu notes, so French kneepads are restored and Spanish specifies compression knee sleeves. Jaehyun's contact for Seoyoung says “Seo (yearbook)” while the bio and many threads give her a council role and Sol the yearbook role; leave the contact unchanged pending confirmation of its intended meaning. Total 1824/4,911 story catalogue fields received the first editorial pass. 3087 remain pending. The 1,208 UI dictionary keys are pending. Full narrative and independent cross-review remain required.

## Fifth batch: interface dictionary first pass

All 1,208 distinct keys from localization/ui.json were read in English, French and Spanish, using the base French dictionary and edition/editorial overlays when the French catalogue was absent. The native French reader fallback was also checked for Mailboxes/Memories/All iCloud/LEAD. 72 keys have catalogue changes (29 corrected existing values and 48 added catalogue values, some formerly supplied by legacy fallback). Missing Spanish strings were filled, with the password itself preserved. The English source keys remain stable. Government site navigation uses a context-specific translation of Report (Signaler/Denunciar) instead of the document noun Rapport/Informe. AO3 excerpts use the actual reader-localized label in the ES catalogue; the reader's explicit NS.copy already renders that label. 70 dialogue-like UI keys were read in this batch but need contextual review against the actual interview and conversation records owned by Claude. Interface dictionary review is separate from story catalogue review and does not establish that every runtime string is inventoried, nor does it test rendering. Runtime templates, explicit NS.copy calls, source-only text, all branches, Writer field coverage and full independent review remain open.

## Sixth batch: mail

All 180 mail catalogue fields (45 messages, each sender, recipient, subject and body) individually read in all languages, including mundane automated notices. 12 existing fields have proposed corrections, notably the GPA label, official administrative language and professional emails. Retained Mae's shorter French sender name Seoyoung. No new clues or facts. Chief Oh uses vous in 2026 French and tu in 2025, while Spanish generally uses informal address throughout; confirm whether the French register change is deliberate. Cross-check case dates and final-report duplicate recipients in the narrative pass. First pass now 2004/4,911 story catalogue fields, plus the 1,208 distinct UI keys. No production deployment.

## Seventh batch: browser and websites

All 234 web fields read (titles, bodies, site metadata, article bylines, news/website galleries, and the four author excerpt records with their tags). 18 proposed corrections. Preserved Mae's fiction and excerpt prose; only three translated tag labels corrected. Restored reporting independence and 35 mm format in French, ensured the library desk is staffed and that the reservation promise refers to the table being ready in both languages. More natural anonymous forum register. The in-game school/police websites are fictional story artefacts; legal/procedure statements are not externally verified real-world guidance. Cross-review the six-month newspaper headline and the arrest/resignation timing against the alternate-path dates, the consistent Hall A/B/C descriptions, and repeated quotes across source documents. First pass now 2238/4,911 story catalogue fields, plus the 1,208 distinct UI keys. Final narrative integration, source-only text, runtime verification and cross-review remain pending.

## Eighth batch: Voice Memos, statements and transcripts

All 293 audio-table catalogue fields (244 transcript lines and 49 metadata fields) read in EN/FR/ES. 24 audio fields corrected and one previously reviewed Spanish news quotation aligned with the actual speech transcript. Preserved uncertainty, names, times and audio asset state; this is a text-only pass. French literal phrasing replaced in student speech and suspect statements, including the first question in Taehyung's voluntary statement. Check the original interviews against alternative follow-ups, in particular French tutoiement of Yoongi versus Spanish formal address for the former student, the reported camera scope and the exact social captions. First pass now 2531/4,911 story catalogue fields, plus the 1,208 distinct UI keys. No production deployment.
