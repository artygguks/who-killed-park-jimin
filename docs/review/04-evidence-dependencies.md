# 4. Evidence dependency inventory

Detailed gates are in [`docs/canon/UNLOCK-MAP.md`](../canon/UNLOCK-MAP.md) and every exhibit is in [`docs/canon/CLUE-MATRIX.md`](../canon/CLUE-MATRIX.md). This file is the reviewer’s view:
- what the reader must find, in what order;
- where a single item carries the whole chain;
- which proof packets I approve or would tighten (QA-PRF-01/02).

## A. Critical path (both endings)

```
intro → Jimin’s phone (passcode 120214: Jihyun’s birthday, from the family thread)
  → r_last  [where he spent the evening + last contact]            → Hoseok backup, 4 summaries, recordings
  → r_photo [needs heard:a_int_jk]                                 → Taehyung’s phone (passcode 250216, from c_jt)
  → r_alibi [Tae 21–22 h + where Jungkook was]  ──┐
  → r_sehyun [what happened to him + tie to Jimin; needs r_alibi] → Sehyun’s 2025 phone
  → r_inst  [he asked for help + the school’s answer]
  → e_nj_file → view d_file2025 → r_social [bullying missed + Jimin’s part] → d_cctv_2025, d_access_log
  → r_yoongi + all 5 follow-ups + 5 initial recordings + Kang  ──┐
  → r_contra [three matched comparisons]                          → Taehyung’s statement, Seokjin’s personal phone
  → r_family [Sehyun’s side + the other end]                      → full extraction
  → r_night [arrival + an account linking student and visitor + a record of the routine]
  → reconstruction / deduction → confrontation → two reports (both must be read) → final choice → epilogue
```

**Correction to UNLOCK-MAP (CR-19):**
- `r_yoongi` and `r_alibi` are **not** side leads.
- `r_contra` requires `req:r_yoongi`.
- `r_sehyun` requires `req:r_alibi`.
- The truly optional leads are `r_photo_date` and `r_duty_copy`. So are #100’s four motive supplements and #101’s everyday records, which gate nothing.

## B. Single points of failure

| Item | Why it matters | Mitigation present | Risk |
|---|---|---|---|
| Jimin passcode 120214 | Nothing opens without it | Riddle plus hint after 3 tries; no lockout | Low |
| Taehyung passcode 250216 | Only discoverable from the Jimin–Taehyung thread, which also names Sehyun | Hint | Low; it is a good gate |
| `heard:a_int_jk` | Required by `r_photo`, `r_sehyun` and `r_contra` | Transcript reading counts | Low |
| All five follow-ups before `r_contra` | One un-done follow-up stalls the turn with little explanation | Hints exist, but the lead brief doesn’t list prerequisites | **Medium**: add a nudge (QA-PRF-02) |
| `c_jh:draft` (unsent “some detective” draft) | Required for `r_night` group 2 unless `d_guard2` is used | Two alternatives | Low |
| `audio:a_sj_parking` (deleted memo) | `r_night` group 1, alternative `d_parking` | Two alternatives | Low |
| `notes:n_sj_s` | **Sole** item for `r_night` group 3 (“the routine”) | `h_night` step 3 names the note “S.” and says what it records | Low: fair, because it is the premeditation proof |

## C. Proof packets: approve or tighten (QA-PRF-01)

| Lead | Current state | My call |
|---|---|---|
| `r_contra` | Three matched pairs (`t_transfer`+`d_access_log`, `t_alone`+`d_stmt_librarian`, `n_sjw_roof`+`d_inc_report`) with pair feedback | **Approve.** The standalone-note path from QA-PRF-02 is gone. |
| `r_night` | Arrival {memo, plate log}; link {draft, guard re-interview}; routine {notebook} | **Approve.** The public library page is no longer accepted. |
| `r_alibi` | Activity {any `c_tk` message 21:06–21:56, Tae follow-up}; Jungkook {curfew sign-in} | **Approve.** The lead asks what Tae was *doing* and where Jungkook *was*; Namjoon’s keycard reply supplies the location. |
| `r_family` | Any Sehyun-side item + any Seokjin-side item | **Tighten.** The brief says “the other end of it”, so require the *same* contact. Pairs: `calls:k_s_0104`↔`calls:k_sj_0104`; `calls:k_s_0212`↔`calls:k_sj_0212`; `calls:k_s_0215`↔`calls:k_sj_0215`; `notes:n_s_3days` or `cal:ev_s_hyung`↔`m:c_s_hyung:3days`, `m:c_s_hyung:promise` or `cal:ev_sj_visit`; `contacts:k_s_hyung`↔`contacts:k_sj_s`; `mails:ml_s_schol`↔`m:c_s_hyung:gotin` / `:got1`. Keep the self-sufficient Seokjin-side records (`m:c_s_hyung:*`, `audio:a_sj_vm_s`) acceptable **with any** Sehyun-side item: a thread on Seokjin’s phone *is* the other end of Sehyun’s contact. Use the same `pairFeedback` mechanism as `r_contra`. |
| `r_last` | Group 2 accepts `m:c_jh:sayingyou` (next-morning hearsay) and `cal:ev_speaker` (a dance rehearsal) | **Tighten.** Keep `m:c_jh:lib`, `:here`, `:sleep`, `cal:ev_h_lib`, `m:c_sms_warmup:library` and `docs:d_iv_hoseok`. Drop `sayingyou` and `ev_speaker`. Note: `ev_speaker` is still a good *misdirection* about Hoseok’s evening; it just isn’t evidence of contact. |

These are content-gate changes in `requests.json`, the engine side of QA-PRF-01, so I’m handing them to Codex with negative tests rather than editing them in a docs PR.

## D. Optional evidence and whether it stays optional

- **#100 motive pairs:**
  - Each new People line needs a message and a note: `mot_h4`+`n_h_motive`, `mot_y3`+`n_j_motive_y`, `mot_j6`+`n_jae_motive`, `mot_m4`+`n_mg_motive`.
  - None of them gates a lead or an ending; `test/edition-continuity.js` asserts this.
  - The witness-phone notes inherit the witness extraction gate, so they can’t appear before `e_witness_phones`.
- **#101 everyday records:**
  - Saving is manual and nothing requires them.
  - Gates match the witness-phone pattern.
  - `test/solve.js` and the browser playthrough reach both endings without them.
