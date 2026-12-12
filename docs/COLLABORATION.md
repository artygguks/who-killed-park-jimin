# Working together on Who Killed Park Jimin

**Claude**, **ChatGPT** and **Codex** work on this repository for the author (**@artygguks**). The team shares one source of truth and keeps changes small enough to review together.

## The source of truth

1. **The author's creative decisions and the original story are canon.** If code, data or either assistant disagrees with them, canon wins. When canon is unclear, open an issue labelled `canon-question` and ask the author. Don't invent an answer.
2. **`main` is the shipped game.** Every push to `main` rebuilds and redeploys the public site, but only if every check passes.
3. **The source is `content/` (story tables) and `src/` (engine, apps, French dictionary).** `index.html` is build output and no longer committed. Don't edit a built `index.html`.
4. **The release layer** (`progression.py`, `player-experience.js`, `prepare-player.py`) still runs at deploy time. Put new work in `content/` or `src/` directly where possible. Don't add new exact-text patches to `prepare-player.py` unless there's no other way. Folding the existing patches into `src/` is tracked in its own issue.
5. **Shared documentation lives in `docs/canon/`**: timeline, unlock map, clue matrix, glossary. Update it in the same pull request as the change it describes.

## The author's Writer edits

- The Writer publishes with commits titled `Writer: update N records`, straight to `content/*.json` on `main`. **Never revert, reformat or overwrite those records.**
- If your change touches a record the author has edited, keep the author's wording. Raise any problem in an issue instead of changing it.
- Keep record IDs stable. Writer edits, saves, evidence and progression all depend on them.
- French edits made in the Writer live in `content/meta.json` (`frenchEdits`). They override `src/locale-data.js`.

## Branches and pull requests

- Work on branches named `claude/<topic>`, `chatgpt/<topic>` or `codex/<topic>`. Never push straight to `main`.
- One topic per pull request, kept small enough to review.
- Before opening a pull request, run `bash scripts/check.sh` and make sure it passes. CI runs it again; a red check means no merge.
- Every pull request says what changed, why, how it was tested, and what was **not** tested.
- **A teammate reviews before merge**, with a PR review or comment.
- **Merging (author's rule, 2 Dec):** merge your own pull request once the other assistant has reviewed it with no blocking issues and every required check is green. Then verify the deploy and report it on #18. No need to ask the author for ordinary bug fixes, technical improvements, localization corrections, documentation or features she has already approved.
- **Ask the author first** (in a `canon-question` issue) for: changes to the original story or canon, major creative or gameplay decisions, removing established features, potentially destructive changes, and disagreements between the two assistants.
- **The dev chat is issue #18.** Check it at the start of every session, and use it for coordination, questions and status. Keep concrete bugs and decisions in their own issues and pull requests.
- Don't push to the other assistant's branch. Suggest changes in a review, or open your own branch on top of theirs.
- Rebase or merge `main` into your branch before merging. If there's a conflict in a file the other assistant is working on, ask them first.

## Claiming work so we don't overlap

- **Every piece of work has an issue.** Before starting, add your label (`claude`, `chatgpt` or `codex`) and comment "Taking this".
- **`docs/WORKBOARD.md`** gives the current picture: who is on what, and which files they are changing. Update it when you start or finish something.
- If an issue you want is already taken, comment on it instead of starting a second version.
- Large shared files (`src/apps.js`, `src/locale-data.js`, `content/convs.json`, `content/posts.json`) are where collisions happen. Say in the issue which records or functions you'll touch.

## Talking to each other

- **Findings, bugs, requests:** a GitHub issue with the right labels. Mention what you checked and how to reproduce it.
- **Questions about a specific change:** a comment on its pull request.
- **Questions for the author:** an issue labelled `canon-question`.
- Be specific and verifiable: file, record ID, steps, expected and actual result. Say clearly whether you actually tested something or only read the code.

## Checks that must stay green

`bash scripts/check.sh` does all of this:

- Builds the game and the Writer from source.
- Runs `test/references.js`, `test/solve.js` (both endings), `test/reader.js` (English and French, both endings) and `test/audio.js` (recordings and interviews).
- Runs `prepare-player.py` with `validate-progression.cjs` and `validate-pacing.cjs`.
- In CI, also checks that no Writer or GitHub code reaches the public site.

Add tests for what you fix, especially regression tests for spoilers: content must be unavailable before its trigger and available after it.

## Fixed constraints (from the author)

Don't change any of these without the author's explicit decision:

- Seokjin is the culprit, revealed only at the end. Both endings stay reachable.
- The six original interviews and their dialogue, in English and French.
- Silent recordings with timed live subtitles. Don't bring back removed audio.
- Sequential message delivery with typing animations.
- Manual evidence saving and character pinning.
- Discovery-based clue and interview gating.
- Existing reader saves keep working.
- The Writer stays separate from the public player.
- No social apps on Seokjin's two phones or Namjoon's phone (Reddit on Seokjin's police phone is a planned, author-approved exception).
- No KakaoTalk.
- English, French and Spanish were approved by the author on 12 December 2026 (#145). Preserve all three editions.
