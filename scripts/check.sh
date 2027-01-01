#!/usr/bin/env bash
# Build the game from source and run every check. Used by CI before any deploy.
set -euo pipefail
cd "$(dirname "$0")/.."
node build.js --studio
node test/references.js
node test/media-integrity.js      # every picture, video and sound a record points to exists and is readable
node test/hd-photos.js
node test/photo-review.js
node test/profile-avatars.js
node test/solve.js
node test/reader.js
# Separate editorial source-snapshot validation from normal Writer publishing.
if [[ "${WKPJ_STRICT_LOCALIZATION:-0}" == 1 ]]; then
  node scripts/check-localization-review.cjs --complete-conversations
  node scripts/check-social-localization.cjs
  node scripts/check-record-localization.cjs
  node test/trilingual.js
fi
node test/spotify.js
node test/writer-merge.js         # Writer publishing: field merge, real conflicts kept, old drafts
node test/audio.js
node test/chronology.js
node test/save-state.js
node test/restart-dialog.js
node test/opening-report.js
node test/contextual-feedback.js
node test/interview-entry.js
node test/interview-choices.js
node test/dialogue-branches.js    # every exhibit, tone, clarification, break, refusal and reopening; replies match their choice
node test/edition-continuity.js
node test/yoongi-arc.js
node test/investigation-flow.js   # one active lead, flagged clues inert, sourced knowledge, fictional clocks
node test/continuity.js           # case clock independent of the device, prompt order, office hours, mirrored records
touch .nojekyll
python3 prepare-player.py   # reader release in _site/, runs validate-progression.cjs and validate-pacing.cjs
node test/reddit.js         # public sources, gates and Writer field stripping
node test/spoilers.js       # spoiler regressions on the release build (needs _site/index.html)
node test/lore.js           # supporting lore: chronology, gates and endings (audit, 12 Dec)
python3 prepare-writer.py   # private Writer in writer-preview/ (never deployed)
node test/silent-recordings.js
node test/release-languages.js
echo "All checks passed."
