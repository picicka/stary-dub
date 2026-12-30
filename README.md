<p align="center">
  <img src="public/og.png" alt="Starý dub – hexová tahová strategie v prohlížeči" width="100%">
</p>

<h1 align="center">Starý dub</h1>

<p align="center">
  <b>Lidé z kraje odešli. Osm zvířecích rodů se pře o hvozd – a o strom, jehož žaludy dostřelí kamkoli.</b>
</p>

<p align="center">
  <a href="https://picicka.github.io/stary-dub/"><b>▶ Hrát v prohlížeči</b></a>
</p>

Starý dub je hexová tahová strategie, která běží celá v prohlížeči: bez instalace, bez účtu, bez serveru. Zakládáš sídla, obděláváš pole, zkoumáš, obchoduješ, válčíš – jen místo králů a legií vedeš bobry, lišky nebo sovy. Hra je česky, s vlastními pravidly, kresbou i hudbou.

![Liščí kraj v létě: sídla, divy hvozdu a hlídky na stezce](docs/readme/mapa.jpg)

## Proč si zahrát

- **Osm rodů, osm způsobů hry.** Bobři stavějí hráze, jezevci se přesouvají chodbami pod zemí, vydry plavou bez voru, lišky v lese nejsou vidět, vlci sílí ve smečce, křečkům nesou úroky zásoby, medvědi jsou obři, kteří prospí zimu, a sovy létají. Každý rod má vlastnost, vlastní pravidlo, jednotku, stavbu i vlastní jména pro všechno, co staví.
- **Rok, který se počítá.** Na jaře se rozvodní řeky, léto je čas tažení, na podzim se sklízí a v zimě zamrzá pobřeží a dochází jídlo. Každý rod prožívá rok po svém.
- **Projekt Starý dub.** Na konci výzkumu zasadíš sazenici a krmíš ji vědou. Až dospěje, žaludové praky dostřelí přes celou mapu: zásah bere sídlům obyvatele, malá sídla ničí a kraj zarůstá houštím. Sazenice je tajemství – a kdo se o ní dozví, přijde ji pokácet.
- **Šestnáct divů hvozdu.** Každý smí na světě stát jen jednou a stojí na vlastním poli mapy. Je to závod: kdo dostaví první, má div.
- **Soupeři s povahou.** Výbojný, stavitel, rozpínavý, učenec, vypočítavý, obránce – každý rod vedený počítačem hraje podle své povahy, na čtyřech obtížnostech.
- **Živý hvozd.** Krysí tlupy plení z brlohů a připlouvají na labutích, veverky kradou žaludy a svobodné kmeny drobných zvířat si můžeš naklonit, nebo podrobit.
- **Hra pro víc lidí.** Až osm hráčů u jednoho počítače, nebo po síti: jeden otevře místnost, ostatní se připojí kódem či odkazem a prohlížeče se spojí napřímo. Kdo se ještě nepotkal, táhne zároveň s ostatními; komu vypadne spojení, vrátí se na své místo.

## Jak to vypadá

Mapu si můžeš naklonit a otáčet jako leporelo – s figurkami, které stojí, a stíny od lampy:

![Pohled Leporelo: nakloněná mapa se stojícími figurkami](docs/readme/leporelo.jpg)

| Sídlo a jeho výroba | Strom technologií |
| --- | --- |
| ![Okno sídla s frontou výroby a obdělávanými poli](docs/readme/sidlo.jpg) | ![Strom technologií s heurékami](docs/readme/vyzkum.jpg) |

Malovaná kresba všech rodů s pohybem (chůze, útok, návrat i pád) je výchozí; v Nastavení jde přepnout na čtyřnásobnou jemnost nebo na původní pixel art.

## Co všechno ve hře je

- Šest scénářů: Údolí Starého dubu, Souostroví Sedmi větrů, Velká řeka, Souboj v průsmyku pro dva, Dubová tvrz a náhodná Neznámá země. K tomu výuka o 19 lekcích, která tě provede od prvního sídla po první boj.
- Sídla s frontou výroby a koupí za žaludy, hranice rostoucí za kulturu, hrabáči, stezky, mosty a obchodní stezky mezi sídly.
- Strom výzkumu s heurékami, šestnáct tradic ve čtyřech větvích, pět věků.
- Boj se střelci, obléhacími stroji a palisádami, lodě, povyšování jednotek a jejich spojování v šik a voj.
- Diplomacie: válka a mír, směna surovin, spojenectví.
- Vítězství dobytím – třeba i rozstřílením žaludy Starého dubu –, nebo nejvyšším skóre po posledním tahu. Hra má čtyři délky od 100 do 300 tahů.
- Encyklopedie přímo ve hře (klávesa K), bublinová nápověda, rádce, automatické ukládání do prohlížeče i ukládání do souboru.
- Ovládání myší, klávesnicí i prstem na tabletu.

![Encyklopedie: rody a jejich pravidla](docs/readme/rody.jpg)

## Chci vědět víc

| Soubor | Co v něm je |
| --- | --- |
| [TAHAK.md](TAHAK.md) | Jádro pravidel na pár stránkách: sídla, boj, roční období, pravidla rodů, cesty k vítězství a slovník vnitřních id. |
| [ZVIRATA.md](ZVIRATA.md) | Návrh zvířecího světa: příběh, rody a proč hrají tak, jak hrají. |
| [ROADMAP.md](ROADMAP.md) | Co se chystá, co zbývá doladit a co ještě nikdo nevyzkoušel. |
| [NAPADY.md](NAPADY.md) | Deník vývoje: nápady, zamítnuté varianty a výsledky měření vyváženosti. |
| [civ6-inspirace.md](civ6-inspirace.md) | Přehled mechanik Civilization VI a poučení z nich pro návrh vlastní hry. |

Úplné znění pravidel je v encyklopedii ve hře.

## Pro vývojáře

Je potřeba Node.js 24 nebo novější.

```bash
npm install
npm run dev
```

Hra pak běží na `http://localhost:5173`. Každý push do větve `main` po zelených testech nasadí hru na GitHub Pages.

| Příkaz | Co dělá |
| --- | --- |
| `npm test` | testy pravidel hry |
| `npm run build` | kontrola typů a produkční build do `dist/` |
| `npm run galerie` | galerie grafiky a animací do `shots/galerie.html` |
| `npm run art` | přegeneruje původní pixel art z `art/*.px.js` (vyžaduje nástroj pxl) |
| `node scripts/sim.mjs aur normal builder islands` | odehraje celou partii počítač proti počítači |
| `node scripts/balance.mjs 3 --label "popis"` | hromadná simulace počítač proti počítači; běh se uloží do `mereni.db` |
| `node scripts/mereni.mjs srovnej A B` | porovná dva uložené běhy (další dotazy v hlavičce skriptu) |
| `node scripts/map.mjs islands` | textový náhled mapy |
| `node scripts/readme-shots.mjs` | přefotí obrázky v tomto README (potřebuje běžící `npm run dev`) |

Další skripty ve `scripts/` zkoušejí hru v prohlížeči (síťová hra, souběžné tahy, hra u jednoho počítače, rozhraní); použití má každý v hlavičce.

### Stavba

- `src/game/` – pravidla hry bez závislosti na vykreslování; jdou spustit i v Node.
- `src/net/` – hra po síti přes PeerJS (WebRTC). Všichni hráči provádějí stejné příkazy nad stejným stavem v pořadí, které určuje hostitel; při neshodě pošle hostitel svůj stav. Pro sítě, které přímé spojení nepustí, vydává dočasný přístup k TURN serveru Worker ve `worker/` (Cloudflare, `wrangler.toml`). Adresa s `?net=local` nahradí síť spojením mezi panely jednoho prohlížeče.
- `src/view/` – mapa v Phaseru 4, animace jednotek z kostí, pohled Leporelo.
- `src/ui/` – rozhraní v HTML nad plátnem.
- `art/` – zdroje pixel artu, výstup je v `public/assets/`.

Vnitřní id (`aur`, `warrior`, `aqueduct`…) pocházejí ze Starého trůnu, ze kterého hra 6. 12. 2026 odbočila; převodní tabulka je v [TAHAK.md](TAHAK.md).

### MCP server: hru může hrát agent

`scripts/mcp.mjs` zpřístupňuje pravidla hry přes protokol MCP, takže agent (například Claude Code) může hru přímo hrát a zkoušet. Claude Code si server načte ze souboru `.mcp.json` v kořeni projektu. Do sestavené hry se nedostane.

- `new_game`, `save`, `load` – založení partie a její uložení do souboru;
- `state`, `city`, `unit`, `tile`, `map` – přehled partie, podrobnosti sídla, jednotky a pole, textová mapa;
- `command` – libovolný příkaz hry (stejné příkazy jako rozhraní, viz `src/game/commands.ts`);
- `end_turn` – konec tahu, i mnohokrát za sebou a s počítačem místo hráče;
- `screenshot` – snímek partie tak, jak ji vykreslí hra.

Na adrese vývojového serveru s `?divak` hra ukazuje partii, kterou agent právě hraje, a přehrává jeho příkazy i tahy soupeřů s animací.

### Diagnostika potíží od hráčů

V menu hry je okno **Diagnostika**: hráč v něm stáhne balíček s uloženou partií, ladicím záznamem, označením sestavení a nastavením zobrazení. Balíček načte nástroj `load` stejně jako běžnou uloženou hru, takže se chyba dá zopakovat od tahu, kdy ji hráč stáhl.

### Převzaté části

Složka `.claude/skills/` obsahuje pomocné návody z kolekce [awesome-gamedev-agent-skills](https://github.com/gamedev-skills/awesome-gamedev-agent-skills) pod licencí Apache-2.0 (viz `LICENSE` a `NOTICE` tamtéž).
