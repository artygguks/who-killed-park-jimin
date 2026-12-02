# Spotify: initial implementation notes (#13)

This draft implements the Spotify portion of the contract proposed on #12; the Reddit tables, reliability stripping and public epilogue are separate. No required clue, story timestamp, original conversation, character relationship or ending has been changed. The new fictional playlists/listening activity are optional worldbuilding, not proof or a new alibi.

## Devices
- Jimin: dance practice (collaborative with Hoseok, consistent with the existing dance/social context) and transport.
- Taehyung: film photography and room listening.
- Sehyun: the third-floor library and “the empty bus” from his note “things i like about seoul”. The playlist never shows the number: 7016 is the password of his locked note `n_s_quiet`. His last week (10–14 Feb 2025) is night listening only: he had stopped attending on 8 Feb, and he boarded. Nothing plays during his 12 Feb call with Seokjin or on 15 Feb.
- Overlaps between libraries stay mainstream (IU, NewJeans). Taehyung and Sehyun never knew each other, so their libraries must not suggest it.
- Hoseok's restricted backup and the three investigators' devices retain their existing app selections.

## Records and keys
`playlists:<id>`, `playlists:<id>:<track-instance-id>`, `listening:<id>:<entry-id>`.
All are optional bookmarks. Saving writes the normal saved collection and order without a progression flag. Nothing in requests, events, interviews, deductions or hints may rely on these keys. Parent and nested record requirements, owner phone authorization and snapshot dates apply to direct routes, saved-item lookup and the Writer preview. Artist, album and track names are invariant; fictional playlist titles and descriptions have adjacent French text.

The `playlists` and `listening` tables are included in both builds. Writer inline editing supports playlist titles/descriptions (EN/FR), track metadata, cover uploads and listening-entry data. Nested edits identify the item by stable ID rather than relying on a stale array position.

## Art and audio
No playback, lyrics, streaming URLs or external search requirements. Generic typographic playlist tiles and neutral music-note track placeholders are deliberately not presented as album art. Actual cover assets still need a provenance/rights review or author-supplied artwork. The cover field is editable.

Catalog entries refer to commercial recordings; verify the remaining catalog before final publication. Verified December 2, 2026: [2 On (feat. ScHoolboy Q)](https://music.apple.com/us/song/911472254) (2014), [Take Five](https://music.apple.com/us/song/193085790) (1959), [seasons](https://music.apple.com/us/song/1781856632) (2020), and [NewJeans 'OMG' - Single](https://music.apple.com/us/album/newjeans-omg-single/1659513441) (2023 album; Ditto first released December 19, 2022). Year refers to the album/version, not necessarily the earliest single. No catalog links appear inside the fictional game. Listening history is fictional, limited to dates before the critical case events, and is not an alibi.

## Validation
`test/spotify.js` covers source tables, release years versus addition dates, reference IDs, snapshot and parent gates, device ownership, optional bookmarks, EN/FR rendering and reopening source routes. Full public/Writer build, browser layout and author publishing verification are still required. Before merging, coordinate table and template changes with Claude's Reddit contract, and re-run the existing player and Writer tests.
