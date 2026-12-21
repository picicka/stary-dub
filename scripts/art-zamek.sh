#!/bin/sh
# Sestavení grafiky pod zámkem: když kreslí víc lidí (agentů) naráz, npm run art si nesmí přepisovat art/out a atlas pod rukama.
# Použití: sh scripts/art-zamek.sh   (místo npm run art)
cd "$(dirname "$0")/.."
LOCK=art/.build-lock
n=0
until mkdir "$LOCK" 2>/dev/null; do n=$((n + 1)); [ $n -gt 300 ] && { echo "zámek $LOCK drží někdo déle než 10 minut"; exit 1; }; sleep 2; done
trap 'rmdir "$LOCK"' EXIT
npm run art
