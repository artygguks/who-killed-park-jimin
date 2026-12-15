# Phone photography · #131

Author reference, including late evidence. Based on `31b8900`. Keep this in the repository, outside the playable builds.

[Photo register](PHOTO-REGISTER.csv) lists 311 photo IDs and 112 profile, contact, group, wallpaper and playlist placements. Search a photo ID, filename or handle to see who uses it. In Writer, use **Photos and evidence** for a shared picture or **Pictures on individual posts** for a single slide. A new upload takes precedence over a packaged image.

## What changed

- 150 new local WebPs total 3,624,628 bytes. Each is a fictional game illustration made for this release. The suffix is the first eight hex digits of its SHA-256. No new portraits purport to identify real people. Original author images retain their original bytes and filenames.
- 134 existing photo records changed. This covers 78 missing records, all 17 temporary remote previews, nine build-time downloads, 23 older local references and seven previously typeset images. Another 17 IDs separate unrelated slides on 13 posts while preserving post IDs, dates, text and slide counts. The former stock files remain available for saved drafts.
- The online Reader loads 140 new files and the existing 108 unchanged Writer files by relative path. The ten small embedded files support evidence overlays, screenshots and lettering. Writer and downloadable HTML contain the complete set. There are no remote photo dependencies. The public HTML no longer carries a second base64 copy of the large uploads. The full Writer and offline player still include all the bytes.
- 18 profiles, six contacts and five personal playlist covers use the new media. Seven X banners changed. Existing artist covers, identity portraits, deliberate monograms, account marks, OS gradients, app icons and contact choices with no picture stay as authored.
- Both IG highlights retain all 26 original frames. X has two image placements. Existing relevant text messages and DMs, two case files and seven web records reference the images through their original IDs. Reddit, Mail and Notes have no additional direct photo slots. Mail attachments still lead to their original documents. Voice Recorder remains silent.
- Evidence forms, exact quotations, text posts, screenshots and letters retain typeset text where precision or localization matters. The chat capture uses the existing French lines. A new apostrophe escape lets CSS thumbnails display handwriting and contractions. The scoreboard, coach card, annual layout, practice plan and plaque have English and French photographs. No translation or dialogue table changed.

## Display and missing items · #137

Jimin’s gallery and the archived post `po_j_archived` share `p_courtyard_sunset`. The new 1086 × 1448 courtyard photograph fills the blank on both screens. Neither record has changed. Writer uploads override the packaged image. The post remains archived.

The online build now serves 141 roll files. The Reader, Writer and offline export render large views of small packaged photographs at three times the width and height in a local worker. This improves the display of a small source, with no change to the original file or the scene. The result is a reconstruction. Never treat inferred details as new clues. Original uploads, full-resolution sources, documents and annotated camera frames bypass the renderer. Thumbnails keep their source. Devices lacking worker or WebAssembly support show the source image immediately.

The display engine uses the [FSRCNN x3 luminance weights](https://github.com/Saafke/FSRCNN_Tensorflow/tree/master/models) from Saafke’s TensorFlow implementation. The model license is bundled in the page and in [LICENSE.txt](../../scripts/photo-detail/LICENSE.txt). The checked-in WebAssembly and packed weights can be rebuilt with [pack.js](../../scripts/photo-detail/pack.js). No runtime download is necessary. Test with `node test/browser/photo-detail.spec.js` against the release build.

**Thirteen disconnected older Instagram slots** remain in the Writer inventory. No active post, story, conversation, gallery or evidence uses them. They belong to the replaced Hoseok and Jaehyun sets and were left alone. All are identified as reserved in the register. Writer lists them under the unused slides checkbox. If an old slide returns to a post, it rejoins the active checklist.

- Hoseok · `p6_hs_showcase`, `p6_hs_tteok`, `p_ig_h_jeju`, `p_ig_h_river`, `p_ig_h_studio`, `p_ig_h_library_snacks`.
- Jaehyun · `p6_jh_lens`, `p6_jh_window`, `p_ig_jh_night`, `p_ig_jh_mingyu`, `p_ig_jh_cafe`, `p_ig_jh_fit`, `p_ig_jh_selfie`.

## Visual continuity

| Collection | What to keep together |
|---|---|
| Jimin | Blue summer shirt and dark rocks at Hyeopjae. Silver 16, white cake and restaurant table at Sorae. The 17th birthday uses the author's different pictures. The summer house has white walls, a glass rail and pink light. |
| Hoseok | The Sorae shot follows the cake by a minute. Keep the 2020 bench, Jeju at sunset, gala, practice clutter, two triangle rolls and banana milk in their existing albums. No change to his messages. |
| Taehyung | The May balcony is exactly the same file on both phones. Rolls 11 and 12 distinguish school windows, winter sky, the six books in the library and the spare film. The train and winter scarf belong to the same outing. The black post is intentional. |
| Sehyun | A load test reads 4.2 kg. The same study shot appears in the Hidden album, the account and the capture. The coat is a different picture. Scholarship, transfer and maths records retain exact text. |
| Seokjin, work | The four Writer-supplied case pictures are unchanged, including any visual mismatch with their existing descriptions. Do not infer new evidence from them. |
| Seokjin, personal | Distinguish the paper crown, offer letter, restaurant and bridge. Keep the visitor lot at night, roof door in daylight and soft courtyard before dawn. The latter precedes the work-phone view. |
| Namjoon | Busan in winter, coffee after midnight, station bench, resignation and letter on the existing path. The hall plaque uses Choi Sehyun and 2007–2025. |
| Jaehyun | Film in a carry case, three backs at the raffle, desk light and a high-window reflection. The page 42 plan keeps the original indecision. Existing IG and gallery copies are frozen. |
| Mingyu | Navy and white on hardwood. Separate evening games, empty lit gym, 54–56 loss and Saturday coaching. The child thanks Coach Gyu and still prefers Coach Yoon. |
| Other accounts | Keep Minho's two drawings, Dahye's yellow wheels, Yuna's studio, Nari's sheet music, Sol's contact sheet, Seoyoung's booth strips and the vendors' distinct food and bake-sale images. The library and fundraiser organizers can reshare the same event. |

## Publication and evidence boundaries

CAM 01 sees the east entrance. At 22:52:31 one person enters, at 22:57:14 three enter, at 23:15:48 three leave. The investigator's 22:57 copy and the enhanced view come from the same exposure. The latter alone gets the three qualified initials. The R2 roof release is a separate four-person frame at 23:04:09. The camera and time are read from the records. The scene and its annotations are fictional.

The 12 December west gym wide view, degraded car crop and circled mitten use the same source. Only the wide picture includes the 12.12 sign. The dinner image shows table 3, the phone below its edge and two adjacent guests. Its seating plan and availability remain governed by the dinner report. No new links or gates expose these photos.

## Verification

[Protection snapshot](PHOTO-PROTECTED.json) was captured before editing. The 124 raw file SHA-256 entries cover the author uploads, shared cafeteria image and icons referenced by the frozen settings. The 109 protected photo records, 24 posts, three profiles, eight threads, eight contacts and metadata were compared as canonical JSON (UTF-8, recursive sorted keys, compact separators, literal Unicode). This is a release snapshot. Future legitimate Writer changes do not need to match it.

Run `bash scripts/check.sh`. With the built site served on localhost, run `node test/browser/photo-library.spec.js` and the existing full-investigation and Writer export suites. The gallery test opens a disposable unlocked inventory checkpoint and verifies images, CSS backgrounds, story and carousel navigation. The separate fresh investigation tests real progression.
