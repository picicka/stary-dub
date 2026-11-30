# Zvířecí svět – návrh

Druhý svět hry Starý trůn: místo lidských národů spolu soupeří zvířecí říše. Tento soubor drží rozhodnutí a návrh; co se udělá, přesune se do `ROADMAP.md`.

## Co je rozhodnuto (30. 11. 2026)

- **Podoba:** volba světa při zakládání hry – Národy, nebo Zvířata. Jeden kód, jedna adresa. Světy se nemíchají: hra je celá lidská, nebo celá zvířecí.
- **Pojetí:** zvířecí říše s kulturou (lišky s luky, jezevci v brnění, hrady a tržiště), ve stylu bajek.
- **Rozsah:** převlek a vlastní pravidla; každý druh má hrát jinak.
- **Druhy:** osm, z lesa a louky, každý naváže na jeden dnešní národ.
- **Názvy:** stavby, technologie i jednotky se ve zvířecím světě přejmenují celé.
- **Grafika jednotek:** každý druh má mít vlastní kresbu všech jednotek (asi 170 postav); půjde to po částech.
- **Postup:** nejdřív celý svět se společnou zvířecí sadou jednotek, potom vlastní jednotky druh po druhu.
- **Příběh:** vlastní zvířecí pověst.
- **Barbaři a městské státy:** krysí tlupy a svobodné nory drobných zvířat.

## Příběh

Lidé z kraje odešli a nechali po sobě prázdné vsi. Zvířata, která se od nich naučila stavět a psát, se teď přou o Starý dub uprostřed hvozdu – kdo pod ním svolá Velký sněm, tomu se ostatní podřídí.

| V lidském světě | Ve zvířecím světě |
|---|---|
| Starý trůn | Starý dub |
| Sluneční chrám (div) | Velký sněm |
| Ruiny Starého trůnu | Opuštěná lidská ves |
| Barbaři, piráti | Krysí tlupy, krysí vory |
| Barbarský tábor | Krysí doupě |
| Městský stát | Svobodná nora (myši, ježci, veverky) |
| Kmenová vesnice | Poustevna starého zvířete |
| Trůnní město (scénář) | Dubová tvrz se strážci |

## Druhy

Každý druh zdědí vlastnost, jednotku a stavbu svého národa (přejmenované) a k tomu dostane jedno pravidlo, které mění způsob hry. Pravidla níže jsou návrh k odsouhlasení.

| Druh | Místo národa | Zděděná vlastnost | Pravidlo, kterým hraje jinak |
|---|---|---|---|
| **Bobři** | Aurané | Farmy +1 jídlo, rychlejší růst | **Hráze.** Dělníci stavějí na říčním poli hráz: zaplaví sousední pole (+2 jídlo, pohyb přes ně stojí víc). Města smějí zakládat jen u řeky nebo u vody. |
| **Jezevci** | Kharové | Pahorkatina nezpomaluje, doly +1 výroba | **Chodby.** Města jen na pahorkatině nebo hned u ní. Mezi vlastními městy do šesti polí se jednotka přesune za jeden tah podzemím. |
| **Vydry** | Thalassové | Moře, lodě, levnější nákup | **Voda je domov.** Pozemní jednotky plavou bez nalodění a na vodě se brání normálně. Města lze zakládat i na pobřežní vodě. |
| **Lišky** | Sylvané | Les nezpomaluje, obrana v lese | **Záloha.** Liščí jednotka v lese není pro soupeře vidět, dokud s ní nesousedí; její první útok z lesa má +50 % síly. |
| **Vlci** | Tarkové | Rychlá jízda, ohrady +1 jídlo | **Smečka.** Každá sousední vlastní bojová jednotka přidává +15 % síly (nejvýš +45 %). Města nerostou přes osm obyvatel, zato osadníci stojí polovinu. |
| **Křečci** | Zahirové | Zlato z pouště, výhodnější obchod | **Zásoby.** Neutracené zlato nese každý tah 3 % (nejvýš 15 za tah) a nákup je o pětinu levnější; jejich pole nejdou vyplenit, ale jednotky jsou o desetinu slabší. |
| **Medvědi** | Morvané | Levnější stavby, obrana měst | **Velikost a zimní spánek.** Jednotky stojí o polovinu víc a mají o 40 % víc síly. Každých dvacet tahů tři tahy spí: města nevyrábějí, ale všechno se doléčí a města se brání o polovinu lépe. |
| **Sovy** | Lumenové | Věda z knihoven a chrámů, heuréky 50 % | **Křídla.** Soví jednotky přelétají řeky a pobřežní vodu bez zdržení a vidí o pole dál; zblízka jsou o desetinu slabší. |

Co je potřeba hlídat:

- Každé takové pravidlo musí umět hrát i počítač (hráze, chodby, města na vodě, zálohy). Bez toho by druh v rukou počítače hrál jako obyčejný národ.
- Vyváženost zvířecího světa se bude měřit zvlášť (`scripts/balance.mjs` se světem jako nastavením).
- Města na vodě (vydry) a neviditelné jednotky (lišky) zasahují do kreslení mapy a do mlhy; jsou nejpracnější.

## Přejmenování (ukázka)

Úplná tabulka vznikne při práci; princip je, že každá položka má ve zvířecím světě vlastní jméno a popis, pravidla zůstanou stejná.

| Lidský svět | Zvířecí svět |
|---|---|
| Válečník, Kopiník, Šermíř, Zbrojnoš | Rváč, Bodlinář, Drápník, Pancéřník |
| Lučištník, Kušník | Prakovník, Vrhač žaludů |
| Jezdec, Rytíř | Běžec, Kopiník na kozlu |
| Osadníci, Dělníci, Zvěd | Stěhovaví, Hrabáči, Čenich |
| Katapult, Trebuchet, Beranidlo | Vrhač šišek, Velký prak, Kláda |
| Sýpka, Dílna, Tržiště, Knihovna | Zásobárna, Hrabárna, Trh pod lípou, Síň svitků |
| Hradby, Bašty, Akvadukt | Palisáda, Trnitý val, Strouha |
| Koně, Železo (suroviny) | Kozli (k sedlání), Křemen |
| Chov zvířat, Jezdectví, Železo, Měna | Pastevectví, Sedlání, Kamenné ostří, Žaludová měna |

## Postup

1. **První kolo – celý svět.** Volba světa v nové hře, osm druhů s portréty, znaky, městy, názvy a příběhem, krysy a svobodné nory, společná zvířecí sada jednotek, přejmenování všech staveb, technologií a jednotek. Vlastní pravidla druhů podle tabulky výše, včetně počítače. Testy a simulace.
2. **Další kola – druh po druhu.** Vlastní kresba všech jednotek pro jeden až dva druhy v každém kole (hlavy, těla, zbraně podle druhu), v obou rozlišeních grafiky.
3. **Průběžně.** Vyvažování zvířecího světa, zvířecí podoba scénářů (Dubová tvrz místo Trůnního města), hudba.

## Jména jednotek podle druhu

Každý druh říká jednotkám po svém (`KIN_UNITS` v `src/game/world.ts`). Hráč vidí jména svého druhu ve výrobě, ve stromu výzkumu i v hlášeních; u cizí jednotky na mapě se ukáže jméno jejího druhu. Stroje a vory se jmenují všude stejně.

| | Stěhovaví | Hrabáči | Průzkumník | Pěšák | S bodci | Střelec | Těžký střelec | Rychlý | Těžká pěchota | V krunýři | Těžký rychlý |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Bobři | Hrázaři | Hlodáči | Potápěč | Pleskač | Kůlař | Vrhač třísek | Vrhač polen | Peřejník | Zubáč | Kůrník | Hrázný |
| Jezevci | Hloubiči | Kutáči | Slídil | Drápáč | Trnáč | Vrhač hrud | Vrhač kamení | Dusal | Sekáč | Krunýřník | Pruhatec |
| Vydry | Přeplavci | Rákosníci | Proudař | Oblázkář | Mušlonoš | Vrhač mušlí | Harpunář | Kluzák | Ostrozub | Lasturník | Vírník |
| Lišky | Poutníci | Hrabáči | Čenich | Rafan | Ostnáč | Stopař | Vrhač žaludů | Úskočník | Drápník | Pancéřník | Rudochvost |
| Vlci | Kočovníci | Hrabáči | Čenich | Tesák | Ostnohřbet | Vrhač kostí | Kostěný střelec | Štvanec | Trhač | Hřivnáč | Stepní vichr |
| Křečci | Spižírníci | Zrnaři | Čmuchal | Lícník | Osinář | Lícní střelec | Ořechomet | Kolař | Hryzal | Slupkáč | Zlatolíc |
| Medvědi | Brtníci | Kamenáři | Větřil | Tlapáč | Kůlonoš | Balvanář | Skalomet | Dupák | Drtič | Skalák | Hromotluk |
| Sovy | Hnízdiči | Větvičkáři | Bystrozrak | Strážce svitků | Zobáč | Brkostřel | Noční střelec | Střemhlav | Spár | Výr | Noční lovec |

(V tabulce je u každého druhu jednotka, kterou opravdu staví – tedy i jeho národní jednotka místo běžné.)

## Dobývání a plavidla podle druhu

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

## Stav (30. 11. 2026)

Hotovo:

- Volba světa v nové hře; hra si svět pamatuje i v uložené partii (`src/game/world.ts`).
- Osm druhů se jmény, vůdci, sídly a příběhem; krysáci místo barbarů a svobodné kmeny místo městských států.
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
| Vlci | +15 % síly za každou sousední vlastní jednotku (nejvýš +45 %), Stěhovaví za polovinu; sídla potřebují k růstu o čtvrtinu víc jídla. |
| Křečci | Úrok 3 % z pokladny (nejvýš 15 za tah), nákup o pětinu levnější, pole nejdou vyplenit; jednotky o desetinu slabší. |
| Medvědi | Jednotky o polovinu dražší a o 40 % silnější. Každých dvacet tahů tři tahy spí: nevyrábějí, vše se doléčí, sídla se brání o polovinu lépe. |
| Sovy | Přelétají řeky i vodu bez zdržení, vidí o pole dál; zblízka o desetinu slabší. |

Oproti návrhu: první sídlo smí stát kdekoli (start si druh nevybírá); bobří hráz nezaplavuje sousední pole; vydry zatím nestavějí sídla na vodě; liščí útok ze zálohy platí pro každý útok z lesa (+30 % místo +50 % jen napoprvé); vlci mají místo stropu osmi obyvatel pomalejší růst. Neviditelnost lišek platí jen pro lidského hráče – počítač je „vidí“.

První simulace (96 partií počítače, poměr výher proti očekávání; ±0,3 je šum): Lišky 1,98, Vlci 1,09, Jezevci 0,91, Sovy 0,86, Medvědi 0,80, Křečci 0,55, Vydry 0,50, Bobři 0,38. Lišky jsou stejně silné i v lidském světě jako Sylvané (1,92) – to je potíž národa, ne zvířecího pravidla. Bobři proti Auranům (1,00) výrazně ztratili: omezení na sídla u vody počítači škodí.

Zbývá:

- Vyvážit Bobry (uvolnit omezení nebo přidat odměnu) a Lišky/Sylvany v obou světech.
- Počítač: neumí cíleně využívat chodby, hráze ani zimní spánek soupeře.
- Texty, které rozhraní skládá napřímo (bez slovníku), nápověda a encyklopedie.
- Grafika: znaky druhů, vzhled krysích brlohů a sídel svobodných kmenů; potom vlastní jednotky druh po druhu.
- Sídla vyder na vodě, zaplavování polí hrází.
