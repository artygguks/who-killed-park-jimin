# Trilingual audit · status

Branch `claude/trilingual-field-audit`, based on `main` at `36c4e81` and merged with ChatGPT's #203.

## Coverage

6,159 fields: 4,945 story fields and 1,214 interface strings. Every one was read in English, French and Spanish as the Reader shows it, author edits included, by Claude. Status per field: `FIELD-REGISTER.tsv`. Any later change to a text returns it to Pending.

Independent cross-review is **not complete**. 612 social fields were read by both of us. The rest need ChatGPT's second reading. Priority: the corrected fields, then interviews and documents.

What the register does not count: song titles and artists, media credits, account names and addresses (read, never translated), and lettering inside uploaded photographs.

## Main corrections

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

## Questions for Mae

1. Dance practice "at 7" is "7h" in her French, so morning. It is cancelled at 10:30 on the 11th, which fits 19h better. Which is it?
2. Shoes on the roof: the new picture shows them dropped, one on its side. The scene report says they were placed side by side, and that detail supports the staging.
3. Roof door: the new picture shows the roof and a staircase. The caption and Seokjin's notes point to the door with camera B above it.
4. Some of Jimin's and Hoseok's older photos no longer match their label: `p_tae_2023` is filed under Hannam-dong and shows the sea; `p_jeju_group` is timed 16:20 and shows dusk; `p_h_kids` is filed as a middle school courtyard at 16:02 and shows swings at night. Change the label, or the picture?
5. "first snow" is dated 20 January 2026. Seoul usually sees snow by early December. Keep it as Jimin's own joke, or move it?

## Changed dates

`ch6_sl2` ("got my fundraiser film back") moved from the evening of the fundraiser to 18 December, because film is not back from the lab the same night. `po6_sol1` said "jan / contact sheets" and was posted on 20 September; it now says "sept".
