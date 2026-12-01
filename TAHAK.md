# Tahák pro hraní Starého trůnu

Výtah z encyklopedie a nápovědy hry (lidský svět) pro toho, kdo hraje přes MCP nebo ladí počítačové hráče. Úplné znění vypíše `node scripts/pedia-dump.mjs folk sylv` (potřebuje běžící `npm run dev`); čísla tady jsou opsaná odtud 1. 12. 2026 a při změně pravidel zastarají. Co se při hraní osvědčilo a co ne, je v `NAPADY.md`.

## Před první partií

Přečíst celé: záložku Pravidla v encyklopedii a nápovědu (klávesa H). Agent to při prvních dvou partiích neudělal a na většinu pravidel níže přišel až vlastními ztrátami.

## Cesty k vítězství

- **Dobytí:** držet své sídelní město a většinu cizích sídelních měst po 5 tahů.
- **Sluneční chrám:** div za 800 výroby (technologie Sluneční kalendář, vyžaduje Astronomii a Architekturu), nejde koupit; kdo ho dostaví a udrží jeho město 15 tahů, vyhrál. Kdo město dobude, přebírá chrám i odpočet.
- **Skóre** po posledním tahu.

## Město

- Obyvatel sní 2 jídla; dva obyvatelé dávají 1 vědu. Bez akvaduktu město neporoste přes 6 obyvatel, bez kanalizace přes 12.
- Hranice rostou za kulturu města po jednom poli, nejdál 3 pole; první pole stojí 8 kultury, každé další o 2 víc.
- Rozestavěnou položku lze dokoupit (zbytek výroby × 2,6), Sluneční chrám ne.
- Údržba: některé stavby 1–2 zlata za tah; vojenská jednotka nad limit 3 + 2 za město stojí 1 zlato. Prázdná pokladna brzdí výzkum.
- Město má 200 životů, opravuje si 10 za tah a jednou za tah střílí do 2 polí. Hradby a bašty přidají po 100 bodech, které berou rány místo obránců: od pěchoty jen 20 % (s beranidlem u města plnou), od střelců 50 %, od strojů plnou. Když u města stojí aspoň 3 nepřátelské jednotky, neopravuje se.
- Dobyté město: obráncům zbude čtvrtina životů, hradby zůstanou pobořené, zhruba polovina staveb se poškodí (oprava za 35 % ceny).

## Pole a suroviny

- Farma +1 jídlo (4 tahy), důl +1 výroba (5), ohrada +1 jídlo a +1 výroba (4), pila +1 výroba (4), trhová ves +1 zlato (5), cesta 2–3 tahy. Rozdělaná práce na poli zůstává.
- Koně a železo jsou strategické: každý vylepšený zdroj uživí 2 jednotky (jezdec, rytíř; šermíř, zbrojnoš). Chybějící surovinu lze koupit v diplomacii.
- Pahorkatina a les: krok stojí 2 body pohybu, obránce má +25 %. Přechod řeky stojí bod navíc.

## Boj

- Na poli smí stát jedna vojenská a jedna civilní jednotka.
- Zblízka ztrácejí obě strany, střelci odvetu nedostanou.
- Opevnění +25 % k obraně; platí hned jen tehdy, když jednotka v tahu neútočila a zbyl jí pohyb.
- Útok přes řeku −20 %. Zraněná jednotka ztrácí nejvýš 35 % síly.
- **Střelci na dvě pole nevidí přes les, pahorkatinu ani hory**; z pahorkatiny se střílí přes les. Dostřel 3 střílí přes překážky.
- **Obléhací stroje nestřílejí v tahu, kdy se přesunuly.** Proti městům mají trojnásobný účinek, proti jednotkám poloviční; zblízka padnou jednou ranou.
- Beranidlo samo neútočí; stojí-li u města, má pěchota při útoku na město +50 % a jednotky u města +50 % obrany.
- Po Válečnictví: útočník +10 % za každou další vlastní jednotku pro boj zblízka u cíle, obránce +10 % za každou svou jednotku vedle sebe.
- Těžká pěchota (šermíř, sekerník, zbrojnoš) +25 % proti kopiníkům; kopiníci +50 % proti jízdě; jízda +25 % proti střelcům a strojům.
- **Šik a voj:** dvě stejné jednotky vedle sebe se spojí v šik (+50 % síly, Válečnictví), tři ve voj (+90 %, Zbrojířství). Životy se zprůměrují, zůstává jich nejvýš 100; spojení stojí celý pohyb a rozdělit jde jen na vlastním území. Spojená jednotka padá celá.
- Léčení: jednotka, která se celý tah nehýbe, se léčí, nejrychleji ve městě; na území nepřítele jen o 5 za tah.
- Povýšení při 10, 25 a 45 zkušenostech stojí 1 bod pohybu a vyléčí 25 životů: Výcvik (+15 % útok), Zocelení (+20 % obrana), Ranhojič (+10 léčení), Pochodník (+1 pohyb).
- Národní jednotky nestárnou – s každým věkem sílí.

## Jednotky (cena výroby · síla · pohyb)

| Jednotka | Cena | Síla | Pohyb | Technologie | Poznámka |
|---|---|---|---|---|---|
| Válečník | 28 | 8 | 2 | – | → kopiník, šermíř |
| Kopiník | 42 | 11 | 2 | Bronz | +50 % proti jízdě |
| Šermíř | 56 | 15 | 2 | Železo | železo |
| Zbrojnoš | 84 | 20 | 2 | Ocel | železo |
| Lučištník | 40 | 5, střelba 8 | 2 | Lukostřelba | → kušník |
| Kušník | 68 | 8, střelba 13 | 2 | Zbrojířství | |
| Jezdec | 58 | 12 | 4 | Jezdectví | koně |
| Rytíř | 88 | 21 | 4 | Rytířství | koně |
| Katapult | 72 | 4, střelba 9 | 2 | Matematika | → trebuchet |
| Trebuchet | 98 | 5, střelba 13 na 3 pole | 2 | Obléhání | |
| Beranidlo | 40 | 4 | 2 | Bronz | |

Národní obdoby: Lovec (Sylvané, střelba 9, pohyb 3), Sekerník (Kharové, síla 16, bez železa), Nájezdník (Tarkové, 13), Chrámová stráž (Lumenové), Hoplít (Thalassové), Válečný vůz (Aurané), Velbloudí střelec (Zahirové), Balista (Morvané, dostřel 3).

## Stavby, které stojí za zapamatování

- Kasárna (Válečnictví): nové jednotky jsou veteráni, +15 % síly. Zbrojnice (Zbrojířství): nové jednotky začínají s 10 zkušenostmi, tedy s prvním povýšením.
- Karavanseraj: o jednu obchodní cestu víc. Cechovní dům: +2 výroba a +1 za každé 4 obyvatele.
- Věda: knihovna +3, akademie +3 a +15 %, univerzita +5, observatoř +3 (+3 na pahorkatině nebo u hor).

## Věky a odměny

- Věky podle počtu technologií: bronzový 6, železný 12, klasický 18, rytířů 24. Vstup dává zlato a kulturu; první národ ve věku má na 10 tahů zlatý věk (+1 výroba, zlato a kultura v každém městě).
- Heuréka zlevní technologii o 40 %.
- Tradice: první stojí 30 kultury, druhá 72, třetí 138, každá další víc; ve větvi se postupuje odshora a dokončená větev dá zlatý věk.
- Kmenové vesnice, ruiny, vypálené tábory a vedlejší úkoly dávají jednorázové odměny.

## Obchod a městské státy

- Kupec (Měna) založí cestu z města, kde vznikl; víc vynáší vzdálenější město, cizí národ a suroviny, které výchozí město nemá. Jedna cesta na národ a další za každý karavanseraj. Válka s majitelem cíle cestu ruší.
- Městský stát zadává úkoly; přítel dostává výhodu podle zaměření státu, spojenec dvojnásobnou.

## Kontrola před koncem tahu

1. Čeká povýšení? Jde něco přezbrojit?
2. Stojí stroj nebo střelec vedle nepřátelské pěchoty? Stojí dělník nebo osadník v dosahu nepřítele?
3. Je palba soustředěná na cíl, který tento tah padne?
4. Má každé město výrobu, říše výzkum, a neleží v pokladně zlato, za které jde něco dokoupit?
5. Město u stropu obyvatel – je akvadukt nebo kanalizace ve frontě a výzkum na cestě?
6. Má každý dělník práci? Když rádce nic nenabízí, stavět cesty (`roadTo`): každé město spojit s hlavním a vést cestu k frontě. Krok po cestě stojí půl bodu pohybu.
