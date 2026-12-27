#!/bin/zsh
# Složí srovnání z shots/gemini/srovnani.html do PNG: scripts/gemini-srovnani.sh rody role:sylv mesta divy-1 divy-2 portrety
python3 -m http.server 8765 --bind 127.0.0.1 >/dev/null 2>&1 & srv=$!; sleep 1
for job in "$@"; do
  typ=${job%%:*}; kin=; [[ $job == *:* ]] && kin=${job##*:}; out=shots/gemini/srovnani-$typ${kin:+-$kin}.png
  agent-browser --session srovnani open "http://127.0.0.1:8765/shots/gemini/srovnani.html?typ=$typ&kin=$kin" >/dev/null 2>&1; sleep 2
  [[ $(agent-browser --session srovnani get title) == hotovo ]] || { echo "$job: stránka se nesložila: $(agent-browser --session srovnani errors 2>&1 | tail -2)"; continue }
  agent-browser --session srovnani eval 'document.getElementById("c").toDataURL("image/png")' > /tmp/srov.txt
  node -e 'const fs=require("fs"),t=fs.readFileSync("/tmp/srov.txt","utf8").trim().replace(/^"|"$/g,"");fs.writeFileSync(process.argv[1],Buffer.from(t.split(",")[1],"base64"))' $out && echo $out
done
kill $srv; agent-browser --session srovnani close >/dev/null
