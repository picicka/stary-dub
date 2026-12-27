#!/bin/sh
# Both shots recorded and joined into the game's intro: the road (19.9 s, fades to dark), the crack at dawn (13 s, fades in).
set -e
S=${S:-$HOME/.claude/skills/pixelcore}; cd "$(dirname "$0")"; export PX_PORT=${PX_PORT:-8586}
# the engine and the kits' rows are not in the repository: taken from the skill
[ -d engine ] || cp -R "$S/assets/engine" engine; [ -d rows ] || cp -R "$S/assets/rows" rows; mkdir -p clips
node $S/scripts/serve.mjs --port $PX_PORT --detach
node $S/scripts/record.mjs index.html --out clips/a.mp4 --seconds 19.9 --fps 30 --no-seam
node $S/scripts/record.mjs close.html --out clips/b.mp4 --seconds 13 --fps 30 --no-seam
ffmpeg -y -loglevel error -i clips/a.mp4 -i clips/b.mp4 -filter_complex \
  "[0:v]fade=t=out:st=19:d=0.9:color=0x0b1020[a];[1:v]fade=t=in:st=0:d=2.6:color=0x0b1020[b];[a][b]concat=n=2:v=1[v]" \
  -map "[v]" -c:v libx264 -crf 20 -preset slow -pix_fmt yuv420p -movflags +faststart -an ../../public/assets/intro/intro.mp4
ls -la ../../public/assets/intro/intro.mp4
node $S/scripts/serve.mjs --stop --port $PX_PORT
