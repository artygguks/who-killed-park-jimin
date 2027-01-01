# Writer publishing

- **Merge.** `writer-merge.js` compares the draft's starting version, the draft and today's GitHub record field by field. A field changed on one side is merged. Messages and other entries are matched by `id`; lists without ids are merged by position only when neither side added or removed an entry.
- **Real conflicts.** The same field changed differently on both sides stays a draft. The publishing card shows both versions with *Keep mine* and *Use GitHub's*. All other fields of that record are still published.
- **Old drafts and backups.** When the starting version is unknown, it is worked out from the published history. A draft value that is only an older published one is asked about, never published silently.
- **Nothing is lost.** Drafts are removed only after GitHub accepts the commit. The last ten sets of drafts are also kept automatically (*Bring back earlier drafts*).
- **Pictures.** Originals up to 2 MB are kept as they are, without location data. Every picture must exist on GitHub before the branch moves.
- **Live status.** The Writer reads `version.json` on the public Reader and loads the new pictures from it. "Saved on GitHub" and "Live" are separate states.
- **Both sites.** After each Reader deployment, `pages.yml` merges the published commit into `chatgpt/private-writer-hosting`, which Render deploys. `test/media-integrity.js` stops a build with a missing or cut-off file.
- **Translations.** New English text without a translation is shown in English and reported as a warning. It no longer blocks the whole save. `WKPJ_STRICT_LOCALIZATION=1` still refuses it.
- **Portraits.** `characters.portrait` is the official case-file portrait. `characters.avatar`, contacts and profiles are the pictures inside the phones.
