#!/bin/sh
# Rychlé překreslení jen divů (pro ladění kresby); úplné sestavení dělá npm run art.
cd "$(dirname "$0")/.."
IDS="dam anthill honey burrow vault owlnest circle roots beacon icecave mazeroot mound scarecrow belfry amber machine"
L="f_m_site,h2_f_m_site"; for i in $IDS; do L="$L,f_m_$i,h2_f_m_$i,b_$i"; done
node ~/.claude/skills/pxl-pixel-art/bin/pxl.js build art/art.px.js --only "$L" 2>&1 | tail -8
node scripts/divy-sheet.mjs sheet art/out/sprites shots/divy/po.png
