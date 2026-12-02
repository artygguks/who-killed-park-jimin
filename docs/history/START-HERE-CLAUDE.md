# No Signs of Foul Play

This is Maelys’s fictional phone mystery. Your assignment is to edit the working game and give her back a complete, tested ZIP. The first screen belongs to Detective Kim Seokjin. Players can read his conversation with Namjoon. Their first chance to speak for him comes at the very end.

## Start here

Open the extracted folder and run these commands with Node.js 18 or later. No npm install is needed.

```sh
node build.js
node test/solve.js
node test/reader.js
node test/audio.js
node serve.js
```

Open `http://127.0.0.1:8000` on the same computer. The included `index.html` also opens directly on desktop if the whole folder has been extracted and `media/` stays next to it. To play on an iPhone, run `node serve.js --lan` on your computer, connect both devices to the same Wi-Fi and open the printed phone address in Safari. The phone needs a web address to load the page and its audio together. For a hosted reader build, deploy `index.html` and the complete `media/` folder. Run `node build.js --studio` to create the local author interface at `/studio.html`. The reader build is `index.html`. Rebuild after edits.

## What Maelys wants you to change

**Instagram and X.** Jimin and Taehyung have separate home-screen icons for both apps. Keep a distinct feed, profile and DM inbox for each. Test opening a photo, a comment thread, a Courier reply, a group DM and an individual DM. Back should return to the same place in that app, including scroll position. Make sure a post’s author, avatar, thread, timestamps and account privacy survive each jump. Test a narrow phone screen and short contact names. Contact pictures are round and replaceable. Keep social apps off Seokjin’s work and personal phones and Namjoon’s phone. Use the existing device permissions for the other extractions.

**Give posts a person and an occasion.** Read the cast and timeline before writing. Classmates, the school office, a club, parents and the Courier can all have reasons to post. A classmate who recognises their mitten in the December fundraiser photo has a reason to reply to a rumour. A person identifying the killer from a blurry car would know too much. A teen can post something mundane when it explains a friendship, a running joke, a habit or a choice that matters here. Use DMs for things the sender would never post publicly. Preserve the difference between a private account, a closed group chat, a deleted post and a public reply. Follow the dated case through September 2026 on accounts whose owners are still posting. Jimin’s last public grid post is 10 February 2026 at 20:58.

**Messages.** Read each side’s earlier exchanges before adding to them. Hoseok notices Jimin’s routine. Jungkook can remember the empty seat perfectly and still have no idea which hand typed the caption. Let people ask questions, miss each other’s point, follow up and send short separate bubbles without final periods. Keep Taehyung and Jungkook close enough that a reader could wonder. One private heads-up or a returned coat can carry it. Give every message a recipient who has a reason to be reading it.

**Safari.** A website needs an audience, an author and a reason to exist. Build pages a student, parent, librarian or reporter might actually use. The school library can explain how to book a room, with its hours and the contact for a lost library card. The Courier can report the school’s on-record statement and follow up on a correction. Give each a homepage, working internal links, a date and a useful destination. Remove articles composed of isolated clue sentences. A paragraph about a station clock visible from a bakery belongs only if an actual character saw it and had reason to mention it. Keep every search history personal to that phone. Make terms for people, places, events and ordinary searches lead to sensible results in either language.

## Three threads to play before writing

| Thread | What the reader can actually establish | Records to inspect |
| --- | --- | --- |
| The cafeteria photo | The photo existed, what the caption said, and who intervened are separate facts. The person who saw a phone come out need not have seen who typed. The school’s takedown page explains the process. | `po_u_jk`, `c_center` messages `post`, `cap`, `down`, `c_tk:tookdown`, `d_stmt_jk`, `w_photoform`, `r_photo` |
| The library meeting | A calendar booking and Jimin’s last post explain where Hoseok expected to meet him. Hoseok’s arrival text adds a different piece of evidence. A timetable can’t establish that somebody was in the room. | `ev_j_lib3`, `po_j_lib`, `c_jh:lib`, `c_jh:here`, `r_last`, `w_hanseong_lib` |
| The car photo | Someone shares an old photo. Someone else recognises the December fundraiser. The public correction gives the reader a fair way to resolve the rumour before the later parking record is available. | `ch_wrongcar`, `ch_carsalllook`, `ch_carcorr`, `w_auction`, `d_parking` |

Read the off-duty calendar entry and its related text as well. `ev_sjw_off` and `c_sjw_chief:extra_rota` do different jobs. A public staff procedure or a shift change on paper cannot establish Seokjin’s whereabouts. For the cameras, keep the Courier inside what the school has confirmed. Who saw whom later belongs to the people who were there.

## Files and editing

| Place | What lives there |
| --- | --- |
| `content/bible.json` | Author-only plot, dated timeline, adaptation decisions and device order. Contains ending spoilers. |
| `content/devices.json`, `characters.json`, `profiles.json` | Phone owners, app access, home screens, per-device search history, people and social identities. |
| `content/convs.json`, `posts.json`, `photos.json`, `cal.json` | Messages and DMs, Instagram and X posts and replies, images and calendar entries. |
| `content/web.json`, `src/browser.js`, `src/sites.js` | Search results, browser history, AO3, in-universe website navigation and article layouts. |
| `content/requests.json`, `events.json`, `deduction.json` | Exact evidence keys, unlocks, clue dependencies and endings. |
| `src/apps.js`, `src/os.js` | Feeds, profiles, DMs and reader filters. Home, Back, swipe gestures and per-app navigation. |
| `src/locale-data.js`, `src/reader.js` | French for the English source, language picker, Settings, dates and texting conventions. |
| `content/audio.json`, `audio/`, `media/` | Interview script, cue timings, editable recorded speech, provenance, finished MP3s and actual pictures. |
| `content/c_extra.js` | Optional additive story module loaded after the JSON tables. Works with `content/lib.js`. |
| `test/story.plain.json`, `index.html` | Generated by `node build.js`. Edit the source and rebuild. |

A record’s key is part of the evidence chain. Preserve existing keys. In a conversation, `devices` sets which extraction contains it, `app` selects Messages, Instagram (`glimpse`) or X (`chirp`), and each message has a unique `id`, a sender `f`, a local timestamp `t` and text `x`. Group members use character IDs. On social posts `by` is an account ID in that app. Comments use account IDs too. Put picture IDs in `imgs` and the parent post ID in `replyTo`. Respect `req`, private-account relationships, device extraction cutoffs, recovered/deleted flags, phase dates and per-device visibility. Test old states and both languages through normal app entry points.

## Author decisions to keep

- English original and natural metropolitan French. Offer the language at first launch and in Settings. Match formality to who is talking. Two classmates might text « t’as eu sa réponse ? », while a school administrator would use a full sentence.
- Keep the six interview conversations from Maelys’s earlier ZIP, in both languages and in their original order. Tae’s first question is “How would you describe your friendship with Jimin now?” The real Korean audio accompanies those fictional subtitles. Keep natural pauses, serious delivery and correct speaker attribution. The audio source list is available to the editor. Voice Memos opens directly onto recordings from the case.
- The player can revisit every released device. Starting on Seokjin’s work phone, the evidence chain unlocks Jimin, Hoseok’s backup, Taehyung, Sehyun’s 2025 archive, Seokjin’s personal phone and eventually Namjoon’s epilogue. Seokjin starts as the investigator. Keep the brother conversation `c_s_hyung` encrypted until `req:r_family` on *both* devices, including search, previews and deep links.
- Keep the tutorial about holding an item and choosing **Save to Evidence**, and keep the notebook separate from the story. Respect the final email, the silent ending and “The true one.” Test each all the way through the epilogue.
- AO3 is a searchable cameo for **artygguk**. Keep exactly *The Anatomy Of Our Sins*, *flatline*, *Wrong Number, Right Person* and *Things We Shouldn’t Learn (and do anyway)*, with the supplied real excerpts and links. Keep the author’s spelling, tags and words. Other web pages stay in the fictional universe.
- Use real pictures with a reason to be on that person’s phone. Keep an editor able to replace a contact picture or post image. Keep the existing source credits. Avoid generated faces or voices, graphic material and spoilers on a locked or earlier phone.

Return a revised source ZIP with the playable page, editable sources and all local media. Include the results of the four commands above and identify anything you couldn’t verify on an actual device. Maelys will decide when to publish.
