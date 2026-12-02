# Claude pass 2: social apps, voices, websites, clue chains

All story changes are in `content/*.json`. Their French translations are in the block at the end of `src/locale-data.js`, between the `fr:claude-pass-2` markers. Rebuild with `node build.js`.

## Instagram and X are separate apps
- **Separate navigation.** Each app keeps its own stack for each tab. Switching tabs never adds a Back step. Tapping the current tab again returns to its root, and then to the top.
- **Back.** Back returns to the exact post, profile or conversation you came from. The scroll position is remembered for each tab, profile tab and search.
- **Names and handles.** Avatars, names, @mentions in captions, comments, bios and replies, “Replying to” lines and quoted posts all open the matching profile in the same app.
- **Instagram:**
  - An Instagram wordmark and a DM button with an unread badge.
  - An inbox titled with the owner’s handle.
  - Threads with gradient bubbles, a profile header and a “Message…” bar.
  - A date at the bottom of each post.
  - A Following or Not following state on other people’s profiles.
- **X:**
  - A Following timeline, and Messages as its own tab.
  - Blue DM bubbles.
  - Focused posts that show the time, date and views.
  - Quotes and Replies sections.
  - Link cards for Courier posts, which open Safari.
- **The last time each app loaded.** Each phone now has a `socialNow`: the last time its owner opened the social apps.
  - Jimin: 10 Feb, 21:06.
  - Sehyun: 15 Feb 2025, 22:40.
  - Posts, comments, DMs and relative times stop at that moment. Messages keeps its own clock, so Hoseok’s texts after Jimin stops answering still arrive.
  - The feed shows a small “Last loaded” line.
- **Status-bar Back.** When one app opens another on the same phone, the status bar shows ◀ Messages or ◀ X, the way iOS does. Examples: a shared post in Messages, or a Courier link card on X.
- **Shared posts.** Shared posts appear as cards in Messages and in DMs. A deleted post reads “Post unavailable” until the lab recovers it.
- **Photos with text.** A message that has both a photo and text now shows both bubbles.
- **Phones without social apps.** Seokjin’s two phones and Namjoon’s phone still have no Instagram or X.

## Rewritten and added conversations
- **Cafeteria photo:**
  - Mingyu took it.
  - Jaehyun posted it.
  - Jimin wrote the caption.
  - Taehyung quietly warns Jungkook before it comes down.
  - Sol asks Tae who took it. Tae doesn’t answer.
  - Seoyoung asks Jimin on Instagram whether he wrote the caption. He never answers.
  - Mingyu notices that Jimin liked Seoyoung’s “delete it” post from his private X account.
- **Library evening.** Jimin tells Seoyoung that he’s at senior study until 9. Hoseok tells Yuna he’s meeting Jimin after 9. Yuna later waits outside his hall with food.
- **Parents.** Hoseok’s mother and Taehyung’s mother react to the school’s letter, including its phrase “a tragic accident”.
- **Rewritten threads:** Jihyun, Seokjin’s mother, the Chief, the Courier reporter, the lab, the guard, the librarian, and Sol’s darkroom negatives.
- **Removed filler:** `c_x_gate`, `c_i_office` and `c_sms_headcount`.
- **Kept as written:** all evidence keys used by requests and the deduction. Only their wording changed.

## Websites
- **The Seoul Courier:**
  - A working homepage.
  - Dated, bylined articles.
  - Inline corrections and a corrections page.
  - A City desk budget story.
  - The December fundraiser photo gallery, which now has real image galleries in articles.
  - A contact page for tips.
  - The community live page.
- **Hanseong Academy:**
  - A letter to families.
  - A notice about the roof-access cameras: the fault was reported on 1 February and the repair was booked for 16 February.
  - Library hours and senior study evenings.
  - A page for reporting an image of a student.
  - Transfer requests.
  - Visiting and collecting a student.
  - Dance, film, sport, robotics and olympiad pages.
- **Removed:** the West Gate noticeboard, the police intranet and the fake “Search:” pages. Those searches now lead to real pages: a report-bullying service, a CCTV privacy FAQ, a florist, a police page for under-18s, and a university dance audition page.
- **Search.** Names, places, clubs, events and dates return results in English and French. Result snippets are translated.
- **Search histories.** Every phone now has its own search history.

## The car-photo clue (`r_photo_date`, now opens with Taehyung’s phone)
1. Jungkook forwards the picture to Taehyung (Messages, 12 Feb).
2. @hallwayreceipt posts it on X as if it were from 10 February.
3. Yuna replies about the antlers. Nari quote-posts that her mitten is on the railing, lost on 12 December.
4. The Courier’s December gallery and Nari’s Instagram post about the lost mitten show the original.

## Not verified on a real phone
Everything was tested in headless Chrome at 390×844 with touch emulation. Real iOS Safari and Android Chrome were not tested. That includes the fit of the status bar, momentum scrolling and Korean glyphs in the fundraiser photo, which depend on the device’s fonts.
