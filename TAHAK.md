# Tahák pro hraní

Výtah z encyklopedie, nápovědy a kódu pro toho, kdo hraje přes MCP nebo ladí počítačové hráče: jádro pravidel, roční období a pravidla rodů. Úplné znění vypíše `node scripts/pedia-dump.mjs aur` (potřebuje běžící `npm run dev`). Čísla jsou opsaná 1. 12. 2026 z encyklopedie a z `KIN_RULES` a `SEASON` v `src/game/rules.ts` a při změně pravidel zastarají. Co se při hraní osvědčilo a co ne, je v `NAPADY.md`.

## Před první partií

Přečíst celé: záložky Sídla, Boj, Diplomacie a Svět v encyklopedii (klávesa K nebo H). Agent to při prvních dvou partiích neudělal a na většinu pravidel níže přišel až vlastními ztrátami.

## Hraní přes MCP

- Výpisy MCP (`state`, `city`…) mluví obecnými zvířecími jmény (Rváč, žaludy, palisády); slovo „město“ zůstává.
- Příkazy používají vnitřní id, která pocházejí ze Starého trůnu (`warrior`, `aqueduct`, `sylv`…). Ve hře se jména liší podle rodu hráče – každý rod říká jednotkám po svém –, takže se v příkazech i poznámkách držet id.

## Slovník id

Obecné jméno je to, co ukazují tabulky, MCP a encyklopedie bez hráče; ve hře jednotky jmenuje rod hráče (příklad bobrů, ostatní v `KIN_UNITS` v `src/game/world.ts`).

| Id | Obecné jméno | Bobři |
|---|---|---|
| settler / worker / trader | Stěhovaví / Hrabáči / Krosnář | Hrázaři / Hlodáči / Nůšař |
| scout / warrior | Čenich / Rváč | Potápěč / Pleskač |
| spearman / swordsman / manatarms | Bodlinář / Drápník / Pancéřník | Kůlař / Zubáč / Kůrník |
| archer / crossbow | Prakovník / Vrhač žaludů | Vrhač třísek / Vrhač polen |
| horseman / knight | Běžec / Trkač na kozlu | Peřejník / Hrázný |
| catapult / trebuchet / ram / tower | Vrhač šišek / Velký prak / Kláda / Posed | Kácič / Stromolam / Podhryz / Posed |
| galley / trireme | Vor / Velký vor | Plť / Plovoucí hráz |
| monument / granary / workshop / mill | Totem / Zásobárna / Hrabárna / Vodní mlýnek |Zásobárna a Hrabárna už v 1. stupni výzkumu |
| dryer / sawmill / pantry | Sušárna / Pila / Zimní spíž | +1 jídlo ze záhonu a ohrady / +1 výroba z dřevárny a lomu / +3 jídlo a v zimě bez úbytku hladem |
| library / academy / university / observatory | Síň svitků / Dutina mudrců / Vysoká síň / Hvězdná větev | |
| market / bank / court / caravanserai | Trh pod lípou / Žaludnice / Sněmovní pařez / Hospoda u stezky | |
| walls / bastion / barracks / armory | Palisády / Trnitý val / Cvičiště / Zbrojná nora | |
| aqueduct / sewer / harbor / shipyard | Strouha / Odvodňovací stoka / Přístaviště / Vorárna | |
| temple / amphitheater / guildhall / wonder | Svatyně / Zpěvná mýtina / Řemeslné doupě / Velký sněm (jen Dubová tvrz) | |
| přestavby | Vysoká síň nad Síní svitků, Žaludnice nad Trhem pod lípou, Zpěvná mýtina nad Svatyní, Zimní spíž nad Zásobárnou, Zbrojná nora nad Cvičištěm, Trnitý val nad Palisádami, Stoka nad Strouhou | jdou postavit jen v sídle s nižší stavbou řady; ta platí dál, sídlo ukazuje jen vyšší stupeň; prvních pět stojí zhruba polovinu |
| oak / sling | Projekt Starý dub / Velký žaludový prak | strom a prak stojí na poli, ne v sídle |
| farm / mine / lumber / pasture / road | Záhon / Lom / Dřevárna / Ohrada / Stezka | |
| village / fishery / sunflower | Trhová ves / Loviště / Slunečnicové pole | slunečnice jen na poušti |
| horses / iron / gold (surovina) / gold (měna) | Kozli / Křemen / Doubrava / žaludy | |

Strom výzkumu má devět sloupců a každý předpoklad je ze sloupce těsně před; větve po řádcích: vědění, stezky a žaludy, dřevo a stavby, zbraně, voda. Ke Kalendáři hvozdu se sbíhá vědění, stavby, voda i zbraně: Hvězdopravectví (Velký žaludový prak) chce Klenby z kořenů i Dobývání. Stranou zůstává jen kupecký konec (Výměnný obchod, Zvykové právo, Řemeslné tlupy, Úvěr) a Čest hvozdu. Technologie pro orientaci: Sběr semen (zásobárna), Hrabání (hrabárna), Proutí a hlína (sušárna), Okus (dřevárny, vede k Proutí a hlíně a Tesařství), Bodce (bodlinář, kláda), Kamenné ostří (drápník), Praky (prakovník), Sedlání (běžec), Válečný šik (šik, cvičiště), Krunýře (voj, zbrojná nora, vrhač žaludů), Počty (vrhač šišek), Tesařství (strouha, lávky), Zemní práce (stoka, trnitý val, posed), Tvrzený krunýř (pancéřník), Čest hvozdu (trkač na kozlu), Dobývání (velký prak), Kalendář hvozdu (div). Věky podle počtu technologií: bodců 6, ostří 12, sněmů 18, krunýřů 24.

## Cesty k vítězství

- **Dobytí:** držet své sídelní město a většinu cizích sídelních měst po 5 tahů.
- **Projekt Starý dub:** vědecký projekt po Kalendáři hvozdu, nezadává se v sídle, ale ve výzkumu (karta ve sloupci Kalendáře, příkaz `oakPlant`). Sazenice se sází hned na kterékoli volné pole rodu a roste vědou místo výzkumu: 600 vědy (v běžné hře; s délkou hry jako technologie), tři stupně po třetinách, 8 žaludů za každý tah. Bez žaludů projekt stojí a věda jde do výzkumu; v zimě strom neroste a věda se mění na žaludy 2 : 1. Projekt jde pozastavit (`oakWork`), vložená věda zůstává. Rod smí mít jeden strom. Sazenice je tajemství: ví o ní jen spojenec a kdo na ni dohlédne (pachová značka ne); dospělý dub vidí všichni. **Kdo se o rostoucím stromu dozví: spojenec nic, příteli ochladne vztah, lovec stromů (Výbojný, Vypočítavý) vyhlásí válku i přes smlouvy s 60 % síly majitele, ostatní jen jako sousedé bez vlastního stromu. Vojsko je třeba mít před zasazením.** Nepřátelské pěší vojsko, které na něm začne tah, mu vezme stupeň i s vědou; sazenici zničí (čenich, rychlí útočníci, stroje a plavidla nekácejí). Do skóre 10 bodů za každý stupeň stromu a 20 za každé sídlo srovnané se zemí. Kdo získá pole pod stromem (dobytím sídla), získá strom; má-li svůj, cizí padne.
- **Velký žaludový prak:** 200 výroby (Hvězdopravectví), vyrobí ho sídlo a stojí na kterémkoli volném poli rodu, může jich být víc, nepřítel ho může vyplenit. S dospělým dubem dostřelí kamkoli: odpal 120 žaludů, pak 5 tahů nabíjení. Zásah zničí jednotky na poli, sousedním vezme 60 životů, sídlu 6 obyvatel, palisády a 2 stavby; sídlo s nejvýš 6 obyvateli zanikne a sídelní město se střelci počítá jako dobyté. Kraj na 10 tahů zaroste houštím (nejde obdělávat, vstup stojí celý pohyb). **Kryt pod kořeny** (200 výroby, Klenby z kořenů – id `shelter`): sídlo ztratí jen 3 obyvatele a palisády, nezanikne. První odpal −20 ke vztahu všech rodů, další −10. Přímý zásah zničí i cizí strom.
- **Velký sněm** se nestaví; stojí jen ve scénáři Dubová tvrz (kdo ji dobude a udrží 15 tahů, vyhrál).
- **Skóre** po posledním tahu.

## Město

- Obyvatel sní 2 jídla; dva obyvatelé dávají 1 vědu. Bez strouhy město neporoste přes 6 obyvatel, bez stoky přes 12.
- Hranice rostou za kulturu města po jednom poli, nejdál 3 pole; první pole stojí 8 kultury, každé další o 2 víc.
- Rozestavěnou položku lze dokoupit (zbytek výroby × 2,6).
- Údržba: některé stavby 1–2 žaludy za tah; vojenská jednotka nad limit 3 + 2 za město stojí 1 žalud. Prázdná pokladna brzdí výzkum.
- Město má 200 životů, opravuje si 10 za tah a jednou za tah vrhá do 2 polí. Palisády a trnitý val přidají po 100 bodech, které berou rány místo obránců: od pěchoty jen 20 % (s kládou u města plnou), od střelců 50 %, od strojů plnou. Když u města stojí aspoň 3 nepřátelské bojové jednotky, neopravuje se.
- Dobyté město: obráncům zbude čtvrtina životů, palisády zůstanou pobořené, zhruba polovina staveb se poškodí (oprava za 35 % ceny).

## Pole a suroviny

- Hrabáči stojí 45 výroby. Záhon +1 jídlo (6 tahů), lom +1 výroba (7), ohrada +1 jídlo a +1 výroba (6), dřevárna +1 výroba (6), trhová ves +1 žalud (7), loviště +1 jídlo (6), stezka 2–3 tahy. Rozdělaná práce na poli zůstává.
- **Slunečnicové pole** (Stružky, 6 tahů, jen na poušti, i bez řeky): v létě +6 jídlo, na podzim +2 výroba a +1 žalud, na jaře a v zimě nic. Sušárna na ně nepůsobí; křečci mají z obdělávané pouště +1 žalud navíc. Obyvatelé se na ně v létě přesunou sami. Na poušti u řeky nebo na obilí jde místo nich záhon.
- Kozli a křemen jsou strategické: každý vylepšený zdroj uživí 2 jednotky (běžec, trkač na kozlu; drápník, pancéřník). Chybějící surovinu lze koupit v diplomacii.
- Pahorkatina a les: krok stojí 2 body pohybu, obránce má +25 %. Přechod řeky stojí bod navíc.

## Hranice a vztahy

- Na cizí území smí vojsko v míru jen s otevřenými hranicemi: smlouva na 20 tahů (`{"t":"diplo","kind":"borders","vs":N}`) nebo spojenectví. Civilisté a čenich projdou vždy, území krysáků a svobodných kmenů je volné. Po míru nebo konci smlouvy jednotka na začátku tahu odejde na nejbližší volné pole.
- Počítač otevře hranice od vztahu 15 (vstřícný); sám o to požádá nejvýš jednou za 15 tahů, když je vstřícný, nebo když mu vaše území stojí v cestě k cíli tažení. Přijetí +5, odmítnutí −3.
- Vztah (−100 až 100) vede každý počítač ke každému rodu. Výchozí a cílový stav podle povahy: dobyvatel a vypočítavý −10, osadník 0, ostatní +5; každé 2 tahy se o 1 vrací k němu. Výbojným povahám se kladné změny krátí na ¾.
- Lépe: dar 40 žaludů +12, prodej suroviny +6, nákup +4, obchodní stezka do jejich města +5 (pak +1 za 4 tahy), běžící obchod +1 za 2 tahy, mír +10, spojenectví +10, přijatá žádost o pomoc +25.
- Hůř: vyhlášení války −50, válka s jejich přítelem (vztah 40+) nebo spojencem −15, město do 6 polí od jejich města −10, vaše vojsko (aspoň 2 jednotky mimo vlastní území) u jejich hranic −1 za tah, odmítnutá žádost o pomoc −8.
- **Pověst:** vyhlášení války zhorší vztah i každému rodu, který zná útočníka i napadeného a napadeného nemá v nenávisti (vztah nad −15): −10. Kdo s napadeným sám válčí: +5. **Věrolomnost** (válka do 12 tahů po míru, přes spojenectví nebo otevřené hranice): napadenému dalších −20, všem ostatním −10. **Dobyté sídlo:** bývalý majitel −9, ostatní, kteří s ním neválčí, −3. Dokud válka trvá, vztah se k výchozímu nevrací.
- **Sousedství:** s pachovou značkou se vztah ustálí o 12 výš, s otevřenými hranicemi o dalších 6 (ve válce ne).
- **Paměť:** každý počítač si u každého rodu drží posledních 6 důvodů změny vztahu (`players[i].memo`); stejný důvod po sobě se sčítá. V Diplomacii je vypíše bublina u srdce a okno před vyhlášením války ukáže, co to s kým udělá.
- Účinky: 40+ nenapadne, 15+ válku spíš odloží a otevře hranice, 20+ přijme spojenectví, 30+ lepší ceny surovin, −15 a méně dražší nákup, −40 a méně neprodá. Proti rodu, který počítač nenávidí (−25 a hůř), mu ke spojenectví stačí vztah 0. Záporný vztah zvyšuje jeho chuť k válce (při −50 trojnásobná šance) a dělá z rodu bližší cíl (−50 váží jako 10 polí).
- Počítač, který chystá tažení přes zavřené hranice, se seřadí u hranice a válku vyhlásí tam.
- **Pachová značka** (v kódu vyslanectví, `{"t":"diplo","kind":"embassy","vs":N}`): každá strana platí 20 žaludů, vztah +8, trvalý výhled na jejich hlavní město a jejich vztahy k ostatním v přehledu. Bez ní nejdou otevřené hranice ani spojenectví. Nabídnout ji smí jen rod, který zná Znamení (přijmout může každý). Nejde při vztahu pod −15; počítač ji při −40 a níž smyje, válka ji zruší, hráč ji smyje příkazem `expel` (vztah −10). Počítač o ni žádá sám nejvýš jednou za 15 tahů (od vztahu 0 a s aspoň 40 žaludy).
- **Výměna pohledu na města** (`{"t":"diplo","kind":"view","vs":N}`): jednou za partii s každým rodem, obě strany uvidí polohu měst toho druhého a okolí do 6 polí (prozkoumané, ne trvalý výhled), vztah +3. Počítač ji nabízí při prvním setkání sám, když k vám má vztah 0+, a za stejné podmínky ji přijme; odmítnutí jeho nabídky −2.
- **Spojenectví** platí pro obě strany 25 tahů: nenapadnou se, hranice jsou otevřené a každý vidí, co vidí jednotky a města toho druhého. Počítače ho uzavírají i mezi sebou (vztah 20+, pachová značka, na společného nepřítele stačí).

## Boj

- Na poli smí stát jedna vojenská a jedna civilní jednotka.
- Zblízka ztrácejí obě strany, střelci odvetu nedostanou.
- Opevnění +25 % k obraně; platí hned jen tehdy, když jednotka v tahu neútočila a zbyl jí pohyb.
- Útok přes řeku −20 %. Zraněná jednotka ztrácí nejvýš 35 % síly.
- **Střelci na dvě pole nevidí přes les, pahorkatinu ani hory**; z pahorkatiny se vrhá přes les. Dostřel 3 vrhá přes překážky.
- **Dobývací stroje nevrhají v tahu, kdy se přesunuly.** Proti městům mají trojnásobný účinek, proti jednotkám poloviční; zblízka padnou jednou ranou.
- **Kláda a posed jezdí s pěchotou:** smějí stát na jednom poli s bojovou jednotkou, která je kryje (palisády ani nepřítel na ně nemíří; padne-li v boji zblízka, vítěz stroj ukořistí). Do obležení se nepočítají.
- Kláda u města: pěchota má při útoku na město +50 % a palisádám dává plnou ránu, jednotky u města +50 % obrany.
- Posed (Zemní práce, kláda se na něj přezbrojí): jednotka na jeho poli palisády přeleze – rána jde na obránce, palisády a trnitý val obranu nepřidají, město padne i s palisádami; proti odvetě +50 %.
- Posádka ve městě přidá městu 30 % své základní síly, sama škodu nebere a padne s městem.
- Po Válečném šiku: útočník +10 % za každou další vlastní jednotku pro boj zblízka u cíle, obránce +10 % za každou svou jednotku vedle sebe.
- Těžká pěchota (drápník, sekáč, pancéřník) +25 % proti pěchotě s bodci; pěchota s bodci +50 % proti rychlým útočníkům; rychlí útočníci +25 % proti střelcům a strojům.
- **Šik a voj:** dvě stejné jednotky vedle sebe se spojí v šik (+50 % síly, Válečný šik), tři ve voj (+90 %, Krunýře). Životy se zprůměrují, zůstává jich nejvýš 100; spojení stojí celý pohyb a rozdělit jde jen na vlastním území. Spojená jednotka padá celá.
- Léčení: jednotka, která se celý tah nehýbe, se léčí, nejrychleji ve městě; na území nepřítele jen o 5 za tah.
- Povýšení při 10, 25 a 45 zkušenostech stojí 1 bod pohybu a vyléčí 25 životů: Výcvik (+15 % síly vždy), Zocelení (+20 % síly při napadení, s Výcvikem se sčítá), Ranhojič (+10 životů každý tah, i po pochodu a boji, i v zimě v cizině), Pochodník (+1 pohyb, les, kopce ani brod ji nezdrží).
- Rodové jednotky nestárnou – s každým věkem sílí.

## Jednotky (cena výroby · síla · pohyb)

| Jednotka (id) | Cena | Síla | Pohyb | Technologie | Poznámka |
|---|---|---|---|---|---|
| Rváč (warrior) | 28 | 8 | 2 | – | → bodlinář, drápník |
| Bodlinář (spearman) | 42 | 11 | 2 | Bodce | +50 % proti rychlým útočníkům |
| Drápník (swordsman) | 56 | 15 | 2 | Kamenné ostří | křemen |
| Pancéřník (manatarms) | 84 | 20 | 2 | Tvrzený krunýř | křemen |
| Prakovník (archer) | 40 | 5, vrh 8 | 2 | Praky | → vrhač žaludů |
| Vrhač žaludů (crossbow) | 68 | 8, vrh 13 | 2 | Krunýře | |
| Běžec (horseman) | 58 | 12 | 4 | Sedlání | kozli |
| Trkač na kozlu (knight) | 88 | 21 | 4 | Čest hvozdu | kozli |
| Vrhač šišek (catapult) | 72 | 4, vrh 9 | 2 | Počty | → velký prak |
| Velký prak (trebuchet) | 98 | 5, vrh 13 na 3 pole | 2 | Dobývání | |
| Kláda (ram) | 40 | 4 | 2 | Bodce | → posed |
| Posed (tower) | 64 | 6 | 2 | Zemní práce | |

## Havěť

- **Krysáci** vyrážejí z brlohů, plení pole a napadají jednotky i sídla; vypálený brloh dá 35 žaludů. Brloh jednotky vyrábí (3 / 4 / 5 / 6 výroby za tah podle obtížnosti, při poplachu a bez bojovníků dvojnásob, +10 za každé vypleněné pole) a nová jednotka v tahu zrodu netáhne. Hrabáče krysáci zajmou a ti pak brlohu přidávají výrobu pole, na kterém do 2 polí od něj stojí; osvobodí je vojsko, které na jejich pole vstoupí.
- **Morská prasátka:** k sídlu u moře je doveze labuť (viz níže); vystoupí jedno, od 55. tahu dvě a od 85. tři (síla 9, pohyb 2). Mluví slovensky a po kliknutí něco řeknou. Labuť Sama neútočí, neplení loviště ani nepřepadá stezky – po výsadku žere jídlo ze břehu.
- **Veverky** nebojují a nic neplení, jen kradou žaludy. Veverka (síla 3, pohyb 3, terén ji nezdrží) vyleze z lesa u sídla rodu, který má aspoň 30 žaludů; rod dostane zprávu a má jeden tah na to, aby ji chytil. Pak doběhne k sídlu a každý tah u něj ukradne desetinu pokladnice (5–25 žaludů); po dvou krádežích uteče mimo území a zmizí i s lupem.
- Kdo veverku chytí, dostane všechno, co nese – i to, co nakradla jinde. Stačí jakákoli bojová jednotka u sídla.
- Na podzim chodí dvakrát častěji, v zimě vůbec. Střední obtížnost: jedna zhruba po 11 tazích, na mapě nejvýš 1 + polovina počtu rodů.
- **Labutě** jsou havěť z vody: nájezd z moře na nich přiveze morská prasátka nebo veverku. Labuť se pak usadí u břehu vašeho území (ne hned vedle sídla) a každý tah sežere sídlu 2 jídla za každé sousední pole břehu – ze zásoby i z přírůstku toho tahu. Pod nulu sídlo nevyjí, takže nehladoví, ale neroste. Obyvatelé z těch polí utečou jinam.
- Labuť sama neodpluje, musíte ji zabít (síla 4, brání se). Zblízka na ni dosáhne i pěšák ze sousedního pole břehu, jinak střelec nebo plavidlo. Palisády na ni nestřílejí. Odměna není. Jen v zimě, když pobřeží zamrzne, odpluje sama.
- **Sovy loví hlodavce:** proti krysákům i veverkám mají +50 % síly v útoku i obraně.
- Nastavení **Havěť** při zakládání hry (žádná, málo, běžně, hodně) platí pro krysáky i veverky: určuje počet brlohů a to, jak často veverky chodí (málo o polovinu řidčeji, hodně o třetinu častěji).

## Roční období

Rok má 20 tahů: **jaro 5, léto 5, podzim 5, zima 5** (první jaro trvá 9 tahů). Hra začíná na jaře, první zima přijde ve 20. tahu, další vždy po 20 tazích (40, 60, 80…). Tah před zimou přijde varování.

| Období | Co platí |
|---|---|
| Jaro | Řeky jsou rozvodněné: brod stojí o bod pohybu víc (tedy 2 navíc). |
| Léto | Nic neomezuje – čas tažení. Slunečnicová pole +6 jídlo. |
| Podzim | Sklizeň: každý záhon +1 jídlo. Slunečnicová pole +2 výroba a +1 žalud. |
| Zima | Záhon −1 jídlo. Sníh: úrodná země mimo les a záhony (2 a víc jídla) −1 jídlo, všem rodům. Řeky zamrzly: přechod bez zdržení a útok přes řeku není slabší. Pobřežní voda je led: pozemní jednotky po něm chodí a bojují jako na souši (bez Vorařství; dobývací stroje ne), plavidla v něm stojí. Oceán nezamrzá a z ledu ani ze břehu se na něj nikdo nenalodí; kdo po něm pluje, smí vystoupit. Kdo stojí na ledu při tání, je na voru. **Mimo vlastní území se nikdo neléčí.** |

Co z toho plyne pro hru:

- **Tažení plánovat na léto a podzim.** Na jaře se armáda u řek vleče. V zimě se na cizím území neléčí, takže obléhání rozdělané v 18.–19. tahu roku se v zimě vyčerpá.
- **Zima je naopak chvíle na útok přes řeku:** postih −20 % i zdržení mizí. Obránce, který spoléhá na řeku, je v zimě odkrytý.
- **Růst měst počítat s výkyvem jídla.** Města na záhonech v zimě stojí nebo hladoví, na podzim rostou. Růst těsně před zimou dotáhnout dokoupením zásobárny nebo přeřazením polí.
- **Výsadek po moři stihnout do podzimu;** v zimě se ze souše nenalodí nikdo, ani vydry, bobři a sovy.

## Rody

| Rod (id) | Vlastnost | Pravidlo rodu | Zima | Počítač |
|---|---|---|---|---|
| Bobři (aur) | Pole u vody +1 jídlo, růst o 15 % levnější | **Hráze:** záhon u řeky +2 jídlo. Jednotky plavou bez voru. Další sídla jen u řeky nebo vody. | Záhony u řeky o jídlo nepřijdou | Stavitel |
| Jezevci (khar) | Pahorkatina nezpomaluje, lomy +1 výroba, v kopcích +15 % | **Chodby:** sídla jen na pahorkatině nebo u ní; mezi vlastními sídly do 6 polí přesun za jeden tah | Bez výjimky | Výbojný |
| Vydry (thal) | Začínají s Vorařstvím, pobřežní vody +1 žalud, nákup o 15 % levnější | **Voda je domov:** pozemní jednotky plavou bez voru a na vodě se brání jako na souši | Po ledu chodí jako všichni, výhoda na vodě neplatí | Rozpínavý |
| Lišky (sylv) | Les nezpomaluje, dřevárna +1 výroba | **Záloha:** jednotku v lese soupeř nevidí, dokud s ní nesousedí; útok z lesa +30 % | V lese jsou vidět, +30 % zůstává | Vypočítavý |
| Vlci (tark) | Rychlí útočníci +1 pohyb, ohrady +1 jídlo | **Smečka:** +15 % síly za každou sousední vlastní bojovou jednotku (nejvýš +45 %), kočovníci (stěhovaví) o čtvrtinu levnější; sídla potřebují k růstu o čtvrtinu víc jídla | +10 % síly navíc | Výbojný |
| Křečci (zahi) | Suchá pole +1 žalud, směna surovin +1 | **Zásoby:** úrok 3 % z pokladny za tah (nejvýš 15), nákup o pětinu levnější, pole nejdou vyplenit; jednotky o 10 % slabší | Záhony o jídlo nepřijdou | Vypočítavý |
| Medvědi (morv) | Stavby o 15 % levnější, kámen +1 výroba, města +25 % obrana | **Velikost a zimní spánek:** jednotky stojí o 50 % víc a mají +40 % síly; celou zimu se bojové jednotky nehnou z místa a neútočí, jen se brání, a každý tah se doléčí naplno (hrabáči, stěhovaví a krosnáři nespí); sídla vyrábějí o čtvrtinu méně a brání se o 50 % lépe | Spí | Obránce |
| Sovy (lume) | Síň svitků i svatyně +1 věda, +1 kultura a +25 % vědy sídla za každou, heuréka −50 % | **Křídla:** létají – kopce, les, houští, řeky ani voda je nezdrží, vidí o pole dál; zblízka o 10 % slabší; proti krysákům a veverkám +50 % | Nad vodu ze souše nevzlétnou, řeky přelétají dál | Učenec |

První sídlo smí každý rod založit kdekoli; omezení bobrů a jezevců platí až pro další. Počítač o liškách v lese ví, záloha tedy funguje jen proti lidem.

Jednotky a stavby rodů (nestárnou, s každým věkem sílí):

- Bobři: Peřejník (chariot, obecně Vozka) místo běžce (vrh 9 na 2 pole, pohyb 4, bez kozlů); Bobří hrad místo zásobárny (+3 jídlo, +1 kultura).
- Jezevci: Drápník (axeman, obecně Sekáč) místo běžné těžké pěchoty (síla 16, bez křemene); Kutací sluj místo hrabárny (+3 výroba, nové jednotky +5 zkušeností).
- Vydry: Štítonoš (hoplite) místo bodlináře (síla 13, v šiku a voji +25 % obrana); Maják na kůlech místo přístaviště.
- Lišky: Stopař (hunter) místo prakovníka (vrh 9, pohyb 3, rozhled 3); Posvátný háj místo totemu (+3 kultura, +1 jídlo).
- Vlci: Štvanec (raider) místo běžce (cena 50, síla 13); Vůdcovo doupě místo cvičiště (rychlí útočníci o čtvrtinu levnější).
- Křečci: Lícní střelec (camel) místo prakovníka (pohyb 3); Velká spižírna místo trhu pod lípou (+4 žaludy, +25 %).
- Medvědi: Vrhač kůlů (ballista) místo vrhače šišek (dostřel 3, vrhá přes překážky); Kamenná strouha (+2 výroba).
- Sovy: Strážce svitků (templar) místo rváče (síla 9, na vlastním území +25 % obrana); Svitkovna místo síně svitků (+4 věda, +1 kultura).

## Jak za který rod hrát a jak proti němu

- **Bobři:** zakládat podél řek, záhon na každém říčním poli (hráz +2, se Stružkami +3, na podzim +4). Rostou i v zimě. Proti nim: pozor na výsadky podél břehu bez plavidel; v zimě do vody nemohou.
- **Jezevci:** sídla do 6 polí od sebe, pak jedna armáda brání všechna a raněné jednotky se vracejí chodbou. Posádky v každém sídle nejsou potřeba – přesně případ, kdy stačí jedna pohyblivá záloha. Proti nim: útok na jedno sídlo přivolá celou armádu během tahu; rozbít nejdřív ji.
- **Vydry:** levný nákup (−30 %) dělá ze žaludů hlavní zdroj; trhy a stezky napřed. Jednotky přeplavou zátoku a obejdou obranu. Proti nim: hlídat pobřeží, v zimě je klid.
- **Lišky:** bojovat z lesa a v lese (útok +30 %, pohyb bez postihu), sídla do lesa a stavět dřevárny (+1 výroba). Proti lidem držet armádu v lese skrytou až do úderu; v zimě skrytá není. Proti nim: nestát vedle lesa, vylákat je na pláň.
- **Vlci:** držet jednotky pohromadě, tři vedle sebe dávají +45 % (v zimě +55 %) a sčítá se to s šikem a vojem. Útočit v zimě přes zamrzlé řeky. Kočovníci jsou o čtvrtinu levnější, ale sídla rostou pomalu – víc malých sídel, ohrady. Proti nim: bít jednotky odtržené od smečky, ne smečku.
- **Křečci:** držet v pokladně kolem 500 žaludů (strop úroku 15 za tah) a nakupovat nad tuto hranici; nákup je o pětinu levnější. Jednotky jsou o 10 % slabší, bojovat tedy přesilou a střelci. Proti nim: plenit nemá smysl, pole vyplenit nejdou.
- **Medvědi:** málo drahých silných jednotek (+40 %), levné stavby. **Zimu plánovat:** celou zimu (5 tahů) stojí vojsko na místě, kde ho zastihla, a neútočí; výroba klesne na polovinu. Tažení dokončit nebo stáhnout na podzim. Spící medvěd se každý tah doléčí naplno, takže ho soupeř musí zabít najednou.
- **Sovy:** věda a kultura z levných staveb (svitkovna 58, svatyně 70) hned od začátku, řeky je nebrzdí ani na jaře. Zblízka jsou slabší, opřít obranu o střelce, palisády a strážce svitků na vlastním území. Proti nim: jdou na div, hlídat Kalendář hvozdu a útočit dřív.

## Stavby, které stojí za zapamatování

- Cvičiště (Válečný šik): nové jednotky jsou veteráni, +15 % síly. Zbrojná nora (Krunýře): nové jednotky začínají s 10 zkušenostmi, tedy s prvním povýšením.
- Hospoda u stezky: o jednu obchodní stezku víc. Řemeslné doupě: +2 výroba a +1 za každé 4 obyvatele.
- Věda: síň svitků +3, dutina mudrců +3 a +15 %, vysoká síň +5, hvězdná větev +3 (+3 na pahorkatině nebo u hor).

## Divy hvozdu

Šestnáct staveb, každá smí na světě stát jen jednou. Odemyká je výzkum, staví je sídlo, ale stojí na vlastním poli jeho území (po zadání stavby se vybere zvýrazněné pole; příkaz `build` bez `tile` vybere pole sám). Pole s divem ani staveništěm se neobdělává; div nahradí vylepšení i les. Koupit nejde.

- **Závod:** kdo dostaví první, má div; ostatním se stavba zruší a vložená výroba se vrátí v žaludech.
- **Majitel:** komu patří pole. S dobytím sídla nebo posunem hranic div přejde.
- **Plenění:** staveniště jde rozbořit (polovina vložené výroby propadne), hotový div vyplenit – neplatí, dokud ho hrabáči za 5 tahů neopraví. Vyplení ho i obří žalud.
- **Skóre:** 15 bodů za každý držený div (i vypleněný); s polem přejdou k novému majiteli.
- **Počítač:** Stavitel a Učenec stavějí až dva divy najednou, Rozpínavý, Vypočítavý a Obránce jeden, Výbojný žádný.

| Div | Technologie | Výroba | Místo | Účinek |
|---|---|---|---|---|
| Mraveniště tisíce chodeb | Okus | 130 | les | Hrabáči rodu dokončí každou práci o tah dřív a sídlo divu má +1 výrobu za každé 3 obyvatele. |
| Strašák | Trakař | 130 | pole hned vedle vlastního záhonu | Havěť se rodu vyhýbá: veverky ani labutě k jeho sídlům nechodí. Sídlo divu má +1 jídlo z každého obdělávaného záhonu. |
| Medová klenba | Proutí a hlína | 170 | louka bez lesa | Záhony rodu v zimě o jídlo nepřicházejí a sídlo divu má +2 jídlo. |
| Světluščí maják | Hvězdná plavba | 170 | souš hned u vody | Plavidla rodu mají +1 pohyb a sídlo divu +3 žaludy. |
| Bludný kořen | Kůly | 170 | les | Vojsko rodu, se kterým válčíte, platí na vašem území za každý krok o bod pohybu víc. |
| Kamenný kruh úplňku | Pověsti | 210 | pahorkatina, která nesousedí s žádným sídlem | Při dostavění dostane rod kulturu na další tradici. Sídlo divu má +4 kulturu. |
| Ledová sluj | Válečný šik | 210 | pahorkatina hned u hor | Jednotky rodu se v zimě léčí odpočinkem i mimo vlastní území. |
| Velká bobří hráz | Tesařství | 210 | pole u řeky | Sídlo divu má +1 jídlo z každého obdělávaného pole u řeky. |
| Mohyla předků | Křemen | 210 | pláně bez lesa | Nové bojové jednotky rodu začínají s 10 zkušenostmi navíc. |
| Rezavý stroj | Počty | 210 | pole hned vedle vlastního lomu | Pozůstatek lidí. Sídlo divu staví dobývací stroje dvojnásobnou výrobou. |
| Soví hnízdo | Rozjímání | 260 | souš hned u hor | Sídlo divu má +4 vědu a všechna sídla rodu vidí o 2 pole dál. |
| Žaludová pokladnice | Výměnný obchod | 260 | pole hned vedle vlastního sídla | Pokladna rodu nese úrok: 3 % žaludů za tah, nejvýš 15. Křečkům se úrok sčítá s jejich vlastním. |
| Paměť kořenů | Učení mláďat | 310 | les, který sousedí aspoň se třemi dalšími lesy | Technologie, kterou už znají aspoň dva jiné rody, stojí o čtvrtinu méně vědy. |
| Velká krtčí štola | Zemní práce | 310 | pahorkatina | Pozemní jednotky rodu projdou chodbou z vlastního sídla do jiného vlastního sídla do 6 polí za jediný tah. Jezevcům chodby dosáhnou o 3 pole dál. |
| Zvonice v rozvalinách | Tvrzený krunýř | 310 | pahorkatina | Pozůstatek lidí. Zvon varuje před útokem: všechna sídla rodu mají +15 % obranu. |
| Jantarová síň | Řemeslné tlupy | 360 | pole se stezkou | Pozůstatek lidí. Rod smí mít o jednu obchodní stezku víc a každá jeho stezka vynáší +1 žalud. |

## Věky a odměny

- Vstup do věku dává žaludy a kulturu; první rod ve věku má na 10 tahů zlatý věk (+1 výroba, žaludy a kultura v každém městě).
- Heuréka zlevní technologii o 40 % (sovám o 50 %).
- Tradice: první stojí 30 kultury, druhá 72, třetí 138, každá další víc; ve větvi se postupuje odshora a dokončená větev dá zlatý věk.
- Poustevny, trosky, vypálené krysí brlohy a vedlejší úkoly dávají jednorázové odměny.

## Obchod a svobodné kmeny

- Krosnář (Žaludová měna) založí stezku z města, kde vznikl; víc vynáší vzdálenější město, cizí rod a suroviny, které výchozí město nemá. Dvě stezky na rod a další za každou hospodu u stezky. Válka s majitelem cíle stezku ruší. Základ 2 žaludy, cizí rod +2 (cíl dostává 2), pachová značka +1, otevřené hranice +1. Stezka do svobodného kmene: +2 toho, čím kmen je, pro výchozí sídlo (kupecký +2 žaludy) a bod vztahu každých 8 tahů do 6 bodů. Stezka do cizího sídla s kozly nebo křemenem na území přiveze jeden zdroj (2 jednotky). Válka rodu, do jehož sídla má útočník vlastní stezku, je porušená smlouva.
- Svobodný kmen zadává úkoly; přítel dostává výhodu podle zaměření kmene, spojenec dvojnásobnou.

## Nesrovnalosti nalezené při čtení

- Encyklopedie v záložce Rody jmenuje jednotky rodů jmény toho rodu (Mušlonoš místo Trojzubce), v záložce Jednotky jmény hráčova rodu (Štítonoš místo Kůlaře); je to táž jednotka.

## Kontrola před koncem tahu

1. Čeká povýšení? Jde něco přezbrojit?
2. Stojí stroj nebo střelec vedle nepřátelské pěchoty? Stojí hrabáči nebo stěhovaví v dosahu nepřítele?
3. Je palba soustředěná na cíl, který tento tah padne?
4. Má každé město výrobu, rod výzkum, a neleží v pokladně žaludy, za které jde něco dokoupit?
5. Město u stropu obyvatel – je strouha nebo stoka ve frontě a výzkum na cestě?
6. Mají všichni hrabáči práci? Když rádce nic nenabízí, stavět stezky (`roadTo`): každé město spojit s hlavním a vést stezku k frontě. Krok po stezce stojí půl bodu pohybu.
7. Kolik tahů zbývá do zimy? Stojí raněné jednotky mimo vlastní území? Je někdo za vodou, kdo se má vrátit?
8. Je jaro a armáda má přecházet řeku? Počítat s brodem za 2 body navíc, nebo jít po lávce.
9. Využívám pravidlo svého rodu (les, smečka, chodby, hráze, pokladna, voda)? Stojí soupeř tam, kde mu jeho pravidlo pomáhá?
