# Claude pass 5: more interactive

All of this is at the "balanced" level: nothing blocks the story for long, and help is always one tap away. The story, the clues, the requests and both endings are unchanged.

## 1. Reply choices (Namjoon)

At four points Namjoon asks something and you choose what Seokjin answers. The reply buttons appear in Messages under “Choose what he says”.

| When | Namjoon asks | The suspicious answer |
|---|---|---|
| Jimin's phone opens | “Can you start on it?” | “Already on it. The library, I'd guess.” |
| His last evening is solved | “Two things I keep coming back to…” | none; this one introduces the follow-up interviews |
| Sehyun's case surfaces | “Did you work that case?” | say nothing |
| Seokjin's phone goes to the lab | “Why did you take the first photos on your own phone?” | “Habit. I always do.” |

**Suspicious answers come back at the end.** Each one you pick makes Namjoon bring it up when he asks which report to send, just before your final choice.

**Only the newest question shows.** An older one you skipped simply passes.

**The opening brief changed.** It now says “Now and then, you'll choose what he says.” The final choice's header is “This time, his answer decides the case.” Change it back in **Dialogue** (`head`) and **meta** if you prefer the old wording.

## 2. Follow-up interviews (Evidence → Interviews)

Five chat-style interrogations open as the case moves on:

- Hoseok
- Jaehyun
- Yoongi
- Taehyung
- Mingyu

**How they work:**

1. You choose Seokjin's questions.
2. When the person lies, use **Present evidence** to pick something you've saved.
3. The right item breaks the lie. A wrong one gets a reaction.
4. After two wrong tries you get a pointer, and after three an exact one.
5. You can also **Press him** or **Let it go**.

**The reward.** Catching every lie adds a signed statement to Case Files. Each statement also counts as proof for one of Namjoon's requests. They are an extra route, never the only one.

| Interview | The lie | Statement counts for |
|---|---|---|
| Hoseok | “He never treated me badly” | His last evening (last contact) |
| Jaehyun | Didn't post the photo / wrote the caption | The cafeteria photo (who posted, who wrote it) |
| Yoongi | “Nobody ever got hurt” (July 2024) | Yoongi's part (what he supplied) |
| Taehyung | “Alone in my room” on the 10th | The night of February 10 |
| Mingyu | “Movie at Jimin's” on 15 Feb 2025 | Kim Sehyun (what ties Jimin to him) |

## 3. Phone puzzles (locked notes)

Each locked note has a password hint. **Forgot password?** shows up to two pointers.

| Note | Hint | Where the answer is |
|---|---|---|
| Jimin's “ecosystem” | same as the sea house wifi | his blue sticky-note photo from July 2024 |
| Taehyung's “to sehyun (unsent)” | the night it happened | 15 Feb 2025 (150225, or other date formats) |
| Sehyun's “list” | my bus | his “things i like about seoul” note |

Jimin's Hidden album is not locked, because the story has the lab open it.

## 4. Evidence board (Evidence → Board)

**The corkboard.** People appear as pinned photos as you meet them. Tap one person, then another, and pick the evidence that links them. If it's right, a red string appears and the connection is listed underneath. There are 13 possible connections, and the last two only appear once Seokjin's phone is in the case.

**The night of 10 February.** This is a timeline of 11 moments. Drag a saved item from the tray at the bottom onto a time, or tap a time to choose from your saved items. The late-game moments appear after the full extraction:

- the car;
- the man with a badge;
- the unsent draft.

## Editor (studio.html)

- **New tables.** **Interviews** and **Evidence board** are under Investigation, with field help for each.
- **Dialogue.** Dialogue has a `head` field.
- **Note locks.** The note `lock` field takes `help` pointers.

## Testing

- **Build and checks:** `node build.js --studio`, `solve`, `reader` (English and French), `audio` and `references` all pass. The reference check now also covers interviews and the board.
- **Both endings in the browser:** canon in English and alt in French. Every reply choice was tapped on the phone.
- **The suspicious answers:** all three of Namjoon's doubts come back before the final choice.
- **Interviews:** a full interview in headless Chrome at iPhone size, covering questions, wrong evidence, pointers, the right evidence and the statement unlocking.
- **Board:**
  - a string connected;
  - an item dragged onto a time with a mouse;
  - the same item placed by tapping the time.
- **Locked note:** pointers shown, password accepted.
- **French screens** checked.
- **Not verified:**
  - Dragging with a real finger on an iPhone. Tapping a time works everywhere as the fallback.
  - Safari itself.
