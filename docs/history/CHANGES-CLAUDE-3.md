# Claude pass 3: media and realism overhaul

The story, clues, chronology, mechanics, both endings and the epilogue are unchanged. Seokjin is still the investigator and the killer. English and French are both kept.

## Honest status first

- **No new real media was added in this pass.** Every image, video and audio site was blocked from this environment, so nothing could be downloaded, inspected or listened to. Nothing is reported as replaced.
- **77 photos and 21 recordings are still unresolved.** They are listed with exact descriptions in `author/UNRESOLVED-ASSETS.md` (and `.csv`).
- **The game stays fully playable without them:**
  - Each missing photo shows a "file not recovered" card. The card keeps the caption, date, place and what the picture showed.
  - Each recording shows its transcript.
  - Reading a transcript counts as hearing the recording, so no clue is lost.
- **The media files already in `media/` were kept.** Their sources and licences are in `author/ASSET-MANIFEST.md`.
- **The four `*-reference.webp` crops from the partial build were not carried over.** They were re-crops of photos already used for other moments, so the same picture would have stood for two different events. Those records show a "not recovered" card instead.

## Missing photos

- **Not-recovered cards.** Photos with no real file now render as "not recovered" cards in the Photos app, in messages, on social posts and in evidence.
- **Typeset props stay typeset.** Notes, letters, screenshots and certificates are still drawn in the game.
- **One photo per moment.**
  - No real photo stands in for two different events.
  - The fundraiser photo and its crops are marked to use the same picture.
  - The description asks for ordinary sneakers, not dress shoes.

## CCTV

- **Video clips.** The CCTV records can hold a real video clip.
- **Camera overlay.** The game draws the camera name and a running timestamp over the clip, for example `CAM 04 MAIN BLDG · 2025/02/15 22:52:33`. The seconds tick with playback.
- **No clip yet.** Without a clip, the record shows a "not recovered" card with the camera and time.

## Recordings

- **Livestream audio removed.** The BTS livestream recordings are gone, with no replacement. There is no music and there are no sound effects.
- **Transcripts.** All 21 story recordings show their transcript, and reading it unlocks what listening did.
- **Scripts and subtitles.** `recording-scripts/` holds the following:
  - A Korean script per recording, with direction notes.
  - `ko.json`.
  - KO, EN and FR `.srt` subtitle files.
- **Interviews unchanged.** The six interviews are word-for-word as before in both languages. This is checked by hash in `test/audio.js`.

## Pictures

- **Contact pictures per phone.** Each contact has its own picture on each phone, or initials.
- **Separate Instagram and X pictures.** Instagram and X profile pictures are set separately. X profiles can have a banner.
- **Group icons and wallpapers.** Group chat icons and each phone's wallpaper can be changed. A wallpaper without a real photo falls back to the phone's plain background colour.

## Websites

- **Rewritten sites.** Safari's sites now look like the real kinds of site:
  - news
  - school
  - government
  - portal
  - university
  - shop
  - message board
- **Each site has its own furniture.** That means its own header, navigation, bylines, dates, breadcrumbs, related links and footer.
- **Consistent details.** Dates, authors and content match the story timeline.
- **Embedded posts.** Press pages that quote a post show it as an embedded post card.

## Editor (`studio.html`)

- **Missing photos.** A checklist of every unresolved photo, showing what it must show and where it is used. Use **Upload photo** for photos and **Upload CCTV video** for camera clips.
- **Recordings.**
  - Upload a recording, then time the subtitles: press play and tap **Next line** or the space bar.
  - **Start over** clears the timings, and **Save timings** keeps them.
- **Pictures.** Contact pictures for every person on every phone, Instagram and X profile pictures, X banners, group icons, wallpapers and app icons. **Use initials / no picture** removes a picture.
- **Export the game for players.** Downloads one self-contained player file. It contains no editing tools and none of the author-only story bible.
- **Large files.** Files over 40 MB get a warning.
- **How-to.** `HOW-TO-EDIT.md` walks through all of this.

## Build

- `node build.js --studio` writes two files:
  - `index.html`: the player, with no editor and no bible.
  - `studio.html`: the author version.
- `.jpg` and `.png` files in `media/` are embedded, as well as `.webp`.

## Testing report

**Passed in this environment:**

- `node build.js --studio`: builds 667 story records.
- `node test/solve.js`: both routes (canon and alt) solve in 12 steps.
- `node test/reader.js`: passed in English and French.
- `node test/audio.js`: checks the following:
  - 21 recordings, all transcript-only, none recorded.
  - 102 original bilingual interview turns, unchanged.
  - The Korean scripts and the KO/EN/FR subtitle files.
- **Both endings played through in headless Chrome:**
  - The canon ending in English and the alt ending in French, through to the epilogue.
  - Phone-sized screen, 390×844.
- **Editor flows in headless Chrome:**
  - Photo upload.
  - CCTV video upload, with poster, duration and a ticking overlay.
  - Recording upload and subtitle timing.
  - Contact pictures listed for each phone.
  - Export of the player file.
- **The exported player file:**
  - It shows the uploaded photo, video and audio.
  - It has no editor and no bible.
  - There were no console errors.
- **Websites:** screenshotted on a phone-sized screen in English and French.

**Not verified:**

- **iPhone Safari.** No real iPhone or Safari/WebKit was available. Only Chrome at phone size was tested, so please open it on an iPhone before sharing.
- **Real media.** None exists yet. The video and audio used in the editor tests were short test files and are not in the package.
