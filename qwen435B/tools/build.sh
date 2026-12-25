#!/bin/sh
# Assemble the single-file deliverable from src/ parts (alphabetical order).
set -e
cd "$(dirname "$0")/.."
cat src/00_head.html src/10_core.js src/20_audio.js src/30_sprites.js \
    src/40_world.js src/50_player.js src/60_waves.js src/70_dialogue.js \
    src/80_boss.js src/90_main.js src/99_tail.html > index.html
echo "built index.html ($(wc -c < index.html) bytes)"