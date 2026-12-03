# How to edit the game

There are two files:

- **`index.html`**: the game for players. It has no editing tools.
- **`studio.html`**: your editor. Keep it to yourself.

## Open the editor

Double-click `studio.html`, or open it in Chrome, Edge or Safari on a computer. The editor opens on the left and the phone on the right. Everything you change shows on the phone straight away and is kept in this browser.

## What you can change

| In the editor | What it does |
|---|---|
| **Missing photos** | A checklist of every photo that still shows “not recovered”, with what it must show and where it's used. **Upload photo** replaces it everywhere. For CCTV, use **Upload CCTV video**: the game adds the camera name and a running timestamp. |
| **Recordings** | **Upload recording** for each interview or voice memo, then **Time subtitles**: press play and tap **Next line** (or the space bar) the moment each line starts. The Korean scripts are in `recording-scripts/`. |
| **Pictures** | Contact pictures for each person **on each phone**, Instagram and X profile pictures (separately), X banners, group chat icons, wallpapers, app icons. **Use initials / no picture** removes one. |
| **Texte français** | Correct any French line. |
| **Profiles** table | Instagram and X accounts: name, bio, followers, **verified** (check mark), **joined** (X “Joined” date), **loc** and **url** (X profile line), **banner** (X header picture). |
| Tables on the left | Edit any message, post, page, note, email or event. |

## Put your changes online

1. Click **Overview & export**, then **Export the game for players**.
2. You get one file, `no-signs-of-foul-play.html`, with every picture, recording and video inside.
3. Rename it `index.html` and upload it in place of the old one (GitHub: open the repository, **Add file → Upload files**, drop it in, **Commit changes**).

## Keep a backup

Your edits live in this browser only. Use **Overview & export → Export my changes** now and then, and **Import JSON** to bring them to another computer.

## Photo tips

- Real photos only: your own, friends' (with permission), or freely licensed ones from Wikimedia Commons, Unsplash, Pexels or Flickr's Creative Commons filter. Pinterest images usually aren't free to use: follow them back to the original first.
- Keep faces of real people out of anything the story treats as a suspect or victim.
- Keep private records of image permissions and preserve any licence-required attribution in the existing Media credits.

## Interactive parts (pass 5)

| Where in the editor | What it changes |
|---|---|
| **Dialogue** | Namjoon's questions where the player picks Seokjin's reply. `req` = when it opens (a flag such as `ask_start`), `head` = the line above the buttons, `opts` = the replies and what Namjoon says back. |
| **Interviews** | The follow-up interviews. `steps` holds the questions (`ask`) and the lies (`press`). `accept` lists the evidence keys that break a lie; `help` holds the two pointers. `doc` is the statement that unlocks when every lie is caught. |
| **Evidence board** | `pin` = a person on the corkboard (x/y in %), `link` = a string between two people and the evidence that proves it, `slot` = a time on the night of 10 February. |
| **Notes** → `lock` | `{ "pw": ["answer"], "hint": "…", "help": ["pointer 1", "pointer 2"] }` locks a note. |

Evidence keys look like `m:conversation:message`, `posts:id`, `photos:id`, `docs:id`, `notes:id`, `audio:id`. The easiest way to get one: save the item in the game, then look at it in Evidence → Saved.
