# Who Killed Park Jimin

Interactive found-phone mystery. Public game: https://artygguks.github.io/who-killed-park-jimin/

## Where things live

| Path | What it is |
|---|---|
| `content/*.json` | The story: conversations, posts, notes, recordings, leads, events, endings… one file per table, records keyed by stable IDs. French edits made in the Writer are in `content/meta.json` (`frenchEdits`). |
| `src/` | The phone engine, apps, styles and the French dictionary (`src/locale-data.js`). |
| `media/` | Pictures. Every `.webp`, `.jpg` and `.png` here is packed into the page. |
| `build.js` | `node build.js --studio` builds `index.html` (game) and `studio.html` (Writer) from the two folders above. |
| `progression.py`, `player-experience.js`, `prepare-player.py` | Release layer: discovery gates, paced chats, silent recordings with live captions. `prepare-player.py` turns the built game into the public site in `_site/` and runs the validators. |
| `writer-inline.js`, `writer-github.js`, `prepare-writer.py` | The private Writer: in-place editing and Publish to GitHub. Built into `writer-preview/`, never deployed. |
| `test/`, `validate-*.cjs` | Checks. `bash scripts/check.sh` runs everything. |

`index.html`, `studio.html`, `_site/` and `writer-preview/` are build output and are not committed.

## Publishing

- **Writer → GitHub → site.** In the Writer, open the Studio's Overview and use *Publish to GitHub*. Your drafts go to `content/*.json` as one commit on `main`. GitHub Actions then rebuilds and checks the game and deploys it only if every check passes. If a check fails, the live site stays as it was.
- **Getting the Writer.** Every run of the *Checks* or *Deploy* workflow uploads the latest Writer as the `writer-preview` artifact. Download it, unzip it and open `index.html` in your browser.
- **Code changes.** Work on a branch and open a pull request. The *Checks* workflow must pass before you merge.

The GitHub token you give the Writer stays in that browser's storage. It is never written into a file or a commit.
