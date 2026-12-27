#!/bin/zsh
# Listy z Gemini přes agent-browser: do otevřeného chatu pošle každý pokyn a obrázek uloží do shots/gemini/<jméno>.png.
#   scripts/gemini-list.sh <session> pokyn-mesta.txt:mesta pokyn-divy-1.txt:divy-1 …
# Role jednoho rodu: sed 's/ANIMAL/BADGER/' shots/gemini/pokyn-2-role.txt > /tmp/role.txt a pak /tmp/role.txt:role-khar.
S=$1; shift
count() { agent-browser --session $S eval '[...document.querySelectorAll("img")].filter(i=>i.naturalWidth>300).length' | tail -1 }
for job in "$@"; do
  file=${job%%:*}; kin=${job##*:}; [[ $file == */* ]] || file=shots/gemini/$file; before=$(count); ok=
  for try in 1 2; do
    agent-browser --session $S find role textbox fill "$(cat $file)" --name "Enter a prompt for Gemini" >/dev/null
    agent-browser --session $S press Enter >/dev/null
    for i in {1..18}; do sleep 10; [[ $(count) -gt $before ]] && { ok=1; break }; done
    [[ -n $ok ]] && break
    echo "$kin: pokus $try bez obrázku: $(agent-browser --session $S eval '([...document.querySelectorAll("model-response")].pop()?.innerText||"").replace(/\s+/g," ").slice(0,120)' | tail -1)"
  done
  [[ -z $ok ]] && continue
  sleep 3
  agent-browser --session $S eval '(()=>{const i=[...document.querySelectorAll("img")].filter(i=>i.naturalWidth>300).pop();const c=document.createElement("canvas");c.width=i.naturalWidth;c.height=i.naturalHeight;c.getContext("2d").drawImage(i,0,0);return c.toDataURL("image/png")})()' > /tmp/gem-$kin.txt
  node -e 'const fs=require("fs"),t=fs.readFileSync(process.argv[1],"utf8").trim().replace(/^"|"$/g,"");fs.writeFileSync(process.argv[2],Buffer.from(t.split(",")[1],"base64"))' /tmp/gem-$kin.txt shots/gemini/$kin.png
  echo "$kin: shots/gemini/$kin.png"
done
