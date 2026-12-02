# Claude pass 6: a fuller social world

83 new posts with about 100 replies, all in English and French, and all dated to fit the existing timeline. No clue, request or ending changed. Each new post was checked against the story:

- Nobody comments after their death.
- The gossip account says nothing about the night of 10 February.
- The party rumour comes after Jimin's message about the 20th.
- The handshake post matches Jimin's own post.

## Where the new posts are

| Account | New |
|---|---|
| @hallwayreceipt (X gossip) | 16 posts, January to 14 February 2026, each with student replies: couples, the vending machine, exam rankings, Mr Lee's tie, the soup survey, the deleted lunch photo, the basketball loss, the team photo, the mayor's handshake, the party rumour, the hotteok box. After the 11th it stops posting names and asks people to stop sending theories. |
| @hanseong.unfiltered (Instagram) | 8 “spotted” and confession posts, 2024 to 2026, drawn as text graphics, so they look complete now |
| Students on X | Hoseok, Jaehyun, Mingyu, Seoyoung, Yuna, Nari, Sol (her first posts), Taehyung, Yoongi, Minho and Dahye |
| School accounts on X | the council, basketball, library, school office, the Courier and Eunji |
| Instagram | Hoseok, Jaehyun (his first posts), Mingyu, Seoyoung, Yuna, Nari, Sol, Minho (his first posts, including a drawing of Sehyun on the bus that Sehyun's own phone can see), Dahye, Bora and Eunji. The council, basketball and library accounts get posters and score cards. |

## Photos to add

14 new Instagram photos are waiting for you. They show as “not recovered” cards, and each has a description in `studio.html` → **Missing photos** and in `author/UNRESOLVED-ASSETS.md`.

## Where players see them

| Phone | Shows posts up to |
|---|---|
| Jimin's | 10 February, 21:06 |
| Taehyung's | 14 February |
| Sehyun's | 15 February 2025 |

On X, the **For you** tab shows every public post up to that point.

## Testing

Build, solve, reader (English and French, both endings), audio and reference checks all pass. The screens were checked at iPhone size in English and French.

## Fix: missing app icons and pictures

The pictures packed into `index.html` (app icons, avatars, photos) were turned into `blob:` links when the page loaded. iPhone Safari and the claude.ai preview can block those links, so the icons and pictures came out blank there. `src/embedded-media.js` now uses `data:` links, which load everywhere. The fix was checked in a sandboxed frame with storage blocked, the same conditions as the claude.ai page, and every picture loaded.
