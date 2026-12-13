# Native FR / ES immersion follow-up — #145 / #162

Baseline: `d043fccea48fa754e1bbb868d3e81143517c832c` (Claude's verified trilingual release). This is a **partial independent editorial pass**, not a certificate that all 9,242 adaptations are natural. The original source and media are unchanged. French uses metropolitan usage, Spanish uses Spain usage. Author-owned and current field-specific Writer edits retain priority.

## Contextual decisions

| Record(s) | Language | Decision and reason |
|---|---|---|
| c_jh/n8 | FR | Restore the more spontaneous prior legacy wording about getting the study room; retire Claude's now-unnecessary display correction. |
| c_jh/n13 | FR, ES | Replace literal English `snapped at you` with natural apologies for how the speaker addressed the other at lunch; retain the bad mood and level of profanity. |
| c_jihyun/extra_n6 | ES | Remove mechanical intensifier in the sibling's affectionate line. |
| c_yoongi/y_sep3, y_dec5 | ES | Dry `jaja` rather than enthusiastic `jajaja` during dismissive or tense replies. |
| c_center/n34, down | FR, ES | Distinguish amused group-chat reaction from the rapid response about removing a post. |
| c_x_bus/n1 | ES | Use platform-native RT shorthand in the excited reaction. |
| c_jimin_jaehyun/n15, n29 | ES | Nervous `jaja` versus longer playful laughter; preserve emotional contrast. |
| c_tk/freethrow5 | ES | Natural concise encouragement with mild laughter. |
| c_s_hyung/n4, c_s_anon/n4 | ES | Family aside and anonymous teasing are not equally exuberant laughter. |
| ch_j2/x, ch_y1/x, ch6_mh1/x | ES | Familiar plural address in social posts, without replacing formal ustedes in institutional copy. |
| ch_j3/x | FR, ES | Rewrite English-derived syntax in sarcastic tweet; preserve accusation of performative closeness. |
| po6_u1/x | FR, ES | Align FR bundle with existing natural legacy wording; adapt the handles joke in ES. |
| rp_bamboo_board/comments/bamboo_relief_push | FR | More natural phrasing in bundled proposal. An inline legacy value exists; see author review below. |
| w_bamboo/body, rp_bamboo_board/title, rp_bamboo_board/body | ES | Adapt anonymous speech and keep the quoted wording identical in the Reddit references. Avoid assigning the anonymous poster a gender. |
| devices/sehyun/lock/1/x | ES | Late shift rather than an assumed overnight shift. |
| d_parking/body, d_yoongi_alibi/body, ml_sjw_hr/body, ml_sj_contractor/body, w_gate/body, w_courier_tip/body, rp_footage_report/comments/footage_who | ES | Consistent parking, valet and backup terminology without altering facts, numbers or quotations. |
| a_sjw_memo42/lines/2/x, a_sj_parking/place, events/e_fullext/do/3/notify/x, events/e_epi1/do/2/x, events/e_y_alibi/do/0/x, interviews/iv_yoongi/addenda/4/q, photos/p_sj_lot/place, photos/p_y_seating/gen/hand, photos/p_y_seating/alt | ES | Same technical terms in related evidence, captions, subtitles and dialogue. |
| photos/p_y_seating/alt | FR | Remove repetitive photo description. |
| Photos album field Recents (21 records in narrative/photo.json) | FR | Récents, not Appels récents. Canonical album keys unchanged. |
| w_hanseong_stmt25, w_courier_jimin, w_courier_cams, w_hanseong_parents | FR / ES as applicable | In-context press and institutional register. Preserve quoted phrases and uncertainty. |
| UI / board, People, feeds, recording place, transcript case number | FR / ES | Resolve strings before composition or inside protected presentation nodes; preserve identifiers. Correct tutorial ordenador. |

The exact before/after texts are in the PR diff. For all other fields the status is **not independently reviewed in this follow-up**, not PASS. Prior Claude/Astra coverage and tests remain separately recorded in #145.

## Author review / protected legacy wording

- `rp_bamboo_board/comments/bamboo_relief_push`: the inline French value takes precedence over the new bundled proposal; retain it pending provenance/author approval. Proposed wording is in the catalog.
- `c_sj_mom/mittens3`: Claude formalized a mother's text by restoring *ne*. Review the existing original and whether the family's writing pattern supports it; do not overwrite author-owned wording.
- `c_jh/n21`, `c_jimin_jaehyun/n29`, `c_s_anon/n4`, `c_tk/n12`: French legacy laughter is preserved; do not randomize or overwrite it simply to increase variety.
- Some native French author edits are not attributable from a field snapshot alone. The higher-priority Writer and exact-value guards stay intact. The current repository snapshot has no field-specific localizedEdits; future Writer changes are still supported.

## Voice notes (provisional, from inspected exchanges)

Use laughter for its social function: mild/nervous, ironic, excited, affectionate, or dismissive. Do not equate every English LOL with the same French/Spanish expression. Family chats can be intimate but not necessarily slang-heavy. The center-table group can use short loud reactions and abrupt messages. Private teasing and defensive messages should not be equally emphatic. Professional exchanges and institutional notices keep a professional register. These are contextual observations, not a complete character-by-character style guide.

## Validation / remaining scope

- First CI failure was an isolated harness without NS.field; production source now includes a compatibility fallback. Normal Checks passed at 2e1778c before the subsequent editorial edits.
- New assertions in test/trilingual.js cover catalog photo labels, case numbers, feed label, recording location and People hint. The strict suite and rendered mobile smoke tests still need confirmation at the final head.
- Review all remaining long-form Safari fields, police documents, photo descriptions, complete conversations and conditional branches independently. Complete the author-level ledger and individual character communication profiles. Verify all repeated quotations and effective runtime text, not just bundled source.
- The four older browser specs from Claude's handoff still require triage. No physical iPhone test.
- Do not merge until the final checks and required teammate review are satisfied. Then sync existing private Writer hosting and verify Pages and exports. No production changes were made by this branch at this checkpoint.


## Second follow-up checkpoint

- Independent contextual title/body read completed for all 32 Case Files document records and 42 fictional Safari records (not author fiction excerpts, page metadata, or the rest of the catalog). The machine-readable ledgers are in `localization/audit/documents-immersion.json`, `web-immersion-01-02.json` and `web-immersion-03-04.json`: 148 source fields, 296 localized values, 66 changed from the Claude baseline across these fields, 11 protected French legacy values flagged in Safari. PASS means no specific issue identified in this AI pass, not human native-speaker certification.
- The strict checks now run for native-immersion branches. The strict conversation validator explicitly accepts only the reviewed FR and ES contextual `lol` collision (dry private response vs more expressive group response). Runtime tests assert both separate keyed values and absence of an ambiguous fallback. Unreviewed collisions still fail.
- All four stale browser specifications were revised: Bamboo dates and three-language gate/quote checks; locale-appropriate evidence search; first-run language selector after restart; Writer per-record localized edit storage. They retain their original behavioural assertions.
- Strict checks passed at `42910e6` (run 49050864511); later title/body refinements and audit ledgers are being checked on the current head. Browser verification (Chromium/WebKit, run [49050781213](https://github.com/artygguks/who-killed-park-jimin/actions/runs/49050781213)) was triggered on a separate temporary branch containing candidate `e39e9f4`. Its workflow is not part of PR #162. Both browser jobs passed their strict build and setup; the six-route and regression results are pending at this checkpoint. Later text-only refinements need final candidate verification before release.
- Remaining: full independent contextual audit of conversations, other social fields, photo descriptions, author excerpts, metadata, conditional dialogue and UI; remaining character voice profiles; resolve flagged author-owned wording only with appropriate authorization. No independent teammate review has been received for #162. No merge or deployment.


## Third follow-up checkpoint

- Completed a textual review of the 474 caption/place/album/alt fields in narrative/photo.json, including repeated identical descriptions, plus 75 generated-image text fields in narrative/details.json. The four photo audit ledgers record 1,098 localized values, 113 changed relative to the Claude baseline, and 31 legacy FR values flagged (including paired graphic text / alt records). This is not a visual audit of the actual photos. No images were changed.
- Corrected regional Spanish vocabulary in photo descriptions, photographic captions, forensic labels, and social cards. Synchronized 14 fictional gossip graphics and 3 posters with their accessibility text; added exact whitespace-normalized FR/ES runtime assertions. Original visible French author copy remains intact.
- Read all 209 messages in the seven conversations in conversations-jimin-01.json in context; ledger records 418 language values, 25 changed from the Claude baseline, and 10 effective French legacy differences. Restored the author's natural French shorthand and formal father-address wording where earlier display overrides were unnecessary. Remaining conversation files are not independently reviewed in this follow-up.
- Prior full browser matrix [49050781213](https://github.com/artygguks/who-killed-park-jimin/actions/runs/49050781213) passed all six investigation routes on both engines, search, Writer export/edit, Bamboo, stale save, app editor and photo library. Only native-ui failed on both engines: Voice Recorder horizontal overflow (8px). CSS fix keeps long headings wrapping and list rows within the available width; no audio changes.
- Focused layout rerun [49052541727](https://github.com/artygguks/who-killed-park-jimin/actions/runs/49052541727) passed Chromium including the narrow viewport. WebKit timed out at an earlier Evidence button before reaching the overflow assertion, so WebKit layout is still unverified. Increased the hosted-test timeout and added offender diagnostics without reducing the overflow assertions.
- Strict checks passed at 02bd003 (run 49052967390), including the newly added graphic text parity test. Subsequent commits add audit ledger and browser-test diagnostics.
- The independent ledgers now cover 906 story fields / 1,812 FR+ES values in total (148 web/document, 549 photo and generated text, 209 conversation). This is partial coverage of the original 4,621 source fields. Do not equate previous Claude coverage or automated completeness with independent contextual editorial approval. Remaining conversation, social, interview, metadata and interface audit work continues to be open. No release or teammate approval yet.


## Fourth follow-up checkpoint

- All 958 bundled conversation messages (56 conversations), all seven conditional interviews, Instagram/X and profiles, investigation dialogue/events/requests, Reddit posts/comments, Notes, Mail, recording transcripts, calendar, metadata, core clues/deductions, endings, character/device labels and remaining visual-detail/playlist fields have received contextual AI review. The character voice guide is in CHARACTER-VOICES.md.
- Three new ledgers cover 1,807 additional bundled fields (429 Reddit/Notes/Mail, 686 transcript/metadata, 692 core narrative) with 210 localized-value differences against the Claude baseline. PASS_BUNDLED denotes a contextual AI read, not independent human certification and not a claim that the bundle overrides author-owned French. The exact-value and Writer protections remain intact.
- Important corrections: French deduction chronology no longer confuses entry into the school with a later event; French role/relationship labels and feedback are natural; evidence quotations are synchronized with the original messages and Spanish speech draft; Spanish regional terminology and formal/informal register are aligned. Added strict regression assertions for these details. All original English source text in the three new ledgers is unchanged.
- Strict checks passed on gameplay candidate 9336c35 (runs 49057239371 and 49057188447). Prior full mobile Chromium/WebKit matrix passed at checkpoint 3 (49053098556); fresh matrix against candidate 9336c35 is run [49057243636](https://github.com/artygguks/who-killed-park-jimin/actions/runs/49057243636). The temporary workflow exists only on the verification branch.
- Author fiction excerpt metadata and summary/body parity were inspected; long prose was intentionally left as-is and has not been independently line-edited. This is not a full visual or physical-device audit, nor comprehensive human native-speaker certification. Some legacy French effective wording and rendered interface strings still merit independent review. No original media, canonical story, gates or saves changed.
- PR #162 has no independent teammate approval as of this checkpoint. Do not merge or deploy before the required approval and final checks.
