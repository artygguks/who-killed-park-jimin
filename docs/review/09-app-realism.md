# 9. App realism report

**Standard:** a reader who uses an iPhone daily should not be pulled out of the fiction by how an app behaves. The forensic framing is allowed to show, and should: “Image not recovered”, “Partial backup”, limited extractions. Faking a real phone’s behaviour badly is not allowed.

| App | Verdict | Notes |
|---|---|---|
| **Lock screen and notifications** | Good | Lock screens carry story (Jimin’s last notifications, Yoongi’s “someone killed him” on Hoseok’s). Banners overlay the current app as on iOS. That is correct, and it is also why the browser spec fails (CR-05): the *test* should wait for or dismiss banners. |
| **Status-bar return (« ◀ Preuves »)** | Good | The iOS breadcrumb convention, used to return to Evidence. QA-UI-01 (control partly under the Island at 320 px) remains Codex’s. |
| **Messages** | Very good | Sequential delivery with typing; group threads with names; per-phone contact names (“jimin-ah 🐥”, “Hobi”, “Maman”); drafts that were never sent (`c_jh:draft`); a dead friend’s thread that people keep writing to (“i keep thinking i can tell you stuff”). |
| **Phone / Recents / Contacts** | Good, witness phones pending | Calls are directional with durations and missed states. Witness Recents are Codex’s #88; the 11 Feb calls to Jimin and the 13 Feb Jaehyun ↔ Dad call are specified in the handoff. |
| **Photos** | Good conceit, now stretched | Most images are “Image not recovered” cards with EXIF-style rows and an examiner’s description. That is honest forensics, and it reads well (screenshot checked: “Two fourteen-year-olds laughing on a balcony at night”). But **95 assets are unresolved**, and a camera roll that is mostly placeholders stops feeling like a phone. Prioritise replacing photos on the four phones read first (Jimin, Hoseok, Taehyung, Sehyun). Generated document cards (orders, screenshots, plans) render in-engine and look right. |
| **Photo viewer** | Good | “Save to Evidence” is hit-testable at 320, 375 and 390 px on main. The overlap I suspected earlier does not reproduce (CR-25, closed). |
| **Notes** | Good after #102 | Teen notes in lowercase, crossed-out drafts (`~~Jimin was perfect.~~`), pinned notes, locked notes with riddles. In French the list preview was English until #102. |
| **Calendar** | One engine bug | Multi-day events show “19:00 – 11:00” on their first day (CR-13). iOS shows “from 19:00” on the first day, “until 11:00” on the last, and “All-day” in between. Affects Jimin’s “🌊 the 20th” and the witnesses’ sea house. |
| **Safari** | Good | Recent searches tell character (“can police see deleted instagram posts”); dated news pages; a corrections page; school notices. The AO3 pages are English on purpose. |
| **Mail** | Good | Institutional voices are distinct (school desk, counsellor auto-reply, contractor, HR). |
| **Voice Memos / recordings** | Good, and within constraints | Silent recordings with timed subtitles. No restored or synthetic audio. Namjoon’s spoken interview stays Korean. Transcript reading counts as hearing. |
| **Instagram / X** (personal phones only) | Good | Social clocks are respected: no post after a phone’s snapshot. No social apps on Seokjin’s two phones or Namjoon’s; Reddit on the police phone is the approved exception. |
| **Reddit** | Good | Public knowledge, rumour and correction in one place, with dated sources. The 2025 versus 2026 camera confusion is corrected in-thread. #102 aligns a quote and a duration. #93 (ChatGPT) polishes French in Reddit; I didn’t review it line by line. |
| **Spotify** | Good | Playlists with owner descriptions; snapshot and ownership gates tested in `test/spotify.js`. |
| **App icons** | Rights risk | Real Instagram, X, Spotify and Reddit marks and Apple-style system icons ship in `media/`. The author approved this (#64); I’m recording the trademark risk, not acting on it (CR-23). |
| **Photos’ licensing** | Good | Real photographs are Wikimedia Commons CC images with per-asset credits in Settings → Media credits (46 entries). |

## Realism issues in content, not code

- **A 3 a.m. interview** of a 17-year-old (CR-14) is the one thing a Korean reader with any police-procedure awareness will stop at.
- **Jaehyun’s father in the interview room** and **Mingyu asking for his father** now have set-up on their own phones (#101). That is how a real minor’s police contact goes.
- **Case Files dates** follow the case clock (“testimony filed at the actual case minute”). That is the right call for consistency, and it is the cause of the 02:55. Fix the clock anchor, not the principle.
