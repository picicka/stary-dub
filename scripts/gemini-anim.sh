#!/bin/zsh
# Listy animací jednotek z Gemini: pro každý rod a roli jeden list 4 × 2, jehož buňky odpovídají snímkům hry
# (stoj, chůze 1 a 2, nápřah, výpad, dva výjevy, mrknutí – viz scripts/gemini-atlas.mjs). Ukládá shots/gemini/anim-<rod>-<jednotka>.png;
# hotové listy přeskakuje, takže po přerušení stačí pustit znovu.
#   scripts/gemini-anim.sh <session> sylv [aur …]
S=$1; shift
typeset -A ANIMAL=(aur BEAVER khar BADGER thal OTTER sylv FOX tark WOLF zahi HAMSTER morv BEAR lume OWL)
ROLES=(
  "scout|scout (light pack, no weapon)|sniffs the ground, nose down|lifts the head and looks far ahead|rears back, startled|snaps forward with a bite"
  "warrior|warrior (dagger held in the teeth)|shakes its fur|scratches behind the ear with a hind leg|crouches back in anticipation|lunges forward, head and dagger thrust out"
  "spearman|spear carrier (wooden spikes strapped along the back)|shakes its fur|braces low with the spikes raised|lowers the body and braces|thrusts forward with the spikes"
  "archer|archer (sitting on its haunches, bow in the front paws)|checks the bowstring|looks up at the sky|draws the bow fully back|releases the arrow, bow arm stretched forward"
  "swordsman|heavy fighter (iron helmet and chest plate)|adjusts the helmet with a paw|stamps the ground|rears back for a heavy blow|slams forward with the full weight of the armour"
  "horseman|fast raider (no armour, built for speed)|paws the ground impatiently|looks back over the shoulder|coils back ready to spring|full stretched leap forward"
  "settler|settler (bundle and a small sapling on the back)|puts the bundle down and rests|looks around for a place to settle|lifts the sapling|plants the sapling into the ground"
  "worker|worker (small shovel and a basket)|wipes its brow|carries the full basket|raises the shovel|drives the shovel into the ground"
)
jobs=()
for kin in "$@"; do for r in $ROLES; do
  parts=("${(@s:|:)r}"); out=anim-$kin-$parts[1]; [[ -f shots/gemini/$out.png ]] && continue
  cat > /tmp/gem-$out.txt <<TXT
Same pixel art style, palette and rules as the previous sheets (chunky low-resolution pixel art, 1-pixel #1a1426 outline, strict side view facing right, flat #FF00FF background, no text, no ground, no shadows).
One image, 4 columns × 2 rows, eight equal cells. Every cell shows the same $ANIMAL[$kin] $parts[2], exactly as it looks in your earlier sheet of $ANIMAL[$kin] roles: identical size, proportions, colours, gear and yellow cloth in every cell, standing at exactly the same position in each cell with the feet on the same baseline. These are animation frames of one game unit, so only the pose changes.
1. standing still, neutral pose
2. walk frame A: one pair of legs forward
3. walk frame B: the opposite pair of legs forward
4. action wind-up: $parts[5]
5. action strike: $parts[6]
6. idle gesture: $parts[3]
7. idle gesture: $parts[4]
8. standing still exactly as in cell 1, but with the eyes closed (a blink)
TXT
  jobs+=(/tmp/gem-$out.txt:$out)
done; done
(( $#jobs )) && exec scripts/gemini-list.sh $S $jobs
echo "nic k vygenerování"
