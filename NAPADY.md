# Nápady a náměty

Zásobník nápadů, které zatím nejsou ve hře, a poznámek z měření vyváženosti. Co se rozhodne udělat, přesune se do `ROADMAP.md`; co je hotové, odsud zmizí.

Měření: `scripts/balance.mjs` (počítač proti počítači). Čísla níže jsou z 96 partií na střední obtížnosti (3, 4 a 6 národů, čtyři typy map, povahy losované), 29. 11. 2026. Poměr výher povahy kolísá mezi běhy asi o ±0,3, takže jemné rozdíly chtějí 300 a víc partií.

## Výzkum

- **Obměna heurék mezi partiemi** (`civ6-inspirace.md`, kapitola 5). Úkoly jsou teď pevné, stejné v každé hře; při opakovaném hraní se z nich stane seznam k odškrtání. Později dva tři možné úkoly na technologii a losovat jeden při založení hry.
- **Heuréka jako okamžik.** Teď přijde jen zpráva; zvážit krátkou animaci nebo zvuk a přehled všech úkolů na jednom místě (ne jen v bublinách).
- **Úkoly heurék pro počítač.** Počítač je plní jen mimochodem; mohl by k nim cíleně směřovat (například postavit monument před Mystikou).
- **Cena podle věku světa** (Civilizace VI). Technologie z věku, kam průměrný národ ještě nedošel, je o 20 % dražší, ze staršího o 20 % levnější. V kódu je jako vypnutý přepínač `TUNE.techEra`. Samotné to tempo skoro nezměnilo (3,3 → 3,5 tahu na technologii v tazích 90–120), ale jako pomoc opozdilcům může dávat smysl spolu s heurékami.
- **Strmější ceny vyšších stupňů.** Zdražení 4. stupně o 20 % a 5.–7. o 37 % zpomalilo výzkum jen mírně (3,3 → 4,1 tahu na technologii) a při 160 tazích se pak nestíhá chrám. Příčinou zrychlování je růst vědy, ne ceny – proto se nejdřív zbrzdila věda ze staveb.
- **Zbrzdění vědy ze staveb nestačí.** Knihovna +1 věda za 3 obyvatele (dřív za 2), univerzita za 4 (dřív za 3) a akademie +15 % (dřív 25 %) snížily vědu v tahu 150 jen o desetinu (87 → 78) a tempo v tazích 90–120 z 3,3 na 3,5 tahu na technologii. Polovinu vědy dává přímo počet obyvatel (1 věda za obyvatele). Další kroky: 1 věda za dva obyvatele, nebo strmější ceny 5.–7. stupně spolu s heurékami.
- **Brzda rozlehlé říše** (`civ6-inspirace.md`, kapitoly 4 a 18: „rozlehlá říše je vždy lepší“). Po snížení vědy za obyvatele je to mírnější, ale víc měst je pořád skoro vždy lépe. Možnosti: výzkum dražší o pár procent za každé město (Civilizace V), nebo výhoda pro malou říši.
- **Náhrada za prohraný závod o Sluneční chrám** (`civ6-inspirace.md`, kapitola 3): kdo chrám rozestavěl a nestihl, dostane polovinu vložené výroby zpět (jako zlato nebo výrobu do další stavby).
- **Výzkum je po zavedení heurék skoro stejně rychlý.** Věda klesla o třetinu (v tahu 150 ze 78 na 52), ale sleva 40 % to vyrovnala: v tazích 90–120 trvá technologie 3,8 tahu místo 3,5. Skutečné zpomalení chce vyšší základní ceny 4.–7. stupně (o čtvrtinu až třetinu), jenže pak se při 160 tazích nestíhá Sluneční chrám; běžná délka hry by musela být kolem 200 tahů.
- **Projekt města na vědu** (vedle Obchodování a Slavností).
- **Tradice a délka hry.** Cena výzkumu se mění s délkou hry, cena tradic ne. V dlouhé hře se tak stihnou skoro všechny tradice; zvážit stejné škálování.

## Válka a počítač

- **Rané nájezdy.** Válečné povahy by od tahu zhruba 40 vyrážely na malá města bez hradeb se třemi jednotkami a beranidlem (teď čekají na čtyři až šest a odhad škody 1,3–1,7× obrany). K tomu mladá města s méně životy, například 120 + 10 za obyvatele místo pevných 200.
- **Dosažitelné vítězství dobytím.** Stačila by polovina cizích sídelních měst místo nadpoloviční většiny (přepínač `TUNE.seatNeed` už existuje). Dobytím končí jen jednotky partií ze sta.
- **Válku spouští chrám, ne povaha.** Z 1 713 plánů tažení bylo 1 527 reakcí na stavbu Slunečního chrámu a jen 186 z vlastní vůle; první válka má medián kolem tahu 106. Počítač by měl častěji začínat sám.
- **Další páky ve válečné větvi tradic**, vyzkoušené a zatím nepoužité: sleva na vojsko 30 % místo 15 % (sama skoro nic), útok +25 % místo +10 % (nic), pohyb se slevou 30 % dohromady (přestřeluje: dobyvatel 1,35, obránce 0,65).
- **Plošně levnější nebo silnější vojsko** (všechny vojenské jednotky o 15 % levnější, nebo o 15 % silnější): na poměr povah ani na počet dobytých měst to nemělo měřitelný vliv. Rozhoduje, jak rychle vojsko k městu dojde, ne kolik ho je.
- **Výhoda jen pro počítač** (jednotka navíc na startu nebo levnější vojsko pro válečné povahy) – zamítnuto jako berlička; řeší se pravidly, která platí i pro hráče.
- **Snížit poškození staveb při dobytí města.**
- **Učenec** je nejčastěji vyhlazená povaha (14–22 %) a přitom patří k nejúspěšnějším; malé vojsko je jeho vědomé riziko, sledovat.

## Jednotky a města

- **Bílá zeď pro Morvany.** Původní nápad byla národní hradba (víc bodů hradeb a obrany); zatím mají Kamenný akvadukt, protože síla hradeb se v kódu počítá bez ohledu na národ.
- **Národní jednotky sílí s věkem** (+20 % síly i ceny za každý věk po objevu) – vyvážení není změřené simulací; sledovat hlavně hoplíta a lovce v pozdní hře.
- **Národní stavba na kresbě města.** Vlastní ikony už mají; na mapě se město s národní stavbou zatím nijak neliší. Zvážit malý prvek u města (maják u pobřeží, kupole bazaru).
- **Šermíř a rytíř po úpravě** (šermíř 56, sekerník 52, rytíř síla 21): změřit, jestli se jednotky na železo a koně začaly stavět víc.
- **Obrana měst v pozdní hře.** Síla města roste z 14 na 47, nejlepší pěchota z 8 na 20; v tahu 130 dá trebuchet městu se 400 životy 23 za ránu. Změkčení vzorce samo počet dobytých měst nezměnilo, takže to není hlavní brzda, ale pro hráče může být pozdní obléhání zdlouhavé.
- **Ruční detaily dalších jednotek** v jemné grafice (lučištník, osadníci) po vzoru válečníka.
- **Zvýraznit i hladovějící město**, nejen město na stropu obyvatel.

## Hospodářství

- **Silnější zlato.** Příjem je 4–8 zlata za tah až do tahu 110 proti výrobě 13–62 a nákup stojí 2,6 zlata za bod výroby, takže zlato tvoří jen pár procent hospodářství. Návrh: nákup za 2,0 a tržiště +3 zlato místo +2.
- **Sluneční chrám.** Zdražení z 800 na 1 100 jen přesunulo výhry z chrámu do skóre (59 → 47 a 32 → 46), ne do dobytí. Samotná cena chrámu není řešení.
- **Obchodní cesty jsou ve hře** (30. 11. 2026; pravidla v `src/game/trade.ts`, čísla v `TRADE` v `data.ts`). Kupec (ve zvířecím světě Krosnář a jména podle druhů) po Měně dojde k jinému městu, založí cestu z města, kde vznikl, a zanikne. Výnos = 1 + vzdálenost (1 za 5 polí, nejvýš 3) + suroviny, které výchozí město nemá (nejvýš 3) + 2 za cizí město; majitel cizího cíle dostává 1. Počet cest: 1 + karavanseraje. Válka cestu ruší, přepadení na trase ji na 8 tahů zastaví (kořist 20), vodní trasa ve zvířecí zimě stojí, křečci mají +1. Na mapě tečkovaná trasa a chodící kupec (jen výjev). Počítač staví kupce v klidu a vede ho po souši; cesty mu snižují chuť k válce. V simulaci 4 partií vzniklo 3–4 cesty za hru od 70.–90. tahu s výnosem 4–9 zlata. **Co dál:** vyvážit proti slabému zlatu velkým během `balance.mjs`; počítač neumí vést kupce přes vodu ani cíleně přepadat cizí cesty (plení jen, když na trase zrovna stojí); vydry zatím nemají vlastní háček; cesty se nedají vést přes síť mezi lidmi se souhlasem (zakládají se bez ptaní). **Zamítnuto:** ruční vodění karavany tam a zpět, cesty s vypršením a obnovováním, vnitřní cesty nosící jídlo a výrobu, obchodní stanice, cesty stavějící silnice, zničení cesty přepadením (zvoleno dočasné přerušení).

## Tipy a rádce

- **Rada u jednotek ve více městech.** Když chybí vojsko, dostanou radu na stejnou jednotku všechna nečinná města; přestane se opakovat, až ji jedno město začne stavět. Lepší by bylo poradit ji jen městu s nejvyšší výrobou.
- **Vysvětlení k žárovce.** U pole rádce říká proč („Tip rádce: …“), u stavby, výzkumu a tradice ne. Krátké zdůvodnění v bublině by radám dodalo smysl (například „město je na stropu obyvatel“ nebo „na území máte koně“).

## Scénáře

Ve hře je šest scénářů (Údolí, Souostroví, Neznámá země, Souboj v průsmyku, Velká řeka, Trůnní město). Další náměty:

- **Vnitřní moře.** Prstenec pevniny kolem moře s ostrovy; ruiny na prostředním ostrově. Po souši je to k sousedovi daleko, po moři blízko, takže rozhoduje loďstvo. Potřebuje nový tvar náhodné mapy.
- **Step bez železa.** Samé pláně a pahorky, koní hojnost, železo skoro žádné, hodně barbarů a vesnic. Válčí se jízdou a lučištníky. Potřebuje jen jiné rozložení surovin a terénu.
- **Ztracené kolonie.** Každý začíná na malém chudém ostrově; za oceánem leží velký bohatý kontinent plný barbarů a kmenových vesnic. Závod o Navigaci a o první kolonii. Potřebuje tvar mapy „domovské ostrovy a nový svět“ a počítač ochotnější zakládat města za mořem.
- **Poslední hradba.** Hra o přežití: začínáte s rozvinutým městem za hradbami a každých deset tahů přitáhne větší vlna barbarů. Vyhráváte, když vydržíte do posledního tahu nebo dostavíte Sluneční chrám. Po síti se dá hrát společně proti vlnám. Potřebuje start s hotovým městem a plánovač vln.
- **Dědicové říše.** Pozdní start: každý má tři města, železný věk a malé vojsko; hra trvá 80 tahů a jde rovnou o válku a diplomacii. Potřebuje sestavení pokročilého startu (města, stavby, technologie, jednotky).

Hotové jsou Souboj v průsmyku, Velká řeka a Trůnní město. Z jejich simulací (58 partií počítače, 29. 11. 2026): v Souboji počítač skoro neválčí (0,3 války na hru, 15 ze 16 her končí skórem) – chce to útočnějšího soupeře pro dva; u Velké řeky se válčí hodně (v osmi národech 13 dobytých měst na hru); Trůnní město padne ve 22 z 24 her, poprvé kolem tahu 100–117.
- **Souboj: útočnější počítač.** Ve hře dvou národů by měl počítač průsmyky obsazovat a útočit dřív.
- **Trůnní město: vlastní vzhled města** a jméno stavby („Starý trůn“ místo Slunečního chrámu); deset tahů držení místo patnácti, pokud se ukáže, že je patnáct moc.
- **Velká řeka: souvislejší kresba toku** – řeka je na mapě místy přerušená.

## Zvířecí svět

- **Ladění zimy: dvě kola po 200 partiích na variantu** (30. 11. 2026, `node scripts/season-sweep.mjs 10`, stejné mapy i losy, 3 a 5 druhů; čísla pravidel se přepisují přes `--set`, výchozí hodnoty v `SEASON` zůstaly). Dřívější závěr ze 100 partií (Křečci 0,4 → 1,1) byl šum: na 200 partiích mají Křečci 0,5 bez období a 0,4 s nimi. Co vyšlo:
  - **Mírná zima hru počítačů nemění.** Zima 3, 5 i 7 tahů, pole −2, sklizeň +2, vlci +25 %, lišky bez léčky v zimě, jezevčí zásoby: poměry výher druhů, délka her, počet válek i obyvatel zůstávají v šumu (±0,3). Důvod: zima sahá jen na pole a těch je průměrně 1,5 na sídlo; přebytek jídla na sídlo je na jaře 4,9, v létě 5,2, na podzim 6,9 a v zimě 3,9.
  - **Sníh a led** (`winterSnow=1`: úrodná země mimo les a pole −1 jídlo; `winterSea=1`: voda −1, vydry loví dál) srazí zimní přebytek na 2,5 a sídel v záporu je 10 % místo 5 %, na výsledcích partií se to ale samo neprojeví.
  - **Mráz** (`frostbite`: ztráta zdraví za tah mimo vlastní území) je jediná páka, která mění průběh: dobytých sídel na partii 3,8 → 3,4 (mráz 10) až 3,2 (mráz 20), výher dobytím 7 % → 3–4 %, partií s drtivým náskokem vítěze 24 % → 15–18 %. Hra je klidnější a vyrovnanější.
  - **Tuhá zima 5** (zima 5 tahů + sníh + led + mráz 10): dobytí 3,0 na partii, náskok 14 %, Vydry nahoru (skóre 813 → 924, pořadí 0,42 → 0,35), Jezevci dolů (717 → 644, 0,55 → 0,63); s jezevčími zásobami, silnější vlčí smečkou a liškami bez zimní léčky se Jezevci vrátí jen zčásti (659).
  - **Pořadí druhů zima neurčuje.** Lišky vedou ve všech variantách (poměr 1,5–2,1, ø pořadí 0,27–0,31), Bobři, Křečci a Medvědi jsou všude dole (0,3–0,8). To je věc základních pravidel druhů, ne ročních období.
  - **Počítač zimu nevnímá:** podíl sídel dobytých v zimě odpovídá podílu zimy v roce (17 % při 15 %, 25 % při 25 %). Nenačasuje útok přes zamrzlou řeku ani se před zimou nestáhne z ciziny víc než dnes.
  - Žádná z 3 400 partií neskončila chybou.
- **Roční období jsou ve hře** (pravidla a stav v `ZVIRATA.md`). Měření 30. 11. 2026, zvířecí svět, 100 partií počítače se stejnými mapami se zapnutými a vypnutými obdobími (`node scripts/balance.mjs 5 --quick --world beasts`, k tomu `--no-seasons`); poměr výher s vylosovanou povahou bez období → s obdobími: Křečci 0,4 → 1,1, Jezevci 1,6 → 0,6, Vlci 1,2 → 0,8, Lišky 1,8 → 2,3, Vydry 0,8 → 1,0, Bobři 0,5 → 0,6, Medvědi 0,7 → 0,7, Sovy 0,5 → 0,5. Na druh připadá jen 17–33 partií, takže šum je kolem ±0,4: za skutečný posun lze brát nejspíš jen Křečky (zimní zásoby) a možná Jezevce; chce to 300 a víc partií. Průběh her se nezměnil (chrám 33 → 28, dobytí 5 → 3, první válka kolem tahu 101 → 103), žádná chyba za běhu.
- **Roční období – co dál.** Počítač neumí zimu využít (útok přes zamrzlou řeku, vyhnout se spícím medvědům, nenechat vojsko za mořem). Jezevci nemají k obdobím žádný vztah – nabízí se zima v chodbách (léčí se i mimo území, nebo jim pole nemrznou). Jaro a podzim mají háček jen obecný; křečkům by slušel podzimní úrok navíc. Ruční zimní kresba jehličnanů, hor a lidských měst (krysáci, svobodné kmeny) místo přebarvené; listnáče a sídla druhů už ji mají. Hlášení, proč v zimě nejde vstoupit do vody (teď to říká jen lišta a zpráva o příchodu zimy).
- **Roční období – zamítnuté varianty** (volba 30. 11. 2026): zavádět po krocích (zvoleno všechno najednou), rok natahovaný s délkou hry nebo rok o 12 tazích (zvoleno pevně 20), mírná nebo krutá zima (zvolena zima, která mění taktiku: led místo trestů).

- **Názvosloví – co zbývá** (30. 11. 2026). Po projití jmen zůstalo otevřené: Sovinec jako akademie všech druhů (soví slovo u bobrů; možná Dutina mudrců), Kopiník na kozlu (kopí jinde není, pěchota má bodce), surovina Jantar vedle měny v žaludech, „lodě“ v běžícím textu (plavidla jsou vory; náhrada středního rodu by rozbila přídavná jména). Nápověda a encyklopedie jmenují některé jednotky ve skloněném tvaru (šermíře, kopiníci, katapulty, zvědovi) – ty slovník nepřevádí; čisté řešení je skládat tyto věty ze jmen v tabulce. Zamítnuto: přejmenovat „tradice“ a „kulturu“ (pojmy pravidel, náhrada by musela držet rod i skloňování).
- **Měna – zamítnuté varianty** (volba 30. 11. 2026). Žaludy zůstávají jedinou měnou všech druhů. Zamítnuto: vlastní měna každého druhu s kurzem (kurz by musel do směny, plenění, dobývání i počítače a nepřináší rozhodnutí; druhy se mají lišit tím, jak žaludy vydělávají a utrácejí) i čistě kosmetická varianta s vlastním názvem a ikonou 1 : 1 (osm ikon ve dvou sadách, osm sad skloňování, nejasné částky ve směně). Rozdíl mezi druhy v obchodu patří spíš do obchodních stezek (viz Hospodářství).

## Hra po síti

- **Výchozí TURN servery PeerJS neexistují** (měřeno 30. 11. 2026). Adresy `eu-0.turn.peerjs.com` a `us-0.turn.peerjs.com`, které PeerJS používá, když se mu nezadá vlastní nastavení, se v DNS nepřekládají; funguje jen STUN od Googlu a seznamovací server `0.peerjs.com`. Hra tedy nemá žádnou okliku přes prostředníka: kdo sedí za přísným NATem (mobilní data, firemní síť), ten se nepřipojí a po 20 s dostane hlášku o síti. Poznat se to dá ze záznamu o spojení (tlačítko v místnosti a na obrazovce s chybou připojení): chybí cesty typu `relay` a stav ICE skončí `failed`. **Co dál:** až to záznam od skutečného hráče potvrdí, dát `peerTransport` vlastní `iceServers` s funkčním TURN serverem (vlastní coturn, nebo bezplatná úroveň některé služby – přihlašovací údaje pak budou veřejně v kódu stránky, takže jen s omezením objemu).

## Ostatní

- **Barbaři vyrážejí z tábora podle obtížnosti** (30. 11. 2026, `node scripts/barb-probe.mjs [folk|beasts] 4 12,30`: ke každému táboru se postaví cizí jednotka 1–3 pole daleko a tři kola ho obchází; počítá se, jak často je napadena). Před úpravou na obtížnosti skoro nezáleželo: jednotku dvě pole od tábora napadli do tří kol ve 39–71 % případů, tři pole daleko ve 21–67 %. Příčiny: stráž z tábora nikdy nevychází, tábor má průměrně jen 0,8 nájezdníka (strop dvě jednotky včetně stráže a místo drží i zraněný nebo zatoulaný), nájezdník raději plenil pole, po doběhnutí útočil jen do výhodné výměny a kopiníka válečníci přehlíželi úplně (hranice „příliš silný“ 1,35×).
  - **Zavedeno** (`DIFFICULTY[…].barb`): poplach – cizí jednotka v okruhu tábora (střední 2 pole, těžká a krutá 3) přivolá posily mimo běžný rytmus (po 2, na kruté po 1 tahu), dokud tábor nemá dost zdravých jednotek poblíž (2, na kruté 3); vetřelec u tábora má přednost před plením i vzdálenější kořistí; po doběhnutí udeří hned; s obtížností roste dosah (4/6/7/8), ochota k nevýhodnému boji (+0/+0/+6/+10), hranice „příliš silný“ (1,35/1,5/1,75/2×) a rytmus posil (12/9/7/6 tahů). Lehká zůstala beze změny.
  - **Výsledek** (válečník dvě pole od tábora, 12. a 30. tah, lidský svět): lehká 42 a 71 %, střední 72 a 80 % (dřív 39 a 53), těžká 77 a 83 % (65 a 60), krutá 95 a 76 % (68 a 54). Osadníci hned u tábora: střední 89 % (dřív 67), krutá 95 %. Zvířecí svět vychází stejně, jen kolem 30. tahu na těžké hůř (44 % z 9 táborů) – pronásledovatel po přesunu často nemá pohyb na útok (les, brod, jarní voda).
  - **Vyváženost** (4 × 36 partií počítače, `balance.mjs 3 --quick --only random`, střední a krutá, před a po): délka her, války, dobytá města i vyhlazené národy v šumu, žádná chyba; počítač vypálí o něco méně táborů (střední 16,0 → 14,1 součtem průměrů, krutá 18,0 → 15,5).
  - **Zamítnuto:** výpad stráže z tábora (prázdný tábor by šel vylákat a vypálit jedinou jednotkou navíc) a posily nad strop bez omezení (tábor by se nedal dobýt; při poplachu smí přerůst nejvýš o jednu jednotku).
  - **Co dál:** pronásledovatel by si mohl vybírat pole, ze kterého mu zbyde pohyb na útok; stráž by si mohla vyměnit místo se zraněným nájezdníkem; hráč zatím nevidí, že tábor vyhlásil poplach (hlášení nebo znamení nad táborem).
- **Městský stát z tábora: posádka a volba po dobytí** (30. 11. 2026).
  - **Posádka:** stráž i nájezdníci tábora při usazení nezmizí, ale odejdou za hradby (animace příchodu) a stanou se posádkou (`state.guard`, nejvýš 4). Každý přidá městu 30 % své síly – stejně jako vojsko stojící ve městě – a dva nejsilnější stojí na mapě na stráži před městem. Tábor bez jednotek dostane domobranu (válečník).
  - **Po dobytí volí dobyvatel** (okno hned po dobytí; bez rozhodnutí se město na konci tahu připojí): *připojit* = město jako dnes, výhoda státu zaniká, ostatní státy −2; *podrobit* = město si vládne dál samo a hájí ho jeho posádka, pánovi odvádí trojnásobek toho, co příteli (+6), nikomu jinému neslouží a úkoly nezadává, ostatní státy −1; *osvobodit* (jen cizí podrobený stát) = osvoboditel je rovnou spojenec, ostatní státy +1.
  - **Podmínky podrobení:** do 2 polí od města musí stát pánova bojová jednotka; po 5 tazích bez ní se stát vzbouří (varování každý tah) a 10 tahů s bývalým pánem nejedná. Pán, který na poddané zaútočí, o ně přijde hned. Kdokoli jiný je může dobýt a rozhodnout znovu.
  - **Zvířecí svět:** krysáci mají vlastní krysí podobu jednotek, svobodné kmeny jsou veverky (rezavá srst, osada v dubovém pařezu ve třech velikostech i v zimě) a veverky stojí i na stráži.
  - **Zamítnuto:** posádka jako skutečné jednotky na mapě (patřily by hráči barbarů, se kterým všichni válčí – počítač by je bral jako hrozbu, hráči by na nich sbírali zkušenosti a blokovaly by pole kolem státu); výhody státu automaticky pro toho, kdo město připojí (nebylo by co volit); osvobození i u svobodného státu (dobýt a hned propustit by byl levný způsob, jak získat spojence); volba před útokem (výsledek útoku není předem jistý).
  - **Co dál:** počítač zatím nepodrobuje (připojí, nebojovná povaha cizí poddané osvobodí) – chce to, aby uměl nechat u státu hlídku; posádka se nedoplňuje ani nepřezbrojuje; podrobený stát by mohl pánovi léčit jednotky nebo dát výhled; nové jednotky krys a veverek nemají snímky chůze; stroje a vory krysáků jsou pořád obecné; změřit ve 200 partiích, jestli se státy s posádkou dobývají znatelně hůř (krátká zkouška 36 partií bez chyb).
