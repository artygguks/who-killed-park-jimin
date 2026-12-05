# 7. Jaehyun and Mingyu

The author’s explicit ask: *their phones are pretty boring and not full like the others; make them accurate like the rest.*

## What was wrong

Before #101 each phone had **3 notes, 2 calendar events, 1 photo** and the case threads. A real 17-year-old’s phone is mostly *not* about the thing the police are interested in. Two effects of that:
1. The phones read as evidence containers rather than lives, unlike Hoseok’s (dance counts, studio B, his mother) or Taehyung’s (film roll, calculus with Jungkook).
2. **Their silence about 2025 had no weight.** A phone with nothing on it can’t be *quiet* about something; a full one can.

## What #101 adds (my slice of #88; Codex has Contacts, Recents, home screens, Instagram and X)

| | Jaehyun | Mingyu |
|---|---|---|
| Notes (3 → 8 / 3 → 7) | yearbook winter shot list; film to-do (roll counts); portfolio checklist; Saturday dinner reminder; “for the memorial” (slides Sol asked for, written 15 Feb, the anniversary night) | free throws log (8/10 goal); kids’ names for Saturday coaching (“doyun — cries if he misses, let him take one more”); Mom’s birthday 3/3 (“the grey scarf from the window she pretended not to look at”); “stuff to tell jm” (begun 12 Feb, after the death) |
| Calendar (2 → 8 / 2 → 10) | Winter fair; yearbook meeting; dinner with Dad’s people; **13 Feb 12:00 school office: call dad after**; yearbook pages due; sea house (the 20th) | Away game 6 Feb; practice 10 Feb 18–20 (**matches his alibi**: “Court finished at eight”); practice; **kids cancelled 14 Feb**; calculus test; sea house; home game postponed (“coach says practice instead”); Mom’s birthday |
| Photos (1 → 7 / 1 → 6) | Winter fair, window light, city at 01:12 on 14 Feb (can’t sleep); hoodie order card; storage-full card; hand-drawn yearbook page plan | Win photo; scoreboard 54–56; tteokbokki; card “FOR COACH GYU” from the kids; Saturday drills plan |
| A parent thread | **Dad** (13 messages): formal, controlling, frightened in his own way. “Seven o’clock. Navy jacket.”, then “Was he a friend of yours?”, then “If they ask you anything you are unsure about, you wait for me”, then “Next time I am in the room. That is not a discussion.” | **Mom** (16 messages): warm and teasing (“Liar 😊”). At 09:58 on 11 Feb: “Another mother just called me. Is it Jimin? Your Jimin?” Then “Do you want Appa there next time?” / “there’s not gonna be a next time mom”. On Saturday she brings food. |
| Safari (3 → 7 searches) | slideshow music no copyright; **can police see deleted instagram posts**; hanseong academy news; media arts university portfolio requirements | **do i need a parent for a police interview korea**; cant sleep after friend died; hanseong academy student; grey cashmere scarf women |
| New characters | `jh_dad`, `jh_mom` | `mg_mom`, `mg_dad`, `coach_yoon` |

## Why it is accurate, not just fuller

- **It pays off existing canon instead of adding to it.**
  - Jaehyun’s father *is* present at the 14 Feb follow-up (`iv_jaehyun`), and the new thread shows why: the 13 Feb school interview went ahead without him.
  - Mingyu’s follow-up *is* ended by his father’s arrival; the new thread has Mom offering “Appa” and Mingyu insisting there won’t be a next time.
- **Every search is a tell the reader can weigh, and none is proof.** “can police see deleted instagram posts” fits the account-runner; “do i need a parent for a police interview” fits the boy who will later ask for his father.
- **Alibis line up.** Mingyu’s practice 18–20 on 10 Feb matches his own “Court finished at eight, I showered and went straight back”. Jaehyun’s phone has nothing on the evening of the 10th, which suits a gaming session whose start nobody can confirm (#100).
- **Nothing breaks the extraction.** Every record predates 20 Feb 18:30 (Jaehyun) and 19:05 (Mingyu); later calendar items are appointments. `test/chronology.js` passes.
- **No new knower of 2025.** The parents know about the interviews and the photo; nothing on either phone mentions Sehyun by name. Their silence is now *audible*: Jaehyun’s “for the memorial” note is about Jimin and written on the night Sehyun died a year earlier, and he doesn’t mention that.
- **Voices hold to the glossary.**
  - Jaehyun: smug, design-minded, talks about prints and portfolios.
  - Mingyu: loud with friends, soft with kids and his mother.
  - The fathers speak in short formal sentences; Mingyu’s mother uses emoji.

## Verified

- `check.sh` passes on #101.
- Both endings play from empty storage (Chromium).
- French screenshots of both phones: home, Messages, Notes, Calendar, Photos. They are no longer thin.
- The French pass exposed two engine issues that affect every phone:
  - Notes previews were in English. Fixed in #102.
  - Multi-day calendar events show “19:00 – 12:00”. Reported to Codex.

## Still to do (not mine, or needing the author)

- **Codex (#88):** Contacts using the new IDs, and Recents.
  - The 11 Feb calls to Jimin: Jaehyun about 08:02 and 09:12; Mingyu about 08:18 and 08:25.
  - A call between Jaehyun and his father around 13:30 on 13 Feb (“Well?” at 13:29, then “Next time I am in the room” at 13:40, with no text reply between).
- **#100 (ChatGPT):** Jaehyun’s and Mingyu’s motives are compatible with #101 (coach, scouts, account). Two open points: PH-03 (the unnamed “kid”) and PH-05 (Mingyu’s resolve note).
- **Assets:** five new photographs are “not recovered” placeholders, listed in `author/UNRESOLVED-ASSETS.md` for the author. Six are document cards (order, storage, scoreboard, card, plans) generated by the game’s own renderer. No AI images were used.
