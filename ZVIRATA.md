# Zvířecí svět – návrh

Svět hry Starý dub. Vznikl jako druhý svět Starého trůnu; 6. 12. 2026 se z něj stala samostatná hra a lidský svět zůstal jen ve Starém trůnu. Tento soubor drží rozhodnutí a návrh; co se udělá, přesune se do `ROADMAP.md`.

## Co je rozhodnuto (30. 11. 2026)

- **Podoba:** ~~volba světa při zakládání hry – Národy, nebo Zvířata~~. Od 6. 12. 2026 je hra jen zvířecí (samostatný repozitář `stary-dub`); přepínač světa, lidská varianta textů a pravidla bez rodů a období jsou pryč.
- **Pojetí:** zvířecí říše s kulturou (lišky s luky, jezevci v brnění, hrady a tržiště), ve stylu bajek.
- **Rozsah:** převlek a vlastní pravidla; každý druh má hrát jinak.
- **Druhy:** osm, z lesa a louky, každý naváže na jeden dnešní národ.
- **Názvy:** stavby, technologie i jednotky se ve zvířecím světě přejmenují celé.
- **Grafika jednotek:** každý druh má mít vlastní kresbu všech jednotek (asi 170 postav); půjde to po částech.
- **Postup:** nejdřív celý svět se společnou zvířecí sadou jednotek, potom vlastní jednotky druh po druhu.
- **Příběh:** vlastní zvířecí pověst.
- **Barbaři a městské státy:** krysí tlupy a svobodné nory drobných zvířat.

## Příběh

Lidé z kraje odešli a nechali po sobě prázdné vsi. Zvířata, která se od nich naučila stavět a psát, se teď přou o hvozd. Kdo dojde ve výzkumu nejdál, zahájí Projekt Starý dub: vypěstuje obří dub s obřími žaludy, které praky donesou kamkoli. Velký sněm zůstal jen v Dubové tvrzi a časem se vrátí jako věc diplomacie.

| V lidském světě | Ve zvířecím světě |
|---|---|
| Starý trůn | Starý dub |
| Sluneční chrám (div) | Velký sněm |
| Ruiny Starého trůnu | Opuštěná lidská ves |
| Barbaři, piráti | Krysí tlupy; z moře připlouvají na labutích |
| Barbarský tábor | Krysí doupě |
| Městský stát | Svobodný kmen veverek: osada v dubovém pařezu, na stráži veverky |
| Kmenová vesnice | Poustevna starého zvířete |
| Trůnní město (scénář) | Dubová tvrz se strážci |

## Druhy

Každý druh zdědí vlastnost, jednotku a stavbu svého národa (přejmenované) a k tomu dostane jedno pravidlo, které mění způsob hry. Pravidla níže jsou návrh k odsouhlasení.

| Druh | Místo národa | Zděděná vlastnost | Pravidlo, kterým hraje jinak |
|---|---|---|---|
| **Bobři** | Aurané | Farmy +1 jídlo, rychlejší růst | **Hráze.** Dělníci stavějí na říčním poli hráz: zaplaví sousední pole (+2 jídlo, pohyb přes ně stojí víc). Města smějí zakládat jen u řeky nebo u vody. |
| **Jezevci** | Kharové | Pahorkatina nezpomaluje, doly +1 výroba | **Chodby.** Města jen na pahorkatině nebo hned u ní. Mezi vlastními městy do šesti polí se jednotka přesune za jeden tah podzemím. |
| **Vydry** | Thalassové | Moře, lodě, levnější nákup | **Voda je domov.** Pozemní jednotky plavou bez nalodění a na vodě se brání normálně. Města lze zakládat i na pobřežní vodě. |
| **Lišky** | Sylvané | Les nezpomaluje, obrana v lese | **Záloha.** Liščí jednotka v lese není pro soupeře vidět, dokud s ní nesousedí; její první útok z lesa má +50 % síly. |
| **Vlci** | Tarkové | Rychlá jízda, ohrady +1 jídlo | **Smečka.** Každá sousední vlastní bojová jednotka přidává +15 % síly (nejvýš +45 %). Města nerostou přes osm obyvatel, zato osadníci stojí o čtvrtinu méně. |
| **Křečci** | Zahirové | Zlato z pouště, výhodnější obchod | **Zásoby.** Neutracené zlato nese každý tah 3 % (nejvýš 15 za tah) a nákup je o pětinu levnější; jejich pole nejdou vyplenit, ale jednotky jsou o desetinu slabší. |
| **Medvědi** | Morvané | Levnější stavby, obrana měst | **Velikost a zimní spánek.** Jednotky stojí o polovinu víc a mají o 40 % víc síly. Celou zimu spí: bojové jednotky se nehnou z místa a neútočí (bránit se smějí), každý tah se doléčí naplno, hrabáči, stěhovaví a krosnáři nespí, sídla vyrábějí o čtvrtinu méně a brání se o polovinu lépe. |
| **Sovy** | Lumenové | Věda z knihoven a chrámů, heuréky 50 % | **Křídla.** Soví jednotky létají: kopce, les, houští, řeky ani pobřežní voda je nezdrží a vidí o pole dál; zblízka jsou o desetinu slabší. |

Co je potřeba hlídat:

- Každé takové pravidlo musí umět hrát i počítač (hráze, chodby, města na vodě, zálohy). Bez toho by druh v rukou počítače hrál jako obyčejný národ.
- Vyváženost zvířecího světa se bude měřit zvlášť (`scripts/balance.mjs` se světem jako nastavením).
- Města na vodě (vydry) a neviditelné jednotky (lišky) zasahují do kreslení mapy a do mlhy; jsou nejpracnější.

## Přejmenování (ukázka)

Úplná tabulka vznikne při práci; princip je, že každá položka má ve zvířecím světě vlastní jméno a popis, pravidla zůstanou stejná.

| Lidský svět | Zvířecí svět |
|---|---|
| Válečník, Kopiník, Šermíř, Zbrojnoš | Rváč, Bodlinář, Drápník, Pancéřník |
| Lučištník, Kušník | Prakovník, Vrhač žaludů |
| Kupec | Krosnář (bobři Nůšař, jezevci Tlumokář, vydry Mušlař, lišky Handlíř, vlci Soumar, křečci Hokynář, medvědi Medonoš, sovy Brašnář) |
| Jezdec, Rytíř | Běžec, Trkač na kozlu |
| Osadníci, Dělníci, Zvěd | Stěhovaví, Hrabáči, Čenich |
| Katapult, Trebuchet, Beranidlo | Vrhač šišek, Velký prak, Kláda |
| Sýpka, Dílna, Tržiště, Knihovna | Zásobárna, Hrabárna, Trh pod lípou, Síň svitků |
| Hradby, Bašty, Akvadukt | Palisády, Trnitý val, Strouha |
| Koně, Železo (suroviny) | Kozli (k sedlání), Křemen |
| Chov zvířat, Jezdectví, Železo, Měna | Pastevectví, Sedlání, Kamenné ostří, Žaludová měna |

### Tradice

Slova „tradice“ a „kultura“ zůstávají (jsou to pojmy pravidel jako věda nebo výroba). Přejmenované jsou větve a všech šestnáct tradic; jména se nekryjí s vlastnostmi druhů, stavbami ani technologiemi.

| Větev | Lidský svět | Zvířecí svět |
|---|---|---|
| Válka → **Dráp** | Domobrana, Válečnický kodex, Kořistníci, Tažení | Stráž prahu, Zákon tesáku, Právo kořisti, Lízání ran |
| Země → **Hrouda** | Společné sýpky, Osadnický duch, Stavitelské bratrstvo, Řemeslné cechy | Plné komory, Početné vrhy, Pilné tlapky, Dílny pod kořeny |
| Učenost → **Paměť** | Písařské školy, Slavnosti, Kronikáři, Hvězdáři | Škola znamení, Zpěvy za úplňku, Pachové značky, Počtáři hvězd |
| Obchod a moře → **Stezka a proud** | Kupecké stezky, Trhovci, Námořní tradice, Rybáři | Žaludové stezky, Kramáři, Znalost proudů, Vršaři |

### Pravidla názvosloví

- **Žádné jméno dvakrát.** Jednotky, stavby, technologie, tradice, větve, povahy, vylepšení, věky a vlastnosti druhů se navzájem nekryjí (hlídá to test). Proto povaha Výbojný (dřív Rváč jako jednotka), stavba Vorárna (dřív Vorařství jako technologie) a technologie Válečný šik (dřív Smečková taktika vedle vlčí Smečky).
- **Žádné lidské jméno pro jinou věc.** Zvířecí technologie se nesmí jmenovat jako jiná lidská: Stavitelství (lidsky mosty) je zvířecky Tesařství, bývalé zvířecí „Stavitelství“ je Zemní práce.
- **Běžící text mluví zvířecky.** Od 6. 12. 2026 jsou texty zvířecí přímo v kódu; dřív je převáděl slovník ve `world.ts` (hradby → palisády, cesta → stezka, most → lávka, koně → kozli, železo → křemen, důl → lom, farma → záhon, pila → dřevárna, samotný chrám → sněm). Náhrada drží rod a číslo, kde to jde; proto jsou Palisády v množném čísle.
- **Dělníci a osadníci** se v textu jmenují podle druhu hráče ve všech pádech (Hlodáči, Kutáči, Poutníci…), ostatní jednotky jen v prvním pádě.
- **Věky:** Věk úsvitu, Věk bodců, Věk ostří, Věk sněmů, Věk krunýřů. Úkoly k heurékám mají vlastní zvířecí znění.

## Postup

1. **První kolo – celý svět.** Volba světa v nové hře, osm druhů s portréty, znaky, městy, názvy a příběhem, krysy a svobodné nory, společná zvířecí sada jednotek, přejmenování všech staveb, technologií a jednotek. Vlastní pravidla druhů podle tabulky výše, včetně počítače. Testy a simulace.
2. **Další kola – druh po druhu.** Vlastní kresba všech jednotek pro jeden až dva druhy v každém kole (hlavy, těla, zbraně podle druhu), v obou rozlišeních grafiky.
3. **Průběžně.** Vyvažování zvířecího světa, zvířecí podoba scénářů (Dubová tvrz místo Trůnního města), hudba.

## Jména jednotek podle druhu

Každý druh říká jednotkám po svém (`KIN_UNITS` v `src/game/world.ts`). Hráč vidí jména svého druhu ve výrobě, ve stromu výzkumu i v hlášeních; u cizí jednotky na mapě se ukáže jméno jejího druhu. Stroje a vory se jmenují všude stejně.

| | Stěhovaví | Hrabáči | Průzkumník | Pěšák | S bodci | Střelec | Těžký střelec | Rychlý | Těžká pěchota | V krunýři | Těžký rychlý |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Bobři | Hrázaři | Hlodáči | Potápěč | Pleskač | Kůlař | Vrhač třísek | Vrhač polen | Peřejník | Zubáč | Kůrník | Hrázný |
| Jezevci | Hloubiči | Kutáči | Slídil | Drápáč | Trnáč | Vrhač hrud | Vrhač kamení | Dusal | Drápník | Krunýřník | Pruhatec |
| Vydry | Přeplavci | Rákosníci | Proudař | Oblázkář | Mušlonoš | Vrhač mušlí | Harpunář | Kluzák | Ostrozub | Lasturník | Vírník |
| Lišky | Poutníci | Hrabáči | Čenich | Rafan | Ostnáč | Stopař | Vrhač žaludů | Úskočník | Drápník | Pancéřník | Rudochvost |
| Vlci | Kočovníci | Hrabáči | Čenich | Tesák | Ostnohřbet | Vrhač kostí | Kostěný střelec | Štvanec | Trhač | Ocelozub | Stepní vichr |
| Křečci | Spižírníci | Zrnaři | Čmuchal | Lícník | Osinář | Lícní střelec | Ořechomet | Kolař | Hryzal | Slupkáč | Zlatolíc |
| Medvědi | Brtníci | Kamenáři | Větřil | Tlapáč | Kůlonoš | Balvanář | Skalomet | Dupák | Drtič | Skalák | Hromotluk |
| Sovy | Hnízdiči | Větvičkáři | Bystrozrak | Strážce svitků | Zobáč | Brkostřel | Noční střelec | Střemhlav | Spár | Výr | Noční lovec |

(V tabulce je u každého druhu jednotka, kterou opravdu staví – tedy jeho rodová jednotka místo běžné. Běžnou takový druh nestaví a ve hře o ní nikde nečte.)

## Dobývání a plavidla podle druhu

Pravidla jsou stejná jako u strojů a lodí; liší se jméno a kresba (`kinSiege`, `kinShip` v `art/units.px.js`).

| Druh | Vrhač | Velký prak | Beranidlo | Plavidlo | Velké plavidlo |
|---|---|---|---|---|---|
| Bobři | Kácič (kácí kmen) | Stromolam | Podhryz | Plť | Plovoucí hráz |
| Jezevci | Podkopník (krumpáč a hlína) | Podkopmistr | Rozrývač | Necky | Koryto |
| Vydry | Škeblomet | Přílivový prak | Splavník | Vodní hlídka (plavci s harpunami) | Proudová stráž |
| Lišky | Šiškomet (ohnivá šiška) | Žhavomet | Podpalovač | Kánoe | Válečná kánoe |
| Vlci | Kostěný prak | Lebkomet | Kládonoš | Kožený člun | Dlouhý člun |
| Křečci | Ořechový prak | Kaštanomet | Válec | Skořápka | Tykev |
| Medvědi | Balvanomet (a národní Sosnomet) | Horotřas | Bořič | Kmen | Dvojkmen |
| Sovy | Kamenonoš (letí s kamenem) | Hromonoš | Klovač | Letka | Noční letka |

Bobři, vydry a sovy nemají převozní plavidlo, protože plavou či létají sami.

## Roční období

Jen ve zvířecím světě. Rok má dvacet tahů: jaro 6, léto 6, podzim 5 a zima 3. Hra začíná na jaře, první zima přijde ve 20. tahu (v běžné hře na 200 tahů jich je deset) a padne přesně na zimní spánek medvědů. Rok je dlouhý vždy stejně, ať si hráč zvolí jakoukoli délku hry. Čísla jsou v `SEASON` v `src/game/rules.ts`, vypínač pro měření je `TUNE.seasons`.

| Období | Co přináší |
|---|---|
| Jaro | Rozvodněné řeky: brod stojí o bod pohybu víc (mosty platí dál). |
| Léto | Nic – čas tažení. |
| Podzim | Sklizeň: každé pole dává +1 jídlo. |
| Zima | Pole −1 jídlo. Sníh: úrodná země mimo les a pole (2 a víc jídla) −1 jídlo, všem rodům. Řeky zamrznou: přejdou se bez zdržení a útok přes ně není těžší. Zamrzlé pobřeží nepustí ze souše do vody nikoho – nikdo se nenalodí, vydry a bobři neplavou, sovy nad vodu nelétají. Mimo vlastní území se jednotky neléčí. |

Kdo je na vodě, když pobřeží zamrzne, smí dál plout a přistát; lodě plují dál.

Jak rok prožívá každý druh (texty jsou v `kinSeasons` v `src/game/rules.ts`; čte je encyklopedie – karta rodu i tabulka v Pravidlech – a krátkou větu k právě běžícímu období dává `seasonKinText` na horní lištu a do zprávy o změně období). Zvláštní pravidlo má druh jen tam, kde je to tučně; ostatní řádky popisují, jak se ho týká pravidlo obecné.

| Druh | Jaro | Léto | Podzim | Zima |
|---|---|---|---|---|
| Bobři | Zase plavou; brod je zdrží jako každého. | Plavou, hráze dávají plný užitek. | Sklizeň se sčítá s hrází (+2 a +1). | **Hráze drží vodu:** záhony u řeky o jídlo nepřijdou. Do vody ze souše nemohou. |
| Jezevci | Chodby vedou pod řekami, velká voda je mezi sídly nezdrží. | Nic zvláštního. | Sklizeň jako u ostatních. | Zvláštní pravidlo nemají; chodbou se raněný vrátí mezi sídly za tah. |
| Vydry | Zase plavou; brod je zdrží jako každého. | Po vodě, kam jiní potřebují vor. | Sklizeň; kdo je za vodou, ať se vrátí. | Do vody ze souše nemohou. |
| Lišky | Stopy roztály, v lese jsou zase skryté. | Čas záloh. | Záloha platí dál. | **Stopy ve sněhu:** v lese jsou vidět i z dálky. Útok z lesa platí dál. |
| Vlci | Zimní síla pomine. | Nic zvláštního. | Příprava zimního tažení. | **Zimní smečka:** +10 % síly. |
| Křečci | Nic zvláštního. | Nic zvláštního. | Sklizeň plní spižírny. | **Zásoby:** záhony o jídlo nepřijdou. |
| Medvědi | Probouzejí se doléčení. | Nic zvláštního. | Poslední tahy výroby před spánkem. | **Zimní spánek:** vojsko se nehne a neútočí, doléčí se naplno, výroba o čtvrtinu nižší, civilní jednotky pracují. |
| Sovy | **Rozvodněné řeky přeletí.** | Létají přes řeky i pobřežní vodu. | Sklizeň; kdo je za vodou, ať se vrátí. | Nad vodu ze souše nevzlétnou; řeky přelétají dál. |

Hráč: období a zbývající tahy ukazuje horní lišta (dva tahy před zimou bliká), tah před zimou přijde varování a změnu období ohlásí zpráva. Počítač: v zimě a tah před ní stahuje raněné jednotky z cizího území dřív; zamrzlé řeky a pobřeží bere v úvahu sám přes hledání cesty a odhad boje.

Vzhled: krajina se s obdobím přemaluje celá (`paintGround` v `src/view/ground.ts`) – jarní louky kvetou, na podzim zezlátnou a leží na nich listí, v zimě je sníh s modrými stíny a podél břehu led s krami. Zimní listnáče jsou kreslené ručně jako holé větve se sněhem (`tr_rb`, `tr_r2b`, `trh_rb`, `trh_r2b` v `art/features.px.js` a `art/hd.px.js`) a každý druh má vlastní zimní kresbu sídla ve všech třech velikostech (`wkcity_…` v `art/kin.px.js`: led místo vody, sníh na střechách, kupách a skalách, holé stromy). Ostatní (kvetoucí a podzimní listnáče, sněhové čepice jehličnanů, hor a staveb, led na řekách) vzniká za běhu z letní kresby (`src/view/seasonArt.ts`). Animace (`src/view/ambient.ts`): na podzim se z lesů snáší listí, houpe se, otáčí a chvíli zůstane ležet, poryv větru ho strhne celou hrst; na jaře se sypou okvětní plátky a létá víc motýlů; v zimě sněží, z větví se sesouvá sníh a led na řekách se třpytí. Mění se i minimapa.

## Stav (30. 11. 2026)

Hotovo:

- ~~Volba světa v nové hře~~ (od 6. 12. 2026 je hra jen zvířecí).
- Osm druhů se jmény, vůdci, sídly a příběhem; krysáci místo barbarů a svobodné kmeny místo městských států.
- **Labutě jako třetí havěť** (`SWAN` v data.ts, `swanTurn` v ai.ts, `swanBite` a `swanAppetite` v rules.ts): nájezd z moře připlouvá na labuti (`u_bswan`), naloděná havěť se kreslí na labuti s jezdcem (`u_bbarbboat`). Labuť se usadí u břehu cizího území, aspoň 2 pole od sídla, a pole břehu vedle ní nejde obdělávat. Při zpracování sídla mu sežere 2 jídla za každé takové pole, ze zásoby i z přírůstku toho tahu, ne pod nulu. Sama neútočí, brání se silou 4 a zbavit se jí jde jen zabitím; zblízka na ni dosáhne i pozemní jednotka ze břehu (na vodu za ní nepostoupí), palisády na ni nestřílejí, odměna není. V zimě odpluje. Starý pirátský vor (`pirateShip`) zůstal jen kvůli rozehraným hrám.
- **Veverky jako druhá havěť** (`SQUIRREL` v data.ts, `squirrelTurn` v ai.ts): patří hráči krysáků, ale kreslí se jako veverka se žaludem (`u_bfreesquirrel`); nebojují, kradou žaludy u sídel a chycená veverka lup vydá. Sovy mají proti krysákům a veverkám +50 % síly.
- Přejmenované všechny jednotky, stavby, technologie, suroviny a národní stavby; slovník výrazů pro texty z pravidel.
- **Vlastní slovo pro sídlo** podle druhu hráče: hradiště (bobři), sklepení (jezevci), kotviště (vydry), nořiště (lišky), ležení (vlci), skladiště (křečci), zimoviště (medvědi), hnízdo (sovy); krysáci mají smetiště, svobodné kmeny sídlo. Všechna slova jsou středního rodu jako „město“, aby ve větách seděla shoda. Hráč vidí své slovo i u cizích sídel.
- **Vlastní vzhled sídel** každého druhu ve třech velikostech (`art/kin.px.js`): hradiště z klád na vodě, sklepení v kopci, kotviště na kůlech, nořiště pod stromy, ležení ze stanů, skladiště se sily, zimoviště ve skále, hnízdo ve stromě. Krysáci a svobodné kmeny mají zatím lidská města.
- **Vlastní jednotky každého druhu** (`art/units.px.js`, `KIN_ART`): vznikají z lidských kreseb, ale každý druh má své uši, čenich, znaky v srsti a ocas (bobr plochý, liška huňatý s bílou špičkou, vydra dlouhý…); jezevec má masku přes oko, křeček bílé líce, medvěd širší ramena, sova zobák, velké oko, křídla a pařáty. Krysáci a svobodné kmeny mají obecné zvíře.
- **Ručně kreslená těla všech osmi druhů** (`QUAD`, `UPRIGHT` a `KIN_HAND` v `art/units.px.js`). Čtyřnožci (vlci, lišky, medvědi, jezevci) běhají po čtyřech a výstroj nesou na hřbetě nebo v zubech; vzpřímení (sovy, křečci, bobři, vydry) drží zbraň po straně. Tělo je nakreslené jednou a každá jednotka na něj obléká svou výstroj. Sovy mají dva snímky letu.
- **Pokrývky hlavy** podle typu jednotky u křečků, bobrů a vyder (slamák, čapka, šátek s pírkem, špičatá přilba, kapuce, klobouková přilba, přilba s hřebenem, hrncová přilba, chochol) – plavající bobr či vydra se podle ní pozná, i když z vody kouká jen hlava.
- **Vory se zvířecí posádkou** místo lodí (Vor, Velký vor a převozní vor); srst posádky má barvu druhu.
- **Drobné výjevy** (`gag` v `src/view/unitAnim.ts`): nečinné zvíře si zhruba jednou za minutu a půl uleví po svém – vlk zvedne nohu, sova otočí hlavu a vyvrhne vývržek, liška myškuje, medvěd zívne, jezevec hrabe, křeček si cpe líce, bobr pleskne ocasem, vydra si pohazuje oblázkem. Vypnuté při omezených animacích.
- **Pohyb podle druhu** (`src/view/unitAnim.ts`): sovy létají (vznesou se, mávají křídly, nad vodou visí ve vzduchu), bobři a vydry ve vodě plavou (z vody kouká hlava), vlci skáčou dlouhými skoky, lišky poskakují, křečci cupitají, medvědi se kolébají, jezevci se batolí. Bobři, vydry a sovy smějí na pobřežní vodu i bez Plavby.
- Osm zvířecích portrétů vůdců; společná zvířecí sada jednotek (srst v barvě druhu, uši, čenich, ocas).
- **Pravidla druhů** (`KIN_RULES` v `src/game/rules.ts`), jak jsou opravdu ve hře:

| Druh | Pravidlo |
|---|---|
| Bobři | Záhon na poli u řeky je hráz (+2 jídlo). Druhé a další sídlo jen u řeky nebo u vody. |
| Jezevci | Druhé a další sídlo jen na pahorkatině nebo u ní. Mezi vlastními sídly do šesti polí se jednotka přesune chodbou za jeden tah. |
| Vydry | Pozemní jednotky plavou: vstup do vody je nezdrží a na vodě se brání normálně. |
| Lišky | V lese je soupeř nevidí, dokud s nimi nesousedí; útok z lesa +30 %. |
| Vlci | +15 % síly za každou sousední vlastní jednotku (nejvýš +45 %), Stěhovaví o čtvrtinu levnější; sídla potřebují k růstu o čtvrtinu víc jídla. |
| Křečci | Úrok 3 % z pokladny (nejvýš 15 za tah), nákup o pětinu levnější, pole nejdou vyplenit; jednotky o desetinu slabší. |
| Medvědi | Jednotky o polovinu dražší a o 40 % silnější. Celou zimu spí: bojové jednotky se nehnou z místa a neútočí (bránit se smějí), každý tah se doléčí naplno, hrabáči, stěhovaví a krosnáři nespí, sídla vyrábějí o čtvrtinu méně a brání se o polovinu lépe. |
| Sovy | Létají: kopce, les, houští, řeky ani voda je nezdrží, vidí o pole dál; zblízka o desetinu slabší. |

Oproti návrhu: první sídlo smí stát kdekoli (start si druh nevybírá); bobří hráz nezaplavuje sousední pole; vydry zatím nestavějí sídla na vodě; liščí útok ze zálohy platí pro každý útok z lesa (+30 % místo +50 % jen napoprvé); vlci mají místo stropu osmi obyvatel pomalejší růst. Neviditelnost lišek platí jen pro lidského hráče – počítač je „vidí“.

První simulace (96 partií počítače, poměr výher proti očekávání; ±0,3 je šum): Lišky 1,98, Vlci 1,09, Jezevci 0,91, Sovy 0,86, Medvědi 0,80, Křečci 0,55, Vydry 0,50, Bobři 0,38. Lišky jsou stejně silné i v lidském světě jako Sylvané (1,92) – to je potíž národa, ne zvířecího pravidla. Bobři proti Auranům (1,00) výrazně ztratili: omezení na sídla u vody počítači škodí.

Zbývá:

- Vyvážit Bobry (uvolnit omezení nebo přidat odměnu) a Lišky/Sylvany v obou světech.
- Počítač: neumí cíleně využívat chodby ani hráze. Zimní spánek zná jen tak, že s tažením na medvědy čeká na jaro a za medvědy válku před zimou nezačíná (`WINTER_WAIT` v `ai.ts`).
- Texty, které rozhraní skládá napřímo (bez slovníku), a nápověda. Encyklopedie je zvířecí celá (záložka Rody s pravidlem, slovem pro sídlo a rokem každého rodu, jména jednotek u jiných rodů, období v Pravidlech a v Polích); její text ke kontrole vypíše `node scripts/pedia-dump.mjs beasts <rod>`.
- Grafika: znaky druhů, vzhled krysích brlohů a sídel svobodných kmenů; potom vlastní jednotky druh po druhu.
- Sídla vyder na vodě, zaplavování polí hrází.
- Roční období: počítač neumí využít zimu k útoku přes zamrzlou řeku (spícím medvědům se od 13. 12. 2026 vyhýbá); sídla krysáků a svobodných kmenů (lidská kresba) mají v zimě jen sněhové čepice; jehličnany, hory a stavby na polích mají zimní podobu přebarvenou, ne kreslenou.
