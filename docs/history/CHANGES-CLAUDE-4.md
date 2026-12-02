# Claude pass 4: real-looking Instagram and X, natural messages

The story, clues, chronology, endings and interviews are unchanged. Every record and message ID is the same, so saved evidence and the requests still work.

## Instagram (new layout)

- **Tabs.** The bottom bar is Home, Reels, Messages, Search, Profile, with your profile picture as the last tab. The **+** button is at the top left, and the heart at the top right opens notifications.
- **Feed.** The feed has:
  - a stories row, starting with “Your story”;
  - counts next to the heart and comment icons;
  - dates like “2 days ago”;
  - a “You’re all caught up” line at the end.
- **Posts.** Opening a post shows its comments the way the app's comment sheet does: name, “3d”, the comment, “Reply”, and a heart.
- **Profiles.**
  - Picture, name, then posts, followers and following.
  - The bio and a “Followed by …” line.
  - **Edit profile / Share profile** on your own profile, or **Following / Message** on someone else's. **Message** opens your chat with that person.
  - Highlights, then three tabs: posts (in 3:4 tiles), reels and tagged.
- **Menu.** **≡** opens “Settings and activity”. The Archive is in there.
- **Messages.** The chat list is a tab, with search, Messages / Requests, and a camera icon on read chats.
- **Search.** Search opens on a photo grid. Typing shows matching accounts.
- **Reels.** Reels explains that videos weren’t in the phone backup.

## X

- **Top bar and feed.** Your picture is at the top left, then the **For you / Following** tabs. Each post shows:
  - name, @handle and time (“3h”, “Feb 10”);
  - replies, reposts, likes and views;
  - bookmark and share buttons.
- **Open post.** An open post shows the full time and date, the views count and a “Post your reply” bar.
- **Profiles.**
  - The banner, with the picture overlapping it.
  - **Follow / Following / Edit profile**, and “Follows you”.
  - Location, link, “Joined …”, and the following and follower counts.
  - “Followed by …”, then the **Posts / Replies / Media** tabs.
- **Tabs and buttons.** The bottom bar is Home, Search, Notifications, Messages, plus the round post button. Notifications lists replies, quotes and mentions.
- **Badges.** The newspaper, the school and the reporter have check-mark badges.

## Logos

The apps keep their names, but the logo glyphs inside the apps were removed. The icons are simple line drawings made for this game.

## Messages and posts rewritten

**227 lines were rewritten** so that they sound like real texts and posts and say clearly what they refer to:

- “the 20th” is now “the sea house on the 20th”.
- “Y” is now Yoongi.
- Minho is now “his roommate died last year”.
- “the bus has antlers” now points at the bus behind the car.

**Jimin is subtler.** He is charming on the surface, and the cruelty shows through what he does and lets others do. Every line that a request needs still says the same thing:

- the caption;
- “the night he died”, now “right before the ambulances”;
- his contempt for Sehyun;
- the unsent draft.

**Side accounts.** All side accounts were kept, with bios that say who they are:

- Nari: orchestra, 2nd violin.
- Yuna: dance club.
- Sol: yearbook photographer.
- Eunji: a parent.
- Bora: the snack bar across the road.
- The library, council, basketball and school accounts.

Their posts now sound like real teenagers, parents and official school accounts.

**Group chats.** Two group chats got clear names: “yearbook 📸” and “robotics club 🤖”.

**Other text.** One hint and one witness statement were adjusted to match the new wording.

## French

- **New lines.** Every rewritten line has natural French.
- **App words.** Words that differ by app are translated separately, for example Instagram « Suivi(e) » and X « Abonné ».
- **Wrong translations fixed.** About 70 old machine translations were wrong and are now fixed. Some examples:
  - “KIM SEOKJIN” had become « C’est un petit garçon ».
  - “Park family” had become « Famille du parc ».
  - “hoseok” had become « Tuyau ».
  - Two timestamps had become sentences about the European Commission.

## Editor

Profiles have new fields:

- **verified** (check mark);
- **joined** (X “Joined” date);
- **loc**;
- **url**;
- **banner**.

## Testing

**Passed:**

- `node build.js --studio`.
- `test/solve.js`: both routes solve in 12 steps.
- `test/reader.js`: English and French, both endings, every story line translated, no full stops at the end of text bubbles.
- `test/audio.js` and `test/references.js`.
- Screenshots of the new screens in headless Chrome at iPhone size (390×844), in English and French, with no console errors.
- The editor opens.

**Not verified:** a real iPhone and Safari.
