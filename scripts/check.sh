#!/usr/bin/env bash
# Build the game from source and run every check. Used by CI before any deploy.
set -euo pipefail
cd "$(dirname "$0")/.."
if [[ "${GITHUB_ACTIONS:-}" == "true" ]] && ! command -v ffmpeg >/dev/null 2>&1; then
  sudo apt-get update
  sudo apt-get install -y --no-install-recommends ffmpeg
fi
node build.js --studio
node test/references.js
node test/solve.js
node test/reader.js
node test/spotify.js
node test/audio.js
node test/reference-audio.js
node test/chronology.js
node test/save-state.js
node test/restart-dialog.js
node test/opening-report.js
node test/contextual-feedback.js
node test/interview-entry.js
node test/interview-choices.js
node test/edition-continuity.js
node test/yoongi-arc.js
touch .nojekyll
python3 prepare-player.py   # reader release in _site/, runs validate-progression.cjs and validate-pacing.cjs
node test/reddit.js         # public sources, gates and Writer field stripping
node test/spoilers.js       # spoiler regressions on the release build (needs _site/index.html)
python3 prepare-writer.py   # private Writer in writer-preview/ (never deployed)
echo "All checks passed."
