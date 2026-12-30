# Starý dub – roadmapa

Co chceme ve hře udělat a v jakém pořadí. Hotové body odškrtáváme, nové připisujeme tam, kam patří podle priority.

Čísla u bodů jsou ze starších simulací počítač proti počítači (hry na 160 tahů, před Projektem Starý dub), pokud není uvedeno jinak. Slouží jako vodítko, ne jako dnešní stav: nová měření jdou do `mereni.db` (`scripts/balance.mjs --label`, čtení `scripts/mereni.mjs`).

## 1. Ověřit, co už je venku

Věci, které jsou nasazené, ale nikdo je nevyzkoušel v podmínkách, pro které jsou určené.

- [ ] **Nová pravidla v rukou člověka.** Volba vylepšení, plenění, ruční výběr hranic, větve tradic, šik a voj i koupě ze seznamu prošly testy, simulací a krátkou kontrolou v prohlížeči, ale nikdo s nimi neodehrál partii. Zajímá nás hlavně, jestli je volba záhon, nebo trhová ves opravdu rozhodnutí a jestli strop obyvatel nepřekáží.
- [ ] **Chat, zvonek a návrat k tahu mezi skutečnými počítači.** Prošly testy a zkouškou dvou panelů v jednom prohlížeči. Vyzkoušet hlavně zvonek u hráče, který má hru na pozadí, a návrat k tahu těsně před koncem kola.
- [ ] **Návrat hráče, za kterého hrál počítač.** Předání rodu počítači je vyzkoušené v prohlížeči, návrat hráče jen automatickým testem. Vyzkoušet mezi dvěma počítači: odejít, nechat počítač odehrát pár tahů a vrátit se stejným kódem.
- [ ] **Síťová hra mezi skutečnými počítači.** Zatím běžela jen na jednom stroji. Vyzkoušet různé sítě a routery, největší mapu, panel na pozadí, výpadek a návrat.
- [ ] **Souběžné tahy přes internet.** Totéž pro souběžnou hru: dva až čtyři lidé, odezva při souběhu příkazů, přechod na střídání po setkání.
- [ ] **Odehrát celou partii jako člověk.** Všechno ladění proběhlo počítač proti počítači. Zajímá nás hlavně běžná délka 200 tahů, obléhání se stroji a kládou a závěr hry s Projektem Starý dub: růst stromu, odpaly žaludových praků a kácení.
- [ ] **Nalodění strojů u počítače.** Šlo ven bez testu. Změřit ostrovní mapy před a po.
- [ ] **Jemná grafika na skutečných zařízeních.** Výchozí je „Více pixelů“ (krajina, stavby, jednotky i rozhraní ve dvojnásobném rozlišení, měkké světlo, na displeji s dvojnásobnou hustotou plátno v plném rozlišení). Výkon je změřený jen se softwarovým vykreslováním (47 proti 59 snímkům za vteřinu na celé odkryté mapě). Vyzkoušet starší notebook a telefon; podle výsledku udělat na mobilech výchozí „Méně pixelů“. Čárky mezi vodními poli se nepodařilo vyvolat – oprava (podklad pod vodou) je ověřená jen úvahou.
- [ ] **Novinky v síťové hře.** Prohazování jednotek, útok za pochodu, projekty sídel, poustevny, vorstva a okno prvního setkání jdou přes běžné příkazy, ale ve dvou prohlížečích proti sobě je nikdo nezkoušel.
- [ ] **Cesty na více tahů v rukou člověka.** Rozkaz se už neztrácí kvůli stráži brlohu o dvě pole dál ani kvůli vlastním jednotkám v cestě (čekání, objížďka) a cesta se hledá podle tahů, ne bodů pohybu. Měřeno jen na pravidlech (`tests/goto.test.ts`). Sledovat, jestli čenich procházející kolem krysáků neumírá častěji – vojenskou jednotku teď zastaví až nepřítel hned vedle.

## K otestování

Pravidla palisád a boje mají automatické testy (`tests/combat.test.ts`) a prošla krátkou zkouškou v prohlížeči. Zbývá ověřit, co testy nepokryjí.

- [ ] **Jak často počítač dobude sídlo.** Pustit `scripts/strategy.mjs --base`: sídla s palisádami a bez nich. Stroje po přesunu nestřílejí, útok stojí pohyb a léčení na nepřátelském území je pomalejší – počítač o tom při plánování výprav neví.
- [ ] **Počítač a stroje.** Ověřit, že se stroji dojede, počká tah a pak pálí, a že na opevněná sídla vozí kládu.
- [ ] **Výbojný rod začíná pozdě.** Tažení je přestavěné (pochod v míru, seřadiště před sídlem, větší výprava se stroji, výzkum a tradice směrem k vojsku) a výbojný rod ve starém měření získal 0,87 sídla na partii místo 0,60; polovina výprav končila dobytím. První výprava ale vyrážela až kolem 109. tahu, protože v 50. tahu měl jen 5 jednotek a 8 obyvatel. Bez rychlejšího raného hospodářství nebo menších raných výprav se dřív nedostane.
- [ ] **Animace střelby.** Střely letí obloukem, šiška ze stroje vysokým obloukem, totéž u střelby sídla. V prohlížeči střelba proběhla bez chyb, let střel jsme ale neviděli.
- [ ] **Spánek ve skutečné partii.** Jednotka má spát, dokud ji neprobudí viditelný nepřítel do dvou polí; o probuzení přijde zpráva. Pokud se bude budit i bez zprávy, je příčina jinde.
- [ ] **Zobrazení sídla.** Dva proužky nad sídlem a v jeho okně, náhled útoku „palisády −X, obránci −Y“, zpráva o ztrátách na začátku tahu – i ve hře po síti a u jednoho počítače.
- [ ] **Starší uložené hry.** Sídlo s více než 200 životy se má srovnat na 200.
- [ ] **Jak se to hraje.** Jestli nejsou opevněná sídla proti pěším bez klády příliš tvrdá a jestli výhled střelců a cena útoku nejsou otravné.
- [ ] **Svobodné kmeny ve skutečné partii.** Pravidla mají testy (`tests/states.test.ts`) a v prohlížeči jsme viděli sídlo kmene, odpočet u brlohu a okno s darem v žaludech. Zbývá ověřit: jestli první kmeny kolem 60. tahu nepřicházejí pozdě nebo brzy, jestli jsou úkoly splnitelné a výhody (+2 a +4) stojí za námahu, darování jednotky u sídla, útok s potvrzením a chování ve hře po síti.
- [ ] **Obtížnost v rukou člověka.** Čtyři stupně; pravidla mají testy (`tests/difficulty.test.ts`). Ověřit v partii, jestli je lehká opravdu lehká a těžká těžká jinak než množstvím jednotek.
- [ ] **Svobodné kmeny a vyváženost.** Krátká zkouška šesti partií počítačů proběhla bez chyb (vznikly vždy čtyři kmeny, jeden až dva padly). Brlohy, které se usadí, přestanou posílat nájezdníky, a výbojný počítač kmeny občas dobývá – ověřit dlouhou simulací, co to dělá s výsledky.

## 2. Vyváženost

- [ ] **Doladit čísla po velké přestavbě pravidel.** Pole, výzkum, kultura a šik šly ven najednou. Na doladění:
  - Dobývání se nezlepšilo, i když počítač jednotky spojuje a plení. Zjistit proč; souvisí s body níže.
  - Rodů, které dohrají s jediným sídlem, bylo po přestavbě dvakrát víc (43 z 920 proti 20). Sídla jsou dál od sebe a místa je méně; zvážit větší mapy nebo mírnější hodnocení míst.
  - Tradic vycházelo kolem 7 za hru, cíl bylo 8. Přeměřit na 200 tazích.
  - Hranice po zdražení na 8 + 2 za pole: sídelní město mělo ve 40. tahu 6 polí navíc a na konci 22, ostatní sídla 16. Ověřit v partii člověka, jestli je to už dost pomalé.
- [ ] **Dobytí jako cesta k vítězství.** Ve starém měření jím končilo 7 partií z 200, jen na pevnině. Válečná mašinerie počítače dozrála až kolem 100. tahu. Možnosti: dřívější a větší tažení, nebo mírnější podmínka pro hry šesti a osmi rodů.
- [ ] **Výbojný je nejslabší povaha.** Vyhrával pětkrát méně, než by odpovídalo rovným šancím (poměr 0,2), učenec 1,8krát víc. Dobývá, ale nevyhrává. Přeměřit s Projektem Starý dub.
- [ ] **Klády umírají po stovkách.** Stroje už stojí na jednom poli s pěšími a palisády na krytý stroj nemíří. V 16 partiích útočných povah se stavělo o čtvrtinu méně klád (295 → 211) a stroje 73 % tahů jely s pěšími, jenže sídel padlo méně (135 → 117) a útoků zblízka na sídla bylo méně (1 740 → 1 548). Zjistit proč: stroj se do obležení nepočítá a počítač ho k pěším dováží až po jejich tahu.
- [ ] **Posed se nevyužívá.** Počítač ho staví, ale z posedu vedlo jen 29 z 1 548 útoků zblízka na sídla – dojede pozdě, nebo k jednotce, která pak útočí odjinud.
- [ ] **Nerovné starty na ručních mapách.** V Údolí vyhrávalo jedno startovní místo výrazně častěji než jiné. Měření je starší než úpravy stromu a obléhání, nejdřív ho zopakovat.
- [ ] **Raná válka.** Před 60. tahem nepadlo skoro žádné sídlo, i když kláda je dostupná od Bodců.

## 3. Hratelnost

- [ ] **Obtížnost – co zbývá.** Dřívější a líp složená výprava na těžké (souvisí s body Raná válka a Výbojný rod začíná pozdě) a chytřejší hospodaření: koupě toho, co zrovna chybí, a soutěž o svobodné kmeny.
- [ ] **Setkání při souběžných tazích.** V kole, kdy se dva hráči potkají, ještě oba dotáhnou zároveň a mohou si ve stejnou chvíli vyhlásit válku. Rozhodnout, jestli to vadí.
- [ ] **Průzkum mapy počítačem.** V některých partiích se rody nepotkají do konce hry.
- [ ] **Animace cizích tahů při souběžné hře.** Teď se jednotky jen přesunou; zvážit krátkou animaci toho, co hráč vidí.
- [ ] **Přátelský pozdrav při prvním setkání.** Okno teď nabízí jen dar a diplomacii; zvážit malý bonus ke vztahu za pozdrav (zásah do vyváženosti a síťové hry).
- [ ] **Útok za pochodu bere nejbližší pole,** ne to nejvýhodnější pro boj (pahorkatina, les).
- [ ] **Průjezdní bod pro rozkaz Stezka do….** Trasu dnes volí hra sama; na trase ale záleží (stezka v lese a pahorkatině trvá déle, lávka přes řeku je rozhodnutí). Shift a klik by trasu vedl přes zvolené pole.

## 4. Obsah

- [ ] **Svobodné kmeny – co zbývá.** Úkol „propojit se stezkou“ (chce stezky přes cizí území) a zapojení spojeneckého kmene do války (zatím záměrně ne).
- [ ] **Terasy na pahorkatině.** Druhá volba vedle lomu: jídlo místo výroby, až se Stružkami, práce na 6 tahů. Jen pokud volba záhon, nebo trhová ves hru opravdu zlepšila.
- [ ] **Koupě pole za žaludy.** Hráč si pole koupí hned, cena roste se vzdáleností od sídla. K rozhodnutí.
- [ ] **Síla zlatého věku.** Je odměnou za první vstup do věku i za dokončenou větev tradic a možná je na to slabý (+1 výroba, žaludy a kultura v sídle na 10 tahů). K rozhodnutí.

## 5. Úklid

- [ ] **Přepínače pro simulace (`TUNE`).** Zbývá `seatNeed` a `conquestTurns`, dokud není rozhodnuto o podmínce dobytí.
- [ ] **Rozdělení největších souborů.** Z `hud.ts` jsou venku okna diplomacie, nápověda a nastavení, z `MapScene.ts` data mapy, výroba textur, animace jednotek a drobný život. Zbývá `rules.ts` (3 800 řádků), `hud.ts` (2 750 řádků) a `MapScene.ts` (2 700 řádků).
- [ ] **Jednotky v původním pixel artu jsou do jemné grafiky převedené automaticky** z kresby 20 × 20 (vyhlazení hran, světlo a stín, jemnější oči). Tabulka rozměrů v `art/hd2.px.js` se musí opravit ručně, když se změní velikost zdrojového obrázku. Malované kresby se to netýká.
