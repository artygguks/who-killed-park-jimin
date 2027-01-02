# Trilingual audit · status

Branch `claude/trilingual-field-audit`, based on `main` at `36c4e81` and merged with ChatGPT's #203 up to `7899cb0`.

## Coverage

6,160 fields: 4,945 story fields and 1,215 interface strings. Each was read twice in English, French and Spanish, as the Reader shows it, by two different readers, and every later correction was read again. Claude did the first reading. The second was done by ChatGPT for 2,885 fields and by separate Claude readers for 3,275. ChatGPT has not approved the release. Details per field: `FIELD-REGISTER.tsv`. Findings and decisions: `SECOND-READING.md`.

A changed text returns to Pending by itself.

Not counted as fields: song titles and artists, media credits, account names, addresses, file names, and lettering inside uploaded photographs. A crawl (`test/browser/language-crawl.spec.js`) finishes the game and then opens every app and presses every control on every phone. It also returns each visible string no field accounts for. Those lists were read, and they led to the interface fixes below.

## Main corrections

- Evidence → Compare showed whole documents in English in the French and Spanish games. Calendar times, message previews ("You:"), document labels in chats, recovered photos and one placeholder had the same problem.
- Changing a post's date or author in the Writer used to drop its translations. They now stay.
- 191 uploads were described only as "Instagram photo", and 16 more by one word. Each has a real description in three languages, checked against the picture by another reader.

- A last-step hint said "the other two" when three suspects were meant. A player following it would have been stuck. Fixed in three languages.
- The epilogue and the ending disagreed about where Seokjin's phone, badge, gun and letter were left.
- Documents and the people quoting them now use the same words: the school's letter, the roof notice, the Bamboo posts, the budget article, the 2025 article, the footage article.
- Places and events have one name per language (Hall A, Building C, the winter fundraiser, the sea house).
- Story text was renaming interface labels: Safari's History read "Histoire" / "Historia", and the bullying site's Report read "Rapport" / "Informe". Labels now keep their own translation.
- The evidence board addressed the player as "vous" while the rest of the game says "tu".
- Document headers ("Taken by Det. Kim S.", "NOT FOR CIRCULATION") and CCTV camera names were in English in Spanish. They are translated and editable in the Writer.
- 38 photo descriptions described pictures Mae has since replaced. Each now describes her picture. A new upload in the Writer starts with a fresh label and no longer inherits the old description. No photograph was touched.
- About fifty Spanish lines moved from Latin American usage to Spain usage.
- Typing "nadie", "personne" or "suicidio" in the final question now gets the specific reply, as "suicide" does in English.

## Author's own French

Left in place. 30 display corrections from #203 and one place name sit on top of older French lines through `native-review.json`. Each switches off by itself if the line is edited in the Writer.

## Mae's answers (2 January)

- **Shoes on the roof.** The text follows her picture: black high-tops side by side at the foot of the wall, laces undone. The incident report used to say "placed", and the photo description said the laces were tied and showed a marker.
- **Roof door.** Caption and description follow her picture: the roof, the access door and the outside staircase. Camera B stays in Seokjin's notes and in his daylight photo of the door, where it is visible.
- **Every described picture on the phones** was compared with its description. Two more were wrong and are fixed (`p_sj_s1`, `p_jae_filmcase`). Eight gallery uploads now have a real description.
- **First snow** stays on 20 January.
- **Dance practice.** She had no preference. Set to 19h in French, because Hoseok's practice photo is from 19:40 on the day in question.

- **Man on the roof stairs.** He is a police officer, and the description says so.
- **Three older photos.** Places follow the pictures: "By the sea" (`p_tae_2023`, and the same photo on Taehyung's phone, `p_t_2023`) and "Seoul, playground" (`p_h_kids`). No date or time changed. `p_jeju_group` already had the right place.

## Changed dates

`ch6_sl2` ("got my fundraiser film back") moved from the evening of the fundraiser to 18 December, because film is not back from the lab the same night. `po6_sol1` said "jan / contact sheets" and was posted on 20 September; it now says "sept".
