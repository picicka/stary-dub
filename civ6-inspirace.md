# Civilization VI: přehled mechanik jako inspirace pro vlastní civilizační hru

Zdroj: Civilization Wiki na Fandomu, kategorie [Category:Civilization VI](https://civilization.fandom.com/wiki/Category:Civilization_VI), načteno 27. 11. 2026.

## Jak tento dokument číst

- Kategorie obsahuje 168 položek: 115 stránek a 53 podkategorií. Prošel jsem zhruba 55 klíčových stránek o herních systémech. Seznamy (jednotky, budovy, divy, vůdci), achievementy, hudbu a modding jsem vynechal, protože pro návrh hry mají malou hodnotu.
- Z každé stránky jsem bral jen úvodní část (asi 4000 znaků), takže detailní tabulky a vzorce tu nejsou.
- Části **Co hra dělá** shrnují to, co říká wiki. Části **Poučení** jsou moje vlastní designové úvahy, ne tvrzení wiki. Wiki mechaniky popisuje, ale nekritizuje, takže "chyby jiných" jsou moje interpretace toho, jak systémy fungují.
- Nenačetly se mi stránky Culture, Great People, Government, Appeal, War weariness, Starting bias a Suzerain. Combat a Governor jen z úvodu. Kde o nich píšu, je to jen z odkazů na jiných stránkách.

## Obsah

1. Základní rámec hry
2. Mapa, terén a zdroje
3. Města, čtvrti a sousedství
4. Růst města: bydlení, vybavenost, loajalita
5. Dva stromy výzkumu a boosty
6. Vláda a karty politik
7. Ekonomika: zlato, víra, obchod, energie
8. Jednotky, pohyb a boj
9. Diplomacie
10. Městské státy
11. Náboženství
12. Věky, éry a historické okamžiky
13. Klima a katastrofy
14. Kultura, turismus a velká díla
15. Podmínky vítězství
16. Obtížnost a AI
17. Herní módy a DLC model
18. Souhrn: co převzít a čemu se vyhnout
19. Struktura kategorie na wiki

---

## 1. Základní rámec hry

**Co hra dělá**

- Tahová 4X strategie z roku 2016, hlavní designér Ed Beach. Dvě velká rozšíření: Rise and Fall (2018) a Gathering Storm (2019), potom dvě série menších DLC (New Frontier Pass, Leader Pass).
- Hlavní změny oproti pátému dílu: města zabírají více políček (čtvrti), stavitelé s omezeným počtem použití místo trvalých dělníků, druhý výzkumný strom pro kulturu, boosty výzkumu, vlády skládané z karet, agendy AI vůdců, silnice vznikající automaticky po obchodních trasách, spojování jednotek do sborů a armád.
- Deklarovaný záměr diplomacie: čím je civilizace vyspělejší, tím méně je válka běžným stavem věcí.
- Záměr rozšíření Rise and Fall podle designéra: dynamické říše, hranice které se přelévají, města měnící loajalitu, a více vyprávění přes historické okamžiky.

**Poučení**

- Základní hra vyšla s jasnou ústřední myšlenkou (mapa jako hrací deska města). Rozšíření pak přidávala vždy jedno téma: vzestup a pád, potom klima. To je dobrý vzor: jedno silné téma na vydání.
- Riziko: každé rozšíření přidalo další měnu a další obrazovku. Výsledná hra má velmi mnoho souběžných systémů a nový hráč se v nich ztrácí.

## 2. Mapa, terén a zdroje

**Co hra dělá**

- Šestiúhelníková mapa, šest velikostí, obvykle válcová (přetáčí se východ a západ, na severu a jihu led). Velikost mapy určuje počet hráčů, městských států, náboženství, přírodních divů a kontinentů.
- Políčko se skládá ze tří vrstev: základní terén (pláně, louky, poušť, tundra, sníh), prvek terénu (les, džungle, močál) a zdroj. Kopce jsou varianta terénu, ne prvek, a přidávají produkci.
- Pevnina se logicky dělí na kontinenty, i když je spojená. Důvod je čistě herní: některé efekty se vážou na "jiný kontinent".
- Generátor se snaží o věrohodnost: hory obklopené kopci, v Gathering Storm pohoří a sopky na zlomech mezi kontinenty, záplavové nivy kolem řek.
- Zdroje čtyř typů: bonusové, luxusní, strategické a artefakty. Všechny se umístí při generování mapy. Každý kontinent má vlastní sadu čtyř luxusních zdrojů. Strategické zdroje jsou na začátku neviditelné a odhalují se výzkumem.
- Přírodní divy: 2 až 7 podle velikosti mapy, nejméně 8 políček od sebe, zvyšují atraktivitu okolí. Průchozí divy dávají výnosy samy, neprůchozí je dávají sousedním políčkům.
- Kmenové vesnice: první příchozí dostane náhodnou odměnu ze sedmi kategorií, nejsilnější odměny jsou dostupné až po 40. tahu.

**Poučení**

- Unikátní luxusní zdroje podle kontinentu jsou jednoduchý a účinný důvod k obchodu a expanzi. Stojí za převzetí.
- Skryté strategické zdroje znamenají, že kvalita startovní pozice se ukáže až později. Vytváří to napětí, ale také pocit nespravedlnosti. Zvaž nějakou kompenzaci pro hráče, kterému nic nevyšlo.
- Kmenové vesnice jsou čistá náhoda v nejcitlivější fázi hry. Omezení silných odměn podle tahu je záplata. Lepší je navrhnout odměny tak, aby byly srovnatelně hodnotné.

## 3. Města, čtvrti a sousedství

**Co hra dělá**

- Město tvoří centrum a čtvrti postavené na okolních políčkách. Specializované čtvrti (věda, kultura, víra, obchod, armáda a další) odemykají své budovy, které fyzicky stojí v nich.
- Počet specializovaných čtvrtí omezuje populace města. Některé čtvrti (akvadukt, přehrada, kanál, sídliště, kosmodrom) se do limitu nepočítají.
- Čtvrť nahradí výnos políčka a nejde odstranit ani přesunout bez zničení města.
- Bonusy za sousedství: čtvrť dostává výnosy podle toho, co je na šesti okolních políčkách. Tři úrovně: velký (+2), standardní (+1) a malý (+0,5, zaokrouhluje se dolů a počítá se zvlášť pro každý typ prvku). Nezáleží na tom, komu sousední prvek patří. Bonusy se průběžně přepočítávají.
- Budovy v jedné čtvrti tvoří hierarchii (knihovna před univerzitou). Některé se vzájemně vylučují (kasárny nebo stáje). Budovy nejde prodat ani zbourat.
- Pokročilé budovy mají regionální dosah: továrna nebo zoo ovlivní všechna města s centrem do 6 políček.
- Divy světa zabírají vlastní políčko a mají požadavky na terén a sousedství. Kdo závod o div prohraje, dostane zpět polovinu vložené produkce.
- Minimální vzdálenost center měst je 4 políčka (přes vodu 3). Centrum města má zaručený minimální výnos 2 jídla a 1 produkce.
- Vylepšení políček staví stavitel okamžitě, ale má omezený počet použití. Vylepšení jde kdykoli nahradit, čtvrti a divy ne.

**Poučení**

- Tohle je nejsilnější nápad hry: mapa není kulisa, ale skládačka. Každé město je jiné, protože má jiný terén.
- Nevratnost umístění čtvrti je dvousečná. Dává rozhodnutím váhu, ale trestá nováčky, kteří neznají pozdější budovy a divy. Hráči si nakonec plánují celé město předem pomocí značek na mapě. Pokud jdeš touto cestou, dej hráči do hry plánovací nástroj a ukaž mu budoucí možnosti.
- Půlbodové bonusy se zaokrouhlováním podle typu jsou matoucí. Celá čísla by stačila.
- Vracení části produkce za prohraný div je dobrá drobnost, která zmírňuje frustraci.
- Stavitelé s nabitími odstranili nudnou automatizaci dělníků z dřívějších dílů. Každé použití je rozhodnutí.

## 4. Růst města: bydlení, vybavenost, loajalita

**Co hra dělá**

- **Bydlení** je měkký strop populace. Když se město blíží kapacitě, růst zpomaluje a nakonec se zastaví, ale populace neubývá. Na začátku závisí hlavně na sladké vodě, později na budovách, vylepšeních a politikách.
- **Vybavenost** (amenities) je spokojenost počítaná pro každé město zvlášť. Potřeba roste s populací (v Gathering Storm zhruba jedna na každé dva obyvatele). Každý unikátní luxusní zdroj dá +1 až čtyřem městům, další kopie téhož zdroje nepomáhají, takže se hodí na výměnu. Zábavní čtvrti mají regionální dosah. Při vzpouře se kolem města objevují povstalci.
- **Loajalita** (od Rise and Fall) má hodnotu 0 až 100 a čtyři stavy s rostoucími postihy na růst a výnosy. Při nule se město odtrhne jako svobodné město. Hlavním faktorem je tlak obyvatel okolních měst do 9 políček, slábnoucí o 10 % za políčko, násobený věkem civilizace (temný 0,5, normální 1, zlatý 1,5). Guvernér ve městě přidává +8 za tah.
- **Guvernéři**: sedm postav s vlastními stromy schopností, přiřazují se k městům.

**Poučení**

- Spokojenost po městech místo globální (jak to měl pátý díl) nepenalizuje expanzi celé říše. Následek je, že rozlehlá říše je téměř vždy lepší než kompaktní. Pokud chceš, aby malá říše byla životaschopná, potřebuješ jinou brzdu.
- Loajalita elegantně řeší staré problémy: agresivní zakládání měst uprostřed cizího území a držení dobytých měst daleko od domova. Navíc propojuje populaci, věky a guvernéry do jednoho čísla.
- Bydlení a vybavenost jsou dvě oddělené brzdy růstu se dvěma sadami zdrojů. Zvaž, jestli nestačí jedna.

## 5. Dva stromy výzkumu a boosty

**Co hra dělá**

- Technologie pohání věda, občanské nauky (civics) pohání kultura. Oba stromy běží souběžně od prvního tahu. Technologie dávají jednotky, budovy a infrastrukturu, občanské nauky dávají vlády, politiky, diplomatické možnosti a jemnější vojenské prvky.
- Stromy obsahují slepé větve, které není nutné zkoumat.
- Boosty: skoro každá technologie a nauka má úkol, jehož splnění přidá velkou část ceny (50 %, od Rise and Fall 40 %). Příklad: postavení lomu urychlí zdivo. Boost funguje jen jednou. Další zdroje boostů jsou vesnice, velké osobnosti, špionáž a aliance.
- Cena výzkumu se liší podle světové éry: položky ze starších ér jsou o 20 % levnější, z novějších o 20 % dražší.
- Pod stromem je lišta ukazující, kde jsou ostatní civilizace.

**Poučení**

- Rozdělení stromu dává kultuře skutečný účel a umožňuje vyhrát bez vědecké dominance.
- Boosty jsou skvělé v první hře, protože odměňují to, co děláš na mapě. Při opakovaném hraní se z nich stává seznam úkolů, který se odškrtává pořád stejně. Firaxis to později řešil módem s náhodně zamíchanými stromy. Pokud boosty převezmeš, zvaž variabilitu od začátku: více možných podmínek na jednu technologii nebo náhodný výběr při startu.
- Korekce ceny podle světové éry je jednoduchý mechanismus pro dohánění zaostávajících a brzdění utíkajících.

## 6. Vláda a karty politik

**Co hra dělá**

- Vláda určuje počet a typy slotů. Karty jsou čtyř typů: vojenské, ekonomické, diplomatické a žolíkové. Žolíkový slot pojme kartu libovolného typu.
- Karty se odemykají v občanském stromu a dají se měnit při dokončení každé nauky. Starší karty zastarávají a nahrazují je silnější, často s přísnější podmínkou.
- Mnoho karet funguje jen při určité činnosti (stavba divu, výcvik jednotek).

**Poučení**

- Proti trvalým sociálním politikám z pátého dílu je to pružný systém, který reaguje na situaci. Jednoduše se vysvětluje (karty do slotů) a snadno rozšiřuje.
- Odvrácená strana: optimální hra znamená přehazovat karty těsně před dokončením stavby nebo nákupem. Wiki sama popisuje triky typu "nasaď kartu, vyber bonus, zase ji sundej". To je mikromanagement, ne strategie. Zvaž poplatek za změnu, odklad účinku nebo méně častou možnost výměny.

## 7. Ekonomika: zlato, víra, obchod, energie

**Co hra dělá**

- **Zlato**: platí údržbu jednotek, budov a čtvrtí, nákup jednotek, budov a políček, a obchod s ostatními. Údržba jednotek roste s érou. Cena civilních jednotek roste s každým nákupem.
- **Víra**: druhá měna. Nic ji neutrácí automaticky. Kupují se za ni náboženské jednotky, některé vojenské jednotky, velké osobnosti a za určitých podmínek i osadníci nebo celé čtvrti. Má smysl i pro hráče bez vlastního náboženství.
- **Obchodní trasy**: počet omezuje obchodní kapacita, která roste hlavně s počtem měst s obchodní čtvrtí nebo přístavem. Trasy dávají výnosy, automaticky staví silnice a zvyšují diplomatickou viditelnost.
- **Energie** (Gathering Storm): pozdní budovy potřebují elektřinu, jinak jedou asi na třetinu výkonu. Město je buď napájené celé, nebo vůbec. Elektrárny spalují uhlí, ropu nebo uran ze zásob, mají regionální dosah a produkují CO2. Obnovitelné zdroje přicházejí později.
- **Diplomatická přízeň** (Gathering Storm): další měna, viz kapitola 9.
- **Projekty**: město může místo stavby přeměňovat produkci na jiné výnosy a body velkých osobností.

**Poučení**

- Silnice z obchodních tras odstraňují nudnou ruční stavbu a dávají obchodu prostorový význam. Rozhodně stojí za převzetí.
- Víra jako univerzální druhá měna funguje dobře, protože má mnoho smysluplných využití.
- Počet měn postupně narostl (zlato, víra, přízeň, vliv u městských států, body velkých osobností několika druhů, zásoby strategických zdrojů). Každá další měna má být odpovědí na konkrétní problém, ne jen další ukazatel.
- Energie spojuje pozdní ekonomiku s klimatem a dává strategickým zdrojům druhé využití, což je dobrá vazba mezi systémy. Pravidlo "všechno nebo nic" na úrovni města je ale tvrdé a špatně čitelné.

## 8. Jednotky, pohyb a boj

**Co hra dělá**

- Jedna vojenská jednotka na políčko, ale podpůrné a civilní jednotky se s ní mohou sdílet a civilisty lze doprovázet.
- Spojování: dvě stejné jednotky tvoří sbor (+10 k síle), tři armádu (+17). Údržba je nižší než u samostatných jednotek.
- Pohyb: cena se platí před vstupem na políčko, takže na kopec potřebuješ plné 2 body. Jednotka s plným pohybem se ale vždy pohne aspoň o jedno políčko. Členitý terén proto výrazně zpomaluje.
- Zkušenosti a povýšení: zisk závisí na poměru sil, je zastropovaný na 8 za bitvu a boj s barbary po prvním povýšení dává jen 1.
- Barbaři vycházejí z táborů, které vznikají mimo dohled. Tábor vyšle zvěda, a když zvěd najde cíl, následuje nájezd. Tábory jsou tří typů (pěší, jízdní u koní, námořní na pobřeží). Barbaři získávají technologie, jakmile je má polovina civilizací.
- Špioni: omezený počet, přesouvají se mezi městy bez pohybu po mapě, plní mise podle čtvrtí v cílovém městě, získávají úrovně a povýšení. Slouží i k obraně vlastních měst.

**Poučení**

- Sbory a armády řeší pozdní zahlcení mapy jednotkami bez návratu k neomezenému stohování. Dobrý kompromis.
- Platba pohybu předem dává terénu váhu, ale hráče často překvapí a pohyb pak působí těžkopádně. Pravidlo o zaručeném jednom políčku je nutná pojistka.
- Barbarský zvěd je výborný příklad telegrafování: hráč vidí hrozbu přicházet a může jí zabránit. Raná agresivita barbarů ale umí zničit start, proto potřebuje nastavitelnou intenzitu.
- Strop zkušeností proti barbarům brání farmení, což je dobře.

## 9. Diplomacie

**Co hra dělá**

- **Agendy**: každý AI vůdce má jednu veřejnou historickou agendu a skrytou, kterou lze odhalit špionáží. Vůdce je přátelštější k těm, kdo jeho agendu respektují.
- **Úrovně vztahu**: od spojence přes deklarované přátelství a neutralitu po nepřátelství, každý faktor je vidět jako číslo.
- **Diplomatická viditelnost a drby**: informace o soupeřích nejsou zadarmo. Viditelnost má pět úrovní a zvyšují ji delegace, ambasády, obchodní trasy, technologie a špioni. Vyšší úroveň dává podrobnější zprávy a také bojový bonus (+3 za každou úroveň rozdílu).
- **Aliance** (od Rise and Fall): pět typů (výzkumná, vojenská, ekonomická, kulturní, náboženská), tři úrovně rostoucí s časem a obchodem. Od každého typu jen jedna. Trvá 30 tahů a pak se obnovuje.
- **Křivdy** (grievances, Gathering Storm): skóre vedené pro každou dvojici civilizací. Agrese křivdy přičítá, mimo válku časem vyprchávají. Kdo má křivdy na své straně, může odvetu vést bez odsouzení ostatních. Nahradilo to dřívější plošný postih za válčení.
- **Světový kongres** (Gathering Storm): od středověku každých 30 tahů. Hlasuje se o dvou rezolucích, každá má dva opačné výsledky a volitelný cíl. Hlasy se kupují diplomatickou přízní. Přízeň plyne z vlády, suzerenity, aliancí a kooperativního chování, a dá se s ní obchodovat.
- **Mimořádné situace** (emergencies): když někdo udělá něco závažného (dobude městský stát, konvertuje svaté město), ostatní se mohou spojit proti němu s časovým limitem 30 tahů a odměnou pro vítěznou stranu.

**Poučení**

- Agendy dávají AI čitelnou osobnost. V praxi ale často vedou k tomu, že vůdci hráče kárají za věci, které hráč nemůže rozumně ovlivnit. Agenda má reagovat na vědomá rozhodnutí hráče, ne na okolnosti.
- Křivdy jsou výrazně lepší model než plošný postih za válku: oběť agrese má morální právo na odvetu. Stojí za převzetí od první verze.
- Viditelnost jako zdroj je zajímavá, ale schovávat za ni základní informace (proč mě vůdce nemá rád) je frustrující.
- Mimořádné situace jsou mechanismus proti utíkajícímu vůdci. Princip je správný, koalice AI ale musí být schopná úkol skutečně splnit, jinak z toho má cíl jen odměnu navíc.
- Náhodné rezoluce kongresu, o kterých hráč nerozhoduje, působí jako událost, která se mu děje, ne jako nástroj. Dej hráči možnost rezoluci navrhnout.

## 10. Městské státy

**Co hra dělá**

- Samostatné jednoměstské entity, které nesoupeří o vítězství. Mají typ (vojenský, vědecký, obchodní a další) a každý má unikátní bonus pro svého suzeréna.
- Vliv se získává vyslanci. Vyslanci nezanikají časem, na rozdíl od ubývajícího vlivu v pátém dílu. Zdroje vyslanců: body vlivu z vlády, první kontakt, úkoly, občanské nauky, karty politik.
- Prahy 1, 3 a 6 vyslanců dávají stupňované bonusy. Civilizace s nejvíce vyslanci je suzerén a získá unikátní bonus, otevřené hranice a vojenskou podporu.
- Městský stát lze dobýt a jiný hráč ho může osvobodit, za což dostane vyslance.

**Poučení**

- Vyslanci bez úbytku odstranili únavné udržování vlivu penězi. Úkoly dávají drobné krátkodobé cíle.
- Unikátní bonusy suzeréna dělají z každého městského státu něco, o co stojí za to bojovat nebo co stojí za to chránit.

## 11. Náboženství

**Co hra dělá**

- Panteon za 25 víry dává malý bonus vázaný většinou na terén a nepřepisuje ho cizí náboženství.
- Náboženství zakládá velký prorok. Počet náboženství je omezený (polovina výchozího počtu hráčů plus jedno), takže jde o závod.
- Náboženství se skládá z vybraných věrouk. Město konvertuje, když náboženství vyznává nadpoloviční většina obyvatel.
- Náboženské jednotky (misionáři, apoštolové, inkvizitoři) se kupují jen za víru, cena roste s každým nákupem. Mohou vstupovat do uzavřených hranic. Existuje teologický boj mezi jednotkami a náboženské vítězství.

**Poučení**

- Skládání náboženství z věrouk je oblíbená a znovuhratelná část.
- Tvrdý limit počtu náboženství znamená, že na vyšší obtížnosti hráč často žádné nezaloží a celý systém pro něj skoro zmizí. Zvaž, aby opozdilec dostal aspoň slabší variantu.
- Náboženské vítězství vyžaduje posílat po mapě desítky jednotek. Je to pracné a pro soupeře otravné. Pasivnější šíření (tlak, obchod) s několika klíčovými zásahy by bylo příjemnější.

## 12. Věky, éry a historické okamžiky

**Co hra dělá**

- Osm ér, devátá přidána v Gathering Storm. Od Rise and Fall existuje světová éra podle průměrného postupu všech civilizací, vedle individuální éry každé z nich.
- Během světové éry sbírá civilizace skóre za historické okamžiky (první setkání, objev přírodního divu, první stavba unikátní jednotky a podobně). Některé okamžiky se počítají jen v určitých érách a prvenství na světě dává víc bodů.
- Na konci éry se podle skóre určí věk: temný, normální, zlatý. Po temném věku lze dosáhnout hrdinského. Zlatý věk zvyšuje práh pro další, takže je těžší udržet sérii. Hráč dostane varování 10 tahů před změnou.
- Věk ovlivňuje loajalitu a v temném věku se odemykají zvláštní silné karty s nevýhodou.
- Časová osa ukazuje všechny historické okamžiky partie.

**Poučení**

- Rytmus vzestupů a pádů se zabudovanou zápornou zpětnou vazbou (po zlatém věku je další těžší) je dobrý lék na lineární sněhovou kouli.
- Temný věk není čistý trest: nabízí vlastní silné karty a cestu k hrdinskému věku. Princip "neúspěch otevírá jiné možnosti" je cenný.
- Riziko: hráči začnou skóre éry účelově honit nebo naopak zadržovat. Časová osa jako vyprávění partie je levný a silný prvek.

## 13. Klima a katastrofy

**Co hra dělá**

- Katastrofy podle biomu: povodně na nivách, sucha, tornáda, vánice, písečné bouře, hurikány, lesní požáry, sopečné erupce. Četnost se nastavuje při zakládání hry.
- Katastrofa ničí vylepšení, budovy a obyvatele, ale povodně a erupce zároveň zúrodňují půdu. Vzniká tím volba mezi rizikem a odměnou při zakládání měst.
- Hladinu CO2 zvyšují hlavně elektrárny a odlesňování. Sleduje se globálně a podle hráčů. S rostoucí úrovní přibývá silnějších katastrof, taje led a stoupá moře, které zaplavuje pobřežní nížiny. Obranou jsou protipovodňové bariéry a pozdní projekt zachytávání uhlíku.
- Inženýrské stavby: kanály, přehrady, tunely, železnice.

**Poučení**

- Úrodnost po katastrofě dělá z nebezpečných míst zajímavou volbu místo čistého trestu. To je nejlepší část systému.
- Mapa, která se v průběhu hry mění, oživuje pozdní fázi.
- Problém společného zdroje: jeden hráč nemůže oteplování zastavit sám a AI se neomezuje. Bez funkční kolektivní mechaniky (dohody s vynucením) je klima pro hráče hlavně daň, kterou nemůže ovlivnit.
- Náhodné katastrofy bez varování působí nespravedlivě. Dej hráči předpověď nebo možnost přípravy.

## 14. Kultura, turismus a velká díla

**Co hra dělá**

- Velká díla (literatura, výtvarné umění, hudba, artefakty, relikvie) jsou fyzické předměty a potřebují volný slot v budově nebo divu. Bez slotu dílo nevznikne.
- Díla lze přesouvat a obchodovat s nimi. Muzea dávají tematický bonus, který zdvojnásobí výnosy.
- Turismus sám nic nekupuje. Působí jako tlak na civilizace, které hráč potkal, a přetahuje jejich turisty.
- Kulturní vítězství: počet tvých zahraničních turistů musí překročit počet domácích turistů kterékoli jiné civilizace. Domácí turisty generuje celková kultura civilizace, takže kultura funguje jako obrana.

**Poučení**

- Kulturní vítězství je mechanicky zajímavé (útok turismem, obrana kulturou), ale patří k nejhůře čitelným částem hry. Hráč těžko odhadne, jak daleko je od výhry a co má dělat. Každá podmínka vítězství by měla mít jasný ukazatel postupu a odhad zbývajícího času.
- Tematické sady muzeí znamenají hodně ručního přesouvání děl. Automatické uspořádání by ušetřilo čas.

## 15. Podmínky vítězství

**Co hra dělá**

- Vědecké: řada kosmických projektů v městech s kosmodromem. V Gathering Storm končí letem k exoplanetě vzdálené 50 světelných let, který lze urychlit dalšími projekty. Vyžaduje hlavně obrovskou produkci.
- Kulturní: viz kapitola 14.
- Dominanční: ovládnutí hlavních měst všech ostatních.
- Náboženské: tvé náboženství převládá ve všech civilizacích.
- Diplomatické (Gathering Storm): sbírání bodů diplomatického vítězství přes kongres.
- Bodové: po vypršení času.
- Žebříčky jsou na zvláštní obrazovce. Hra na rozdíl od pátého dílu neupozorňuje, že se soupeř blíží k vítězství.

**Poučení**

- Různé cesty k vítězství podporují různé styly hry, a to je základ znovuhratelnosti.
- Chybějící upozornění na blížící se cizí vítězství je designová chyba: partie může skončit prohrou bez varování. Vždy hráče upozorni včas, aby mohl reagovat.
- Závěr vědeckého vítězství jsou desítky tahů čekání na dokončení projektů, kdy je výsledek už jasný. Pozdní hra potřebuje buď napětí, nebo rychlý konec. Lety k exoplanetě s možností urychlení i sabotáže jsou krok správným směrem.

## 16. Obtížnost a AI

**Co hra dělá**

- Osm úrovní obtížnosti. AI není učící se systém, řídí se dlouhým seznamem pravidel. Vyšší obtížnost jí proto dává bonusy (výnosy, jednotky navíc na startu, bojovou sílu), nedělá ji chytřejší.

**Poučení**

- Tohle je asi největší poučení z celé hry. Čím složitější systémy (skládačka čtvrtí, taktický boj s jednou jednotkou na políčko, letectvo, náboženský boj), tím hůř je AI zvládá a tím víc musí podvádět. Bonusy na startu navíc znamenají, že nejtěžší je prvních padesát tahů a pak hra povoluje, což je opačná křivka, než by měla být.
- Navrhuj každý systém s otázkou: umí ho hrát i AI? Pokud ne, zjednoduš ho, nebo dej AI jinou sadu pravidel, která hráči připadá férová.

## 17. Herní módy a DLC model

**Co hra dělá**

- Osm volitelných módů, které lze kombinovat: Apokalypsa, Tajné společnosti, Zamíchané stromy výzkumu, Dramatické věky, Hrdinové a legendy, Monopoly a korporace, Barbarské klany, Obrana proti zombie.
- Každé rozšíření má vlastní sadu pravidel. Wiki u většiny mechanik rozlišuje chování v základní hře, v Rise and Fall a v Gathering Storm.

**Poučení**

- Volitelné módy jsou dobrý způsob, jak zkoušet odvážnější nápady bez rozbití základní hry.
- Tři sady pravidel a osm přepínačů znamená obrovský počet kombinací k vyvažování a testování. Je vidět i na wiki, kde je skoro každý odstavec plný výjimek typu "v základní hře takhle, v rozšíření jinak". Drž jednu kanonickou sadu pravidel.

## 18. Souhrn: co převzít a čemu se vyhnout

**Stojí za inspiraci**

| Nápad | Proč funguje |
| --- | --- |
| Čtvrti na mapě a bonusy za sousedství | Terén dává každému městu jinou podobu |
| Stavitelé s omezeným počtem použití | Každé vylepšení je rozhodnutí, žádná automatizace |
| Silnice z obchodních tras | Infrastruktura vzniká jako důsledek hraní |
| Oddělený kulturní strom | Kultura má vlastní účel a cestu k vítězství |
| Karty politik ve slotech | Pružné, snadno pochopitelné, snadno rozšiřitelné |
| Loajalita podle tlaku obyvatel | Řeší nesmyslné zakládání měst a drží říše pohromadě |
| Věky se zápornou zpětnou vazbou | Brzdí sněhovou kouli, temný věk má vlastní výhody |
| Křivdy vedené po dvojicích | Odveta je legitimní, agresor nese následky |
| Vyslanci bez úbytku a unikátní bonusy suzeréna | Městské státy bez údržbové dřiny |
| Úrodnost po katastrofě | Riziko a odměna místo čistého trestu |
| Sbory a armády | Méně jednotek na mapě v pozdní hře |
| Barbarský zvěd | Hrozba, kterou hráč vidí přicházet |
| Náhrada produkce za prohraný div | Zmírňuje frustraci ze závodu |

**Čemu se vyhnout**

| Problém | Jak se projevuje | Možné řešení |
| --- | --- | --- |
| Příliš mnoho měn a ukazatelů | Každé rozšíření přidalo další | Každá měna musí řešit konkrétní problém |
| AI nezvládá vlastní systémy | Obtížnost jen přes bonusy, nejtěžší je začátek | Navrhovat systémy s ohledem na AI |
| Nevratná rozhodnutí bez informací | Čtvrť položená špatně na celou hru | Plánovací nástroj, náhled budoucích možností |
| Mikromanagement karet a děl | Přehazování karet před každou stavbou | Cena za změnu, automatické uspořádání |
| Opakující se boosty | Stejný seznam úkolů každou partii | Variabilní podmínky |
| Nečitelné podmínky vítězství | Hráč neví, jak daleko je on nebo soupeř | Jasný ukazatel a včasné varování |
| Zdlouhavý závěr hry | Výsledek jasný, zbývá odklikat tahy | Zrychlení nebo napětí v závěru |
| Náhoda v raných tazích | Vesnice, barbaři, skryté zdroje | Srovnatelné odměny, nastavitelná intenzita |
| Tvrdé limity (počet náboženství) | Pozdní hráč o celý systém přijde | Slabší varianta pro opozdilce |
| Rozlehlá říše je vždy lepší | Žádná globální brzda expanze | Mechanika, která dává malé říši vlastní výhody |
| Roztříštěná pravidla | Tři sady pravidel a osm módů | Jedna kanonická sada |
| Události mimo kontrolu hráče | Náhodné rezoluce, katastrofy bez varování | Předpověď, možnost navrhovat a připravit se |

## 19. Struktura kategorie na wiki

Pro další dohledávání, všechny stránky jsou na `https://civilization.fandom.com/wiki/<název>`.

**Herní koncepty (stránky s příponou "(Civ6)")**

Adjacency bonus, Age, Agenda, Alliance, Amenities, Barbarian, Boost, Borders, Building, Capital, City, City-state, Civic, Climate, Combat, Continent, Culture, Culture Bomb, Difficulty level, Diplomacy, Diplomatic Favor, Diplomatic Visibility and Gossip, Disaster, District, Emergency, Envoy, Era, Espionage, Faith, Game mode, Gold, Governor, Great People, Great Work, Grievances, Historic Moment, Loyalty, Map, Movement, Natural wonder, Policy card, Power, Project, Promotion, Range, Religion, Resource, Science, Sight, Speed, Starting bias, Strength, Suzerain, Technology, Terrain, Tile, Tile improvement, Trade Route, Tribal Village, Unit, Victory, Wonder, World Congress

**Seznamy**

Agendas, beliefs, boosts, buildings, city-states, civics, civilization abilities, competitions, districts, Historic Moments, improvements, leader abilities, natural wonders, pantheons, policy cards, projects, promotions, religions, resources, scenarios, technologies, terrains, unique units, unit abilities, unit actions, units, wonders

**Vydání**

Civilization VI, Rise and Fall, Gathering Storm, New Frontier Pass, Leader Pass, Gold Edition, Platinum Edition, Anthology, DLC, Persona Packs, Updates

**Podkategorie (výběr)**

Agendas, Buildings, Cities, City-states, Civics, Civilizations, Civilopedia, Combat, Districts, Eras, Game concepts, Governments, Great People, Great Works, Guides, Improvements, Leaders, Maps, Modding, Natural wonders, Policy Cards, Projects, Promotions, Religions, Resources, Scenarios, Technologies, Terrain, Unit actions, Units, Wonders

Pro hlubší studium doporučuji podkategorii **Guides** (strategické návody ukazují, které mechaniky hráči považují za dominantní nebo zbytečné) a stránku **Updates** (seznam patchů ukazuje, co Firaxis sám považoval za nutné opravit).
