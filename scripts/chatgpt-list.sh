#!/bin/zsh
# Listy z ChatGPT přes agent-browser: do otevřeného chatu (aktivní záložka) pošle každý pokyn a obrázek uloží do shots/chatgpt/<jméno>.png.
#   scripts/chatgpt-list.sh <session> pokyn-mesta.txt:mesta …      (pokyny bez cesty se berou z shots/chatgpt)
# Hotové obrázky přeskakuje; když ChatGPT ohlásí vyčerpaný limit, skončí.
S=$1; shift
count() { agent-browser --session $S eval '[...document.querySelectorAll("img")].filter(i=>i.naturalWidth>1000).length' | tail -1 }
last() { agent-browser --session $S eval '([...document.querySelectorAll("[data-message-author-role=assistant]")].pop()?.innerText||"").replace(/\s+/g," ").slice(0,200)' | tail -1 }
for job in "$@"; do
  file=${job%%:*}; out=${job##*:}; [[ $file == */* ]] || file=shots/chatgpt/$file
  [[ -f shots/chatgpt/$out.png ]] && continue
  before=$(count); ok=
  agent-browser --session $S find role textbox fill "$(cat $file)" --name "Zeptat se ChatGPT" >/dev/null
  agent-browser --session $S press Enter >/dev/null
  for i in {1..40}; do sleep 10; [[ $(count) -gt $before ]] && { ok=1; break }; done
  if [[ -z $ok ]]; then
    msg=$(last); echo "$out: bez obrázku: $msg"
    [[ $msg == *(imit|omezen|tarif|pgrade)* ]] && { echo "limit vyčerpán, končím"; exit 2 }
    continue
  fi
  sleep 25 # obrázek se dokresluje postupně
  agent-browser --session $S eval '(()=>{const i=[...document.querySelectorAll("img")].filter(i=>i.naturalWidth>1000).pop();const c=document.createElement("canvas");c.width=i.naturalWidth;c.height=i.naturalHeight;c.getContext("2d").drawImage(i,0,0);return c.toDataURL("image/png")})()' > /tmp/cg-$out.txt
  node -e 'const fs=require("fs"),t=fs.readFileSync(process.argv[1],"utf8").trim().replace(/^"|"$/g,"");if(!t.startsWith("data:"))process.exit(1);fs.writeFileSync(process.argv[2],Buffer.from(t.split(",")[1],"base64"))' /tmp/cg-$out.txt shots/chatgpt/$out.png && echo "$out: shots/chatgpt/$out.png" || echo "$out: obrázek se nepodařilo uložit: $(head -c 200 /tmp/cg-$out.txt)"
done
