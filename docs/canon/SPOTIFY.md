# Spotify: initial implementation notes (#13)

This draft implements the Spotify portion of the contract proposed on #12; the Reddit tables, reliability stripping and public epilogue are separate. No required clue, story timestamp, original conversation, character relationship or ending has been changed. The new fictional playlists/listening activity are optional worldbuilding, not proof or a new alibi.

## Devices
- Jimin: dance practice (collaborative with Hoseok, consistent with the existing dance/social context) and transport.
- Taehyung: film photography and room listening.
- Sehyun: the third-floor library and his familiar bus 7016, from his existing notes.
- Hoseok's restricted backup and the three investigators' devices retain their existing app selections.

## Records and keys
`playlists:<id>`, `playlists:<id>:<track-instance-id>`, `listening:<id>:<entry-id>`.
All are optional bookmarks. Saving writes the normal saved collection and order without a progression flag. Nothing in requests, events, interviews, deductions or hints may rely on these keys. Parent and nested record requirements, owner phone authorization and snapshot dates apply to direct routes, saved-item lookup and the Writer preview. Artist, album and track names are invariant; fictional playlist titles and descriptions have adjacent French text.

The `playlists` and `listening` tables are included in both builds. Writer inline editing supports playlist titles/descriptions (EN/FR), track metadata, cover uploads and listening-entry data. Nested edits identify the item by stable ID rather than relying on a stale array position.

## Art and audio
No playback, lyrics, streaming URLs or external search requirements. Generic typographic playlist tiles and neutral music-note track placeholders are deliberately not presented as album art. Actual cover assets still need a provenance/rights review or author-supplied artwork. The cover field is editable.

Catalog metadata is from existing commercially released tracks; verify all catalog entries before final publication. Checked examples: Apple Music listings for IU — Through the Night (Palette, 2017), DAY6 — Time of Our Life (The Book of Us: Gravity, 2019), Laufey — From The Start (Bewitched, 2023), wave to earth — seasons (summer flows 0.02, 2020). Year refers to the listed album/version, not necessarily the earliest single.

## Validation
`test/spotify.js` covers source tables, release years versus addition dates, reference IDs, snapshot and parent gates, device ownership, optional bookmarks, EN/FR rendering and reopening source routes. Full public/Writer build, browser layout and author publishing verification are still required. Before merging, coordinate table and template changes with Claude's Reddit contract, and re-run the existing player and Writer tests.
