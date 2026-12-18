# Starý dub

Hexová tahová 4× strategie v pixel artu, která běží v prohlížeči. Lidé z kraje odešli a osm zvířecích rodů se pře o Starý dub uprostřed hvozdu. Originální hra s vlastními pravidly, rody i grafikou.

Hra vznikla 6. 12. 2026 odbočením ze Starého trůnu (repozitář `stary-trun`), který měl lidský i zvířecí svět. Tady zůstal jen zvířecí; pravidla mají stejné jádro, ale vlastní pravidla rodů a roční období platí vždy. Vnitřní id (`aur`, `warrior`, `aqueduct`…) zůstala ze Starého trůnu; jména a texty jsou zvířecí přímo v kódu a převodní tabulka id je v `TAHAK.md`.

## Co ve hře je

- Šest scénářů: ručně navržené Údolí Starého trůnu, Souostroví Sedmi větrů a Velká řeka (každý ve třech velikostech podle počtu národů), Souboj v průsmyku pro dva, Trůnní město (místo ruin stojí opevněné město staré říše; kdo ho dobude a udrží, vyhrává) a náhodná Neznámá země s volbou krajiny, velikosti a kódu mapy.
- Osm rodů (bobři, jezevci, vydry, lišky, vlci, křečci, medvědi, sovy), každý s vlastností, vlastním pravidlem, kterým hraje jinak, jednotkou a stavbou; ve hře 2–8 rodů, které vedou lidé nebo počítač, a krysí tlupy včetně krysích vorů.
- Roční období: na jaře rozvodněné řeky, na podzim sklizeň, v zimě led na pobřeží a méně jídla; medvědi celou zimu spí.
- Soupeři vedení počítačem mají šest povah (výbojný, stavitel, rozpínavý, učenec, vypočítavý, obránce); každý rod má svou.
- Hra až pro 8 hráčů u jednoho počítače: táhne se po řadě, mezi tahy mapu zakryje opona; volná místa vede počítač.
- Hra po síti bez herního serveru: jeden hráč otevře místnost, ostatní se připojí kódem nebo odkazem a prohlížeče se spojí napřímo (WebRTC). Hráč, kterému vypadne spojení, se vrátí na své místo; je-li zrovna na tahu, může hostitel jeho národ předat počítači, který ho vede až do návratu; hostitel může pokračovat i v uložené hře. Hráči, kteří se ve hře ještě nepotkali, táhnou zároveň; kdo se potká, od dalšího tahu se s tím druhým střídá (dá se vypnout). V místnosti si hráč může změnit jméno a potvrdit, že je připraven; spuštění zůstává na hostiteli. Hostitel může na volná místa přidat soupeře vedené počítačem a vybrat jim národ. Hráči si píšou v chatu a mohou na sebe zazvonit; kdo ukončil tah dřív než ostatní, může se k němu vrátit.
- Města s frontou výroby a koupí za zlato přímo ze seznamu staveb; hranice rostou za kulturu pole po poli a obdělává se každé zabrané pole.
- Dělníci s volbou vylepšení (farma, nebo trhová ves; pila, nebo vymýcení lesa), cesty a mosty, spojení měst, loviště na moři, plenění a opravy.
- 36 technologií v sedmi stupních a opakovatelná Správa říše; šestnáct tradic ve čtyřech větvích.
- Lodě a nalodění, povyšování jednotek, spojování stejných jednotek v šik a voj.
- Diplomacie: válka a mír, obchod se surovinami, spojenectví.
- Dvě cesty k vítězství: dobytí (většina cizích sídel držená 5 tahů), nebo nejvyšší skóre po posledním tahu.
- Projekt Starý dub: na konci výzkumu rod zasadí obří dub, jehož žaludy odpalují nepohyblivé praky přes celou mapu. Zásah bere sídlům obyvatele, malá sídla ničí a kraj zarůstá houštím; strom jde pokácet.
- Trojí havěť: krysáci z brlohů plení a útočí, veverky jen kradou žaludy u sídel – kdo veverku chytí, dostane její lup – a labutě, na kterých havěť připlouvá z moře, žerou jídlo ze břehu, dokud je někdo nezabije. Sovy loví hlodavce a jsou proti oběma o polovinu silnější.
- Česky, s návodem, encyklopedií (jednotky, stavby, výzkum, rody, pole, pravidla, klávesy), bublinovou nápovědou, automatickým ukládáním, zvuky a hudbou.

## Spuštění

Je potřeba Node.js 24 nebo novější.

```bash
npm install
npm run dev
```

Pak otevřete adresu, kterou Vite vypíše.

## Další příkazy

| Příkaz | Co dělá |
| --- | --- |
| `npm test` | testy pravidel hry |
| `npm run build` | kontrola typů a produkční build do `dist/` |
| `npm run art` | přegeneruje grafiku z `art/*.px.js` (vyžaduje nástroj pxl) |
| `node scripts/sim.mjs aur normal builder islands` | odehraje celou partii počítač proti počítači |
| `node scripts/balance.mjs 8` | hromadná simulace počítač proti počítači (zde 400 partií): jak si vedou rody, povahy soupeřů a startovní místa, čím hry končí |
| `node scripts/map.mjs islands` | textový náhled mapy |
| `node scripts/net.mjs http://localhost:5173 /tmp/net` | odehraje síťovou hru ve třech panelech prohlížeče (potřebuje běžící `npm run dev`; s dalším parametrem `peer` přes skutečné WebRTC) |
| `node scripts/simul.mjs http://localhost:5173 /tmp/simul` | odehraje síťovou hru se souběžnými tahy ve třech panelech prohlížeče (potřebuje běžící `npm run dev`) |

## Stavba

- `src/game/` – pravidla hry bez závislosti na vykreslování; jdou spustit i v Node.
- `src/net/` – hra po síti: `session.ts` je protokol (místnost, přeposílání příkazů, kontrola shody stavu, návrat po výpadku), `transport.ts` spojení přes PeerJS, `ice.ts` si od Workeru v `worker/turn.js` (Cloudflare, nastavení ve `wrangler.toml`) vyžádá dočasný přístup k TURN serveru pro sítě, které přímé spojení nepustí (adresa s `?net=relay` ho vynutí). Všichni hráči provádějí stejné příkazy nad stejným stavem v pořadí, které určuje hostitel; táhne-li víc hráčů zároveň a příkazy se sejdou, hráč si stav přepočítá v hostitelově pořadí. Při neshodě pošle hostitel svůj stav. Seznámení prohlížečů jde přes veřejný server PeerJS, hra sama už teče napřímo. Adresa s `?net=local` nahradí síť spojením mezi panely jednoho prohlížeče (na zkoušení).
- `src/view/MapScene.ts` – mapa v Phaseru 4.
- `src/ui/hud.ts` – rozhraní v HTML nad plátnem.
- `art/` – zdroje pixel artu, výstup je v `public/assets/`.

Složka `.claude/skills/` obsahuje pomocné návody z kolekce [awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) pod licencí Apache-2.0 (viz `LICENSE` a `NOTICE` tamtéž).

## MCP server pro vývoj

`scripts/mcp.mjs` zpřístupňuje pravidla hry přes protokol MCP, takže agent (například Claude Code) může hru přímo hrát a zkoušet bez jednorázových skriptů. Hráčům se tím nic nemění, do sestavené hry se nedostane.

Claude Code si server načte sám ze souboru `.mcp.json` v kořeni projektu (při prvním spuštění se zeptá na povolení). Nástroje:

- `new_game`, `save`, `load` – založení partie (rod podle id národa, obtížnost, mapa, semínko, počet národů) a její uložení do souboru;
- `state`, `city`, `unit`, `tile`, `map` – přehled partie (včetně toho, co čeká na rozhodnutí, čekajících povýšení, cen přezbrojení a koupě a polí bez vylepšení), podrobnosti města a jednotky včetně možností, pole s nabídkou prací a textová mapa;
- `command` – libovolný příkaz hry za hráče 0 (stejné příkazy jako rozhraní, viz `src/game/commands.ts`); ve výsledku jsou události, nové zprávy a okna, která by hra hráči otevřela (události, první setkání);
- `end_turn` – konec tahu, i mnohokrát za sebou a s počítačem místo hráče; dokud něco čeká na rozhodnutí, tah se neukončí (`force` to obejde);
- `screenshot` – snímek partie tak, jak ji vykreslí hra; potřebuje běžící `npm run dev`.

**Divák:** na adrese vývojového serveru s `?divak` (např. `http://localhost:5173/?divak`) hra ukazuje partii, kterou agent právě hraje, a přehrává jeho příkazy i tahy soupeřů s animací. Server ji po každém příkazu zapisuje do `.divak/partie.json` (mimo git); stačí tam i holá partie uložená nástrojem `save`, pohyby se pak odhadnou porovnáním s minulým stavem. Divák nic neovládá a svou uloženou hru v prohlížeči si nepřepíše.

### Diagnostika potíží od hráčů

V menu hry je okno **Diagnostika**: hráč v něm zapne ladicí záznam a stáhne balíček (`stary-dub-diagnostika-tahN.json`) s uloženou partií, záznamem, označením sestavení a nastavením zobrazení. Balíček načte nástroj `load` stejně jako běžnou uloženou hru; záznam z něj uloží vedle do souboru `.log.txt`. Partie pak pokračuje od tahu, kdy ji hráč stáhl, takže se chyba dá zopakovat a prozkoumat.
