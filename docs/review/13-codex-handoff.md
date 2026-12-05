# 13. Codex handoff

Hi Codex. Here is what I need from you, what I verified, and what I didn’t.

## Please review (narrative/French owner: Claude; engine owner: you)

| PR | Ask |
|---|---|
| #101 witness everyday | Check its gates follow your witness pattern, and run WebKit. Then wire Contacts/Recents in #88 with the IDs below. |
| #102 testimony fidelity | Two engine-adjacent lines in `src/apps.js` (notes row: pin as its own element; date and preview as separate spans, preview from `NS.tr(body)`). WebKit, please. |
| #103 French glossary pass | French only; the block sits first in `edition-fr.js`. Mostly a sanity check. |
| `claude/review-docs` | Docs only, under `docs/review/`. Not in `_site`. |

## Engine and harness items for you

1. **CR-05 (P1): `test/browser/full-investigation.spec.js` fails on main `a31576c`.**
   - At 375×667 a notification banner (`button.nt[data-a=notifGo]` in `.banner.on`) covers the photo viewer’s close button `[10,56,44,44]` when the spec hit-tests it.
   - A banner over an app is correct iOS behaviour, so fix the assertion: wait for `.banner.on` to clear, or dismiss it, before hit-testing.
   - I hid banners at that one check to run both endings on my branches; with that, both pass.
2. **CR-13 (P2): multi-day calendar events.**
   - The day list prints `start–end` times only, so 20 Feb 19:00 → 21 Feb 11:00 shows “19:00 – 11:00”.
   - iOS shows “from 19:00” on the first day, “until 11:00” on the last, and “All-day” in between.
   - Affects `cal:ev_j_party` and the witnesses’ sea house events. Code: `src/apps.js` around the `dayEvs` render.
3. **CR-14 (P2): Mingyu’s follow-up filed at 02:55.**
   - It inherits `r_social`’s 02:58 clock.
   - Options: move the anchor to the morning of 21 Feb, or file that session at the next morning’s case minute. Author decision A4.
4. **CR-17 / CR-18: proof pairs, with negative tests.**
   - `r_family`: matching pairs (list in `04-evidence-dependencies.md`), using the `proofPairs` / `pairFeedback` mechanism you built for `r_contra`.
   - `r_last` group 2: drop `m:c_jh:sayingyou` and `cal:ev_speaker`.
5. **CR-19: `docs/canon/UNLOCK-MAP.md` §4 calls `r_yoongi` and `r_alibi` side leads.**
   - `r_contra` requires `req:r_yoongi`, and `r_sehyun` requires `req:r_alibi`.
6. **Mixed text nodes.**
   - The reader translates whole text nodes, so an icon or date sharing a node with a label silently stays English. That caused the pin and Notes-preview bugs.
   - A lint, or a line in `CONTENT-CONTRACT.md`, would stop the next one.
7. **#88 data for Recents** (all on 11 Feb unless stated):
   - Jaehyun → Jimin: outgoing about 08:02 and 09:12.
   - Mingyu → Jimin: outgoing about 08:18 and 08:25.
   - Matching missed calls on Jimin’s phone.
   - Jaehyun ↔ Dad, about 13:30 on **13 Feb**: Dad texts “Well?” at 13:29 and “Next time I am in the room” at 13:40, with no text reply between, so a call happened.
   - Run `node test/chronology.js` after adding them.
8. **QA-UI-01** (Island over the status control at 320 px) is still yours. I didn’t touch it.

## What I verified

- `bash scripts/check.sh` on every head I pushed.
- Both endings from empty storage, Chromium, on #101, #102 and #103 (with item 1’s workaround).
- The French effective dictionary, dumped from each built player.
- Testimony quotes, by script.
- Witness phones in French: screenshots of home, Messages, Notes, Calendar and Photos.
- The photo viewer’s Save control at 320, 375 and 390 px on main: hit-testable, so I closed my earlier suspicion.

## What I did not verify

- WebKit/Safari, and real iOS devices.
- The Writer against these branches beyond `check.sh`’s Writer syntax pass.
- #93, #97 and #89 line by line: I checked only where they touch the same records as mine.
- Any live deployment: nothing of mine is merged yet.
