# Tahák pro zvířecí svět

Doplněk k `TAHAK.md`: zvířecí svět (Zvířata, „Starý dub“) má stejné jádro pravidel jako lidský, ale jiná jména, roční období a pro každý rod vlastní pravidlo, které mění způsob hry. Tady je jen to, co je jinak. Úplné znění vypíše `node scripts/pedia-dump.mjs beasts aur` (potřebuje běžící `npm run dev`); čísla jsou opsaná 1. 12. 2026 z encyklopedie a z `KIN_RULES` a `SEASON` v `src/game/rules.ts`.

Tahák vznikl z encyklopedie a kódu, ne z odehrané partie. Co se při hraní osvědčí, patří do `NAPADY.md`.

## Co zůstává stejné

Cesty k vítězství (div se jmenuje Velký sněm, 800 výroby, 15 tahů), hradiště 200 životů a střelba na 2 pole, palisády po 100 bodech, boj, šik a voj, povýšení, léčení, strategické suroviny po 2 jednotkách, strop 6 a 12 obyvatel, tradice, obchodní stezky, kontrola před koncem tahu.

## Hraní přes MCP

- Nástroj `new_game` zatím neumí zvířecí svět založit (nemá volbu světa). Partii je potřeba založit ve hře a načíst nástrojem `load`, nebo do MCP volbu doplnit.
- Příkazy používají stejná id jako v lidském světě (`warrior`, `aqueduct`, `sylv`…). Jména ve hře se liší podle rodu hráče – každý rod říká jednotkám po svém – takže se v příkazech i poznámkách držet id.

## Slovník (id → jméno ve zvířecím světě, bobří názvosloví)

| Id | Lidský svět | Zvířecí svět |
|---|---|---|
| settler / worker / trader | Osadníci / Dělníci / Kupec | Hrázaři / Hlodáči / Nůšař |
| scout / warrior | Zvěd / Válečník | Potápěč / Pleskač |
| spearman / swordsman / manatarms | Kopiník / Šermíř / Zbrojnoš | Kůlař / Zubáč / Kůrník |
| archer / crossbow | Lučištník / Kušník | Vrhač třísek / Vrhač polen |
| horseman / knight | Jezdec / Rytíř | Peřejník / Hrázný |
| catapult / trebuchet / ram | Katapult / Trebuchet / Beranidlo | Kácič / Stromolam / Podhryz |
| tower | Obléhací věž | Posed (všechny rody; obsazený ukazuje v okně hlavy posádky) |
| monument / granary / workshop | Monument / Sýpka / Dílna | Totem / Zásobárna / Hrabárna |
| library / academy / university / observatory | Knihovna / Akademie / Univerzita / Observatoř | Síň svitků / Sovinec / Vysoká síň / Hvězdná větev |
| market / bank / court / caravanserai | Tržiště / Banka / Soudní dvůr / Karavanseraj | Trh pod lípou / Žaludnice / Sněmovní pařez / Hospoda u stezky |
| walls / bastion / barracks / armory | Hradby / Bašta / Kasárna / Zbrojnice | Palisády / Trnitý val / Cvičiště / Zbrojná nora |
| aqueduct / sewer | Akvadukt / Kanalizace | Strouha / Odvodňovací stoka |
| temple / amphitheater / guildhall | Chrám / Amfiteátr / Cechovní dům | Svatyně / Zpěvná mýtina / Řemeslné doupě |
| farm / mine / lumber / road | Farma / Důl / Pila / Cesta | Záhon / Lom / Dřevárna / Stezka |
| koně / železo / zlato | | kozli / křemen / žaludy |

Technologie pro orientaci: Válečný šik = Válečnictví (šik, cvičiště), Krunýře = Zbrojířství (voj, zbrojná nora, vrhač polen), Tesařství = strouha a lávky, Zemní práce = stoka a trnitý val, Kalendář hvozdu = div. Věky: bodců 6, ostří 12, sněmů 18, krunýřů 24.

## Roční období

Rok má 20 tahů: **jaro 5, léto 5, podzim 5, zima 5** (první jaro trvá 9 tahů). Hra začíná na jaře, první zima přijde ve 20. tahu, další vždy po 20 tazích (40, 60, 80…). Tah před zimou přijde varování.

| Období | Co platí |
|---|---|
| Jaro | Řeky jsou rozvodněné: brod stojí o bod pohybu víc (tedy 2 navíc). |
| Léto | Nic neomezuje – čas tažení. |
| Podzim | Sklizeň: každý záhon +1 jídlo. |
| Zima | Záhon −1 jídlo. Řeky zamrzly: přechod bez zdržení a útok přes řeku není slabší. Pobřežní voda je led: pozemní jednotky po něm chodí a bojují jako na souši (bez Vorařství; dobývací stroje ne), plavidla v něm stojí. Oceán nezamrzá a z ledu ani ze břehu se na něj nikdo nenalodí; kdo po něm pluje, smí vystoupit. Kdo stojí na ledu při tání, je na voru. **Mimo vlastní území se nikdo neléčí.** |

Co z toho plyne pro hru:

- **Tažení plánovat na léto a podzim.** Na jaře se armáda u řek vleče. V zimě se na cizím území neléčí, takže obléhání rozdělané v 18.–19. tahu roku se v zimě vyčerpá.
- **Zima je naopak chvíle na útok přes řeku:** postih −20 % i zdržení mizí. Obránce, který spoléhá na řeku, je v zimě odkrytý.
- **Růst hradišť počítat s výkyvem jídla.** Hradiště na záhonech v zimě stojí nebo hladoví, na podzim rostou. Růst těsně před zimou dotáhnout dokoupením zásobárny nebo přeřazením polí.
- **Výsadek po moři stihnout do podzimu;** v zimě se ze souše nenalodí nikdo, ani vydry, bobři a sovy.

## Rody

Vlastnost (první věta) odpovídá lidskému národu se stejným id, pravidlo rodu (druhé) je navíc a platí jen ve zvířecím světě.

| Rod (id) | Vlastnost | Pravidlo rodu | Zima | Počítač |
|---|---|---|---|---|
| Bobři (aur) | Pole u vody +1 jídlo, růst o 15 % levnější | **Hráze:** záhon u řeky +2 jídlo. Jednotky plavou bez voru. Další sídla jen u řeky nebo vody. | Záhony u řeky o jídlo nepřijdou | Stavitel |
| Jezevci (khar) | Pahorkatina nezpomaluje, lomy +1 výroba, v kopcích +15 % | **Chodby:** sídla jen na pahorkatině nebo u ní; mezi vlastními sídly do 6 polí přesun za jeden tah | Bez výjimky | Výbojný |
| Vydry (thal) | Začínají s Vorařstvím, pobřežní vody +1 žalud, nákup o 30 % levnější | **Voda je domov:** pozemní jednotky plavou bez voru a na vodě se brání jako na souši | Po ledu chodí jako všichni, výhoda na vodě neplatí | Rozpínavý |
| Lišky (sylv) | Les nezpomaluje, lesní pole +1 výroba, v lese +25 % obrana | **Záloha:** jednotku v lese soupeř nevidí, dokud s ní nesousedí; útok z lesa +30 % | V lese jsou vidět, +30 % zůstává | Vypočítavý |
| Vlci (tark) | Rychlí útočníci +1 pohyb, ohrady +1 jídlo | **Smečka:** +15 % síly za každou sousední vlastní bojovou jednotku (nejvýš +45 %), osadníci za polovinu; sídla potřebují k růstu o čtvrtinu víc jídla | +10 % síly navíc | Výbojný |
| Křečci (zahi) | Suchá pole +1 žalud, směna surovin +1 | **Zásoby:** úrok 3 % z pokladny za tah (nejvýš 15), nákup o pětinu levnější, pole nejdou vyplenit; jednotky o 10 % slabší | Záhony o jídlo nepřijdou | Vypočítavý |
| Medvědi (morv) | Stavby o 15 % levnější, kámen +1 výroba, hradiště +25 % obrana | **Velikost a zimní spánek:** jednotky stojí o 50 % víc a mají +40 % síly; v zimě sídla 3 tahy nevyrábějí, jednotky se každý tah doléčí naplno, sídla se brání o polovinu lépe | Spí (hýbat a bojovat smějí) | Obránce |
| Sovy (lume) | Síně svitků a svatyně +2 věda a +1 kultura, heuréka −50 % | **Křídla:** přelétají řeky a vodu bez zdržení, vidí o pole dál; zblízka o 10 % slabší | Nad vodu ze souše nevzlétnou, řeky přelétají dál | Učenec |

První sídlo smí každý rod založit kdekoli; omezení bobrů a jezevců platí až pro další. Počítač o liškách v lese ví, záloha tedy funguje jen proti lidem.

Jednotky a stavby rodů (nestárnou, s každým věkem sílí):

- Bobři: Dřevovoz místo jezdce (střelba 9 na 2 pole, pohyb 4, bez kozlů); Bobří hrad místo zásobárny (+3 jídlo, +1 kultura).
- Jezevci: Sekáč místo šermíře (síla 16, bez křemene); Kutací sluj místo hrabárny (+3 výroba, nové jednotky +5 zkušeností).
- Vydry: Štítonoš místo kopiníka (síla 13, v šiku a voji +25 % obrana); Maják na kůlech místo přístaviště.
- Lišky: Stopař místo lučištníka (střelba 9, pohyb 3, rozhled 3); Posvátný háj místo totemu (+3 kultura, +1 jídlo).
- Vlci: Štvanec místo jezdce (cena 50, síla 13); Vůdcovo doupě místo cvičiště (rychlí útočníci o čtvrtinu levnější).
- Křečci: Lícní střelec místo lučištníka (pohyb 3); Velká spižírna místo trhu (+4 žaludy, +25 %).
- Medvědi: Vrhač kůlů místo katapultu (dostřel 3, střílí přes překážky); Kamenná strouha (+2 výroba).
- Sovy: Strážce svitků místo válečníka (síla 9, na vlastním území +25 % obrana); Svitkovna místo síně svitků (+4 věda, +1 kultura).

## Jak za který rod hrát a jak proti němu

- **Bobři:** zakládat podél řek, záhon na každém říčním poli (hráz +2, se Stružkami +3, na podzim +4). Rostou i v zimě. Proti nim: pozor na výsadky podél břehu bez plavidel; v zimě do vody nemohou.
- **Jezevci:** sídla do 6 polí od sebe, pak jedna armáda brání všechna a raněné jednotky se vracejí chodbou. Posádky v každém sídle nejsou potřeba – přesně případ, kdy stačí jedna pohyblivá záloha. Proti nim: útok na jedno sídlo přivolá celou armádu během tahu; rozbít nejdřív ji.
- **Vydry:** levný nákup (−30 %) dělá ze žaludů hlavní zdroj; trhy a stezky napřed. Jednotky přeplavou zátoku a obejdou obranu. Proti nim: hlídat pobřeží, v zimě je klid.
- **Lišky:** bojovat z lesa a v lese (útok +30 %, obrana +25 %, pohyb bez postihu), sídla do lesa (lesní pole +1 výroba). Proti lidem držet armádu v lese skrytou až do úderu; v zimě skrytá není. Proti nim: nestát vedle lesa, vylákat je na pláň.
- **Vlci:** držet jednotky pohromadě, tři vedle sebe dávají +45 % (v zimě +55 %) a sčítá se to s šikem a vojem. Útočit v zimě přes zamrzlé řeky. Osadníci jsou za polovinu, ale sídla rostou pomalu – víc malých sídel, ohrady. Proti nim: bít jednotky odtržené od smečky, ne smečku.
- **Křečci:** držet v pokladně kolem 500 žaludů (strop úroku 15 za tah) a nakupovat nad tuto hranici; nákup je o pětinu levnější. Jednotky jsou o 10 % slabší, bojovat tedy přesilou a střelci. Proti nim: plenit nemá smysl, pole vyplenit nejdou.
- **Medvědi:** málo drahých silných jednotek (+40 %), levné stavby. **Zimu plánovat:** celou zimu (5 tahů) bez výroby a bez útoků, takže stavby dotáhnout nebo dokoupit na podzim a tažení dokončit před zimou. Ve spánku se jednotky smějí hýbat a bránit; doma se každý tah doléčí naplno, mimo území jen ty, které stály. Proti nim: v zimě nevyrábějí ani neútočí, ale sídla se brání o polovinu lépe; v zimě jim plenit pole a vyhýbat se sídlům.
- **Sovy:** věda a kultura z levných staveb (svitkovna 58, svatyně 70) hned od začátku, řeky je nebrzdí ani na jaře. Zblízka jsou slabší, opřít obranu o střelce, palisády a Strážce svitků na vlastním území. Proti nim: jdou na div, hlídat Kalendář hvozdu a útočit dřív.

## Nesrovnalosti nalezené při čtení

- Encyklopedie v záložce Rody jmenuje jednotky rodů jmény toho rodu (Mušlonoš místo Trojzubce), v záložce Jednotky jmény hráčova rodu (Štítonoš místo Kůlaře); je to táž jednotka.

## Kontrola před koncem tahu navíc

1. Kolik tahů zbývá do zimy? Stojí raněné jednotky mimo vlastní území? Je někdo za vodou, kdo se má vrátit?
2. Je jaro a armáda má přecházet řeku? Počítat s brodem za 2 body navíc, nebo jít po lávce.
3. Využívám pravidlo svého rodu (les, smečka, chodby, hráze, pokladna, voda)? Stojí soupeř tam, kde mu jeho pravidlo pomáhá?
