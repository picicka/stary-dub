// Texty pro hráče: nápověda (cíl hry, ovládání, zkratky), průvodce pro začátek a okno O hře.
import type { Hud } from './hud.ts'
import { ERAS, GOLDEN_TURNS } from '../game/data.ts'
import { SIEGE_UNITS, WONDER_TURNS } from '../game/rules.ts'
import { ALLY, FRIEND, STATE_BONUS, STATE_FROM, STATE_MAX } from '../game/states.ts'
import { cityIconUrl, unitIconUrl } from '../view/nationArt.ts'
import { NB, UI, esc, ic } from './hud.ts'

export function showHelp(h: Hud): void {
  h.open('help', `${ic('help')}Jak hrát`, `
    <h4>Cíl</h4><p>${esc('Vyhrajte jednou ze tří cest: dobytím (držte své sídelní město a většinu cizích po 5 tahů – ostatní se o odpočtu dozvědí a mohou zasáhnout), dostavbou Slunečního chrámu, nebo nejvyšším skóre po posledním tahu.')}</p>
    <h4>Ovládání</h4><ul>
      <li>${esc('Levé tlačítko: výběr jednotky či města. S vybranou jednotkou kliknutí na pole = pohyb (i na více tahů, jednotka pak chodí sama), na červený rámeček = útok, na oranžový = dojít k nepříteli a hned zaútočit.')}</li>
      <li>${esc('Shift + klik: přidá jednotce na cestě další průjezdní bod (fronta rozkazů, nejvýš 6). Pravé tlačítko: pošle jednotku i na pole s vlastní jednotkou či městem.')}</li>
      <li>${esc('Prohození: pravé tlačítko (nebo Shift + klik) na sousední vlastní jednotku stejného druhu si s ní vymění místo, mají-li obě ještě pohyb. Kurzor nad ní ukáže dvě šipky.')}</li>
      <li>${esc('Najetím myši na kteroukoli ikonu, tlačítko, stavbu nebo technologii zobrazíte nápovědu.')}</li>
      <li>${esc('Tažení myší nebo WASD / šipky: posun mapy. Kolečko nebo + a −: přiblížení.')}</li>
      <li>${esc('Osadníci: blikající světlé značky ukazují doporučená místa pro město, kliknutím tam osadníky pošlete a po příchodu město sami založí. Po najetí myší na pole uvidíte, jak je pro město dobré.')}</li>
      <li>${esc('I: tipy rádce zapnout / vypnout. Žárovka značí doporučenou volbu – stavbu ve městě, technologii, tradici, místo pro město i pole pro dělníky.')}</li>
      <li>${esc('L: přehled měst a jednotek – postranní seznam, co se kde staví a co která jednotka dělá.')}</li>
      <li>${esc('Enter: další rozhodnutí nebo konec tahu (Shift+Enter ukončí tah hned). Tab nebo N: další jednotka, Shift + Tab předchozí. T: technologie. M: mise. K: encyklopedie se všemi zkratkami. Esc: zrušit výběr.')}</li>
      <li>${esc('Jednotky: B založit město, F opevnit, G doprovázet civilní jednotku (voják s ní pak chodí sám), Z spát, X přeskočit tah, E automatika (dělníci vylepšují pole, zvěd a lodě zkoumají mapu).')}</li></ul>
    <h4>Města</h4><p>${esc('Obyvatelé obdělávají pole, která město zabralo (nejdál 3 pole od něj), a přinášejí jídlo (růst), výrobu (stavby a jednotky) a zlato. Každý obyvatel sní 2 jídla; každí dva obyvatelé dávají 1 vědu. Kultura (monument, chrám) rozšiřuje hranice pole po poli: první stojí 8 kultury, každé další o 2 víc. Za zlato lze rozestavěnou položku dokončit ihned.')}</p>
    <p>${esc('Fronta výroby: kliknutí na položku ji zařadí na konec fronty, Shift + klik ji začne stavět hned. Ve frontě lze položky posouvat dopředu (▲) a rušit (✕).')}</p>
    <h4>Kultura, tradice a věky</h4><p>${esc('Kultura měst se sčítá do společné pokladnice národa. Jakmile jí je dost, vyberete si tradici (klávesa C) – trvalou výhodu pro celý národ. První stojí 30 kultury, každá další víc. Zároveň každé město svou kulturou rozšiřuje hranice.')}</p>
    <p>${esc(`Výzkum vás posouvá věky: ${ERAS.slice(1).map(e => `${e.name} při ${e.techs} technologiích`).join(', ')}. Vstup do věku je milník s odměnou ve zlatě a kultuře; národ, který do věku vstoupí první, získá zlatý věk (+1 výroba, zlato a kultura v každém městě na ${GOLDEN_TURNS} tahů). Každý národ začíná s jednou technologií, kterou si přinesl z domoviny.`)}</p>
    <h4>Heuréky</h4><p>${esc('Skoro každá technologie má úkol – postavit farmu, potkat jiný národ, vypálit tábor. Jeho splnění ji zlevní o 40 %, i když ji už zkoumáte. Úkol najdete ve stromu technologií v bublině nad kartou; splněný má zlatý štítek. Lišta pod stromem ukazuje, jak daleko jsou ve výzkumu národy, které znáte.')}</p>
    <h4>Cesty a řeky</h4><p>${esc('Po objevu Kola stavějí dělníci cesty (2 tahy na pole, v lese a pahorkatině 3; rozkaz Cesta do… postaví celou trasu). Krok z cesty na cestu stojí půl bodu pohybu, města se počítají jako cesta. Řeky tečou po hranách polí: pole u řeky dává +1 zlato, přechod řeky stojí bod pohybu navíc a útok zblízka přes řeku je o 20 % slabší. Cesta sama řeku nepřeklene; most na ní vznikne, až národ, kterému některý břeh patří, objeví Stavitelství. Město spojené cestou s hlavním městem (nebo přístavem na přístav) má po objevu Kupectví z každé trhové vsi +1 zlato navíc.')}</p>
    <h4>Ladicí záznam</h4><p>${esc('Zápis toho, co se ve hře děje a proč se počítač rozhodl, jak se rozhodl, najdete v\u00a0Menu pod tlačítkem Diagnostika. Tam se dá i\u00a0stáhnout.')}</p>
    <h4>Hra po síti</h4><p>${esc('Chat otevřete tlačítkem s bublinou nahoře (klávesa Y), zvonek vedle něj zazvoní všem ostatním hráčům. Když táhnete zároveň s ostatními a ukončíte tah dřív, hlavní tlačítko vás k tahu vrátí, dokud ostatní ještě táhnou. Útok na národ, se kterým máte mír, i zajetí jeho dělníků znamená válku – hra se nejdřív zeptá.')}</p>
    <h4>Zkušenosti a přezbrojení</h4><p>${esc('Výběr povýšení stojí 1 bod pohybu a vyléčí 25 životů; jednotka bez pohybu si ho vybere až v dalším tahu. Jednotky získávají bojem zkušenosti a při 10, 25 a 45 bodech si vyberou povýšení: Výcvik (+15 % útok), Zocelení (+20 % obrana), Ranhojič (rychlejší léčení) nebo Pochodník (+1 pohyb). Zastaralou jednotku lze na vlastním území za zlato přezbrojit (klávesa U): válečník → kopiník → šermíř, zvěd → jezdec, galéra → triéra. Na mapě má jednotka u nohou zlatý šíp za každé povýšení, nad jednotkou čekající na povýšení se pohupuje hvězda a šipka nahoru značí, že ji lze přezbrojit – bílá hned, šedá až na vlastním území nebo s dostatkem zlata.')}</p>
    <h4>Obchod a spojenectví</h4><p>${esc('V okně Diplomacie vidíte vztah každého soupeře k vám. Koně a železo můžete prodávat či kupovat za zlato za tah, darem vztah zlepšíte. Vstřícný soupeř přijme spojenectví proti třetímu národu a 25 tahů vás nenapadne; někdy o pomoc požádá sám.')}</p>
    <h4>Lodě a nalodění</h4><p>${esc('Technologie Plavba dovolí pozemním jednotkám vstoupit na pobřežní vody, Navigace i na oceán. Nalodění i vylodění ukončí tah; naloděná jednotka pluje 3 pole za tah (s Navigací 4), nemůže útočit a brání se silou 4. Pobřežní město staví galéry (boj zblízka proti lodím a člunům) a triéry (střelba na 2 pole, i na břeh a města) a přístav (+1 jídlo z vodních polí, +2 zlato).')}</p>
    <h4>Suroviny</h4><p>${esc('Obilí, zvěř, ryby, kámen a zlato zvyšují výnos pole. Koně a železo jsou strategické: teprve s ohradou (koně) či dolem (železo) na vašem území jdou stavět jezdci a šermíři, a každý takový zdroj uživí jen 2 jednotky. Kdo chce víc jezdců či šermířů, potřebuje víc ložisek nebo surovinu dokoupit; přijdete-li o zdroj, hotové jednotky vám zůstanou, ale nové nepostavíte. Železo se na mapě objeví až po objevu Bronzu. Stav obou surovin ukazují ikony v horní liště, všechny suroviny na vašem území najdete v Přehledu (L). Chybějící surovinu lze koupit v Diplomacii.')}</p>
    <h4>Pole a vylepšení</h4><p>${esc('Louky dávají jídlo, pláně jídlo i výrobu, pahorkatina výrobu, les výrobu. Na poli stojí vždy jen jedno vylepšení a na rovině si vybíráte: farma (jídlo), nebo trhová ves (zlato). Na pahorkatině se hloubí doly, v lese stojí pily – nebo les vymýtíte za jednorázovou výrobu pro město. Koně a zvěř chtějí ohradu, ryby loviště (staví ho nalodění dělníci). Zavlažování přidá jídlo jen farmám u řeky, pila u řeky dává výrobu navíc. Přestavba na jiné vylepšení trvá o 2 tahy déle. Rozpracovaná práce na poli zůstane, i když dělníci odejdou. Koně a železo je nutné vylepšit, aby šlo stavět jezdce a šermíře.')}</p>
    <h4>Plenění</h4><p>${esc('Bojová jednotka na poli národa, se kterým válčíte, může pole vyplenit (klávesa P): vylepšení, napodruhé i cesta, přestane fungovat, dokud je dělníci neopraví, a vy získáte zlato. Vypleněný důl či ohrada nedodává surovinu, vypleněná cesta přeruší spojení měst. Oprava trvá polovinu doby stavby. Plení i barbaři.')}</p>
    <h4>Šik a voj</h4><p>${esc('Lodě se spojují stejně: dvě ve flotilu (Navigace), tři v loďstvo (Loďařství). Dvě stejné jednotky stojící vedle sebe se po objevu Válečnictví spojí v šik (klávesa J), se Zbrojířstvím tři ve voj. Vznikne jedna jednotka na jednom poli se silou +50 %, respektive +90 %; hodí se tam, kde je málo místa, hlavně u hradeb. Životů má dál nejvýš 100 – při spojení dostane průměr spojovaných jednotek – a zkušenosti přebírá od zkušenější. Žold a suroviny se platí dál za každou jednotku. Rozdělit ji lze jen na vlastním území. Spojovat se smí pěchota, jízda a střelci.')}</p>
    <h4>Boj</h4><p>${esc('Na jednom poli může stát jedna vojenská a jedna civilní jednotka. V boji zblízka utrpí ztráty obě strany, střelci (dostřel 2) odvetu nedostanou. Pahorkatina a les dávají obránci +25 %, opevnění dalších +25 %. Kopiníci mají +50 % proti jízdě, obléhací stroje trojnásobný účinek proti městům a poloviční proti jednotkám. Jednotka, která se celý tah nehýbe, se léčí (nejrychleji ve městě). Opevnění (+25 % k obraně) platí hned, jen když jednotka v tahu neútočila a zbyl jí pohyb; jinak až od příštího tahu. Opevněná jednotka má na mapě štít. Útok zblízka stojí tolik pohybu jako vstup na pole cíle – jednotka s plným pohybem smí zaútočit vždy. Střelci na dvě pole nevidí přes les, pahorkatinu ani hory; z pahorkatiny se střílí přes les i přes jiné pahorky. Obléhací stroje nestřílejí v tahu, kdy se přesunuly. Po objevu Válečnictví pomáhá obklíčení: útok zblízka je o 10 % silnější za každou další vaši jednotku pro boj zblízka u cíle a obránce o 10 % za každou svou jednotku vedle sebe. Šermíři, sekerníci a zbrojnoši mají +25 % proti kopiníkům, jízda +25 % proti střelcům a strojům. Zraněná jednotka ztrácí nejvýš 35 % síly. Na území národa, se kterým válčíte, se jednotky léčí jen o 5 životů za tah. Spící jednotku probudí jen nepřítel, kterého vidíte do dvou polí.')}</p>
    <p>${esc(`Město má 200 životů obránců; dobudete ho, když je útoky srazíte na nulu a vstoupíte do něj jednotkou pro boj zblízka. Stavby Hradby a Bašty přidají po 100 bodech hradeb, které berou rány místo obránců: od pěchoty jen 20 % škody (s beranidlem u města plnou), od střelců 50 %, od obléhacích strojů plnou. Co hradby nepoberou, projde na obránce. Dobyté město si hradby nechá tak pobořené, jak jsou, a obráncům zbude čtvrtina životů. Zhruba polovina ostatních staveb se při dobývání poškodí: nefungují, dokud je ve výrobě města neopravíte za 35 % ceny. Města střílejí na nepřátele do 2 polí – jednou za tah, cíl můžete vybrat v otevřeném městě kliknutím na jednotku v červeném rámu, jinak město vystřelí samo na nejslabší – a každý tah si opraví 10 životů. Obléhejte proto se stroji: beranidlo samo neútočí, ale pěchotě útočící na město, u kterého stojí, přidá +50 % síly a jednotkám hned u města +50 % obrany proti odvetě i střelbě z hradeb; katapult, balista a trebuchet mají proti městům trojnásobný účinek, proti jednotkám jen poloviční. Stojí-li hned u města aspoň ${SIEGE_UNITS} vaše bojové jednotky, je v obležení a neopravuje se.`)}</p>
    <h4>Více hráčů</h4><p>${esc('Při zakládání hry zvolte, kolik národů se utká (2–8) a kolik z nich vedou lidé u tohoto počítače. Každý si vybere národ a pak táhnete jeden po druhém; mezi tahy mapu zakryje opona a počítač si předáte. Po posledním z vás táhnou soupeři vedení počítačem a barbaři. Zprávy, mlhu i rady má každý své. Mezi sebou si můžete vyhlásit válku, nabídnout mír (druhý hráč odpoví, až bude na tahu) a poslat dar; vše ostatní si domluvíte u stolu.')}</p>
    <h4>Městské státy</h4><p>${esc(`Barbarský tábor, který přežije dost dlouho (první kolem ${STATE_FROM}. tahu), se usadí a stane se městským státem; odpočet vidíte u tábora na mapě. Nevznikne na území některého národa ani blízko města a za hru jich přibudou nejvýš ${STATE_MAX}. Městský stát se nerozpíná a sám neútočí. Zadává úkoly (vypálit tábor, poslat zlato, darovat jednotku, objevit technologii, postavit stavbu) a za každý přičte body vztahu. Od ${FRIEND} bodů jste přítel a dostáváte +${STATE_BONUS} podle zaměření státu (výroba, zlato, jídlo, věda, nebo kultura). Kdo má aspoň ${ALLY} bodů a nejvíc ze všech, je spojenec s dvojnásobnou výhodou; spojenec je vždy jen jeden. Stát lze i dobýt jako každé jiné město – útokem ale přijdete o body a pád státu vám zazlí i ostatní.`)}</p>
    <h4>Pokladna</h4><p>${esc('Každá vojenská jednotka nad volný limit (3 + 2 za město) stojí 1 zlato za tah, některé budovy také. Prázdná pokladna brzdí výzkum.')}</p>`, `<button class="btn" data-a="pedia" data-v="units">Encyklopedie</button><button class="btn" data-a="guide" data-v="0">Návod krok za krokem</button><button class="btn" data-a="close">Zavřít</button>`, '820px')
}

/** Úvodní návod po stránkách. */
export function showGuide(h: Hud, page = 0): void {
  const nat = h.pickedNation
  const img = (src: string, w: number) => `<img src="${src}" style="width:${w}px" alt="">`
  const pic = (name: string, w = 72) => img(`${UI}${name}.png`, w)
  const upic = (type: string, w = 72) => img(unitIconUrl(type, nat), w)
  const li = (items: string[]) => `<ul>${items.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`
  const pages: [string, string, string][] = [
    ['O co jde', pic(`p_${nat}`, 120) + pic('f_ruins', 96) + pic('b_wonder', 80),
      `<p>${esc('Vedete svůj národ v zemi, kde osiřel trůn staré říše. Hraje se na tahy: nejdřív rozdáte rozkazy vy, potom táhnou soupeři a barbaři. Délku hry volíte při zakládání (běžně 120 tahů).')}</p>` +
      li(['Dobytí: držte své sídelní město a většinu cizích po 5 tahů.', `Div: vyzkoumejte Sluneční kalendář, dostavte Sluneční chrám jako první a udržte jeho město ${WONDER_TURNS} tahů. Kdo město dobude, získá chrám pro sebe.`, 'Sláva: mějte po posledním tahu nejvyšší skóre.']) +
      `<p>${esc('Stačí jedna z cest. Prohrajete, když ztratíte všechna města nebo když Sluneční chrám dostaví a udrží soupeř.')}</p>`],
    ['Mapa a ovládání', pic('t_grass_1', 96) + pic('hex_move', 96) + pic('hex_attack', 96),
      li(['Mapu posouváte tažením myši nebo klávesami WASD, kolečkem přibližujete.', 'Kliknutím vyberete jednotku nebo město. Esc výběr zruší.', 'S vybranou jednotkou: klik na světlé pole = pohyb ještě tento tah, klik kamkoli dál = cesta na více tahů (jednotka pak chodí sama), klik na červený rámeček = útok.', 'Shift + klik přidá jednotce další průjezdní bod.', 'Najeďte myší na cokoli v rozhraní a zobrazí se nápověda. Dole uprostřed vidíte popis pole pod kurzorem.'])],
    ['První město', upic('settler', 88) + img(cityIconUrl(1, nat), 110),
      `<p>${esc('Začínáte s osadníky, válečníkem a zvědem. Vyberte osadníky a založte město (klávesa B) – místo, kde stojí, je dobré.')}</p>` +
      li(['Kliknutím na město otevřete jeho okno. Obyvatelé obdělávají okolní pole a přinášejí jídlo (růst), výrobu (stavby) a zlato.', 'Vyberte, co stavět. Další kliknutí přidávají položky do fronty, takže město může mít plán na mnoho tahů dopředu.', 'Na začátek: válečník nebo zvěd, pak dělníci a osadníci pro druhé město. Žárovka u položky značí, co rádce doporučuje.'])],
    ['Pole, dělníci a kultura', upic('worker', 80) + pic('i_farm', 80) + pic('i_mine', 80) + pic('ic_culture', 60),
      li(['Dělníci staví na polích ve vašem území farmy, doly, ohrady a pily, později trhové vsi a loviště. Na rovině volíte mezi farmou a vsí. Když dělníky vyberete, pole k vylepšení se označí blikající světlou značkou – stačí na ně kliknout. Rozkaz Automaticky (E) je nechá pracovat samostatně.', 'Po objevu Kola stavějí i cesty: pohyb po nich stojí polovinu. Most přes řeku přijde až se Stavitelstvím.', 'Koně a železo je nutné vylepšit (ohrada, důl), teprve pak lze stavět jízdu a šermíře.', 'Kultura rozšiřuje hranice města. Každé město ji střádá zvlášť a zabírá za ni okolní pole po jednom, nejdál 3 pole od sebe; každé další je dražší. Vybírá si je samo (nejdřív suroviny), v okně města můžete přepnout na ruční výběr. Zrychlí to monument, chrám a velké město.', 'Město bez akvaduktu neporoste přes 6 obyvatel, bez kanalizace přes 12.', 'Kultura všech měst se navíc sčítá a národ si za ni vybírá tradice – trvalé výhody ve čtyřech větvích (ukazatel kultury nahoře, klávesa C). Všechny se stihnout nedají; dokončená větev přinese zlatý věk.'])],
    ['Výzkum', pic('ic_sci', 72) + pic('b_library', 80) + pic('b_academy', 80),
      li(['Vědu dávají obyvatelé, knihovny a akademie. Co zkoumat, volíte ve stromu technologií (klávesa T nebo ukazatel nahoře). Kliknete-li na vzdálenou technologii, naplánuje se celá cesta k ní.', 'Technologie odemykají jednotky, budovy a vylepšení polí. Po najetí myší na kartu uvidíte přesně co.', 'Každý národ začíná s jednou hotovou technologií. Počet objevů vás posouvá do dalších věků – kdo je v novém věku první, získá zlatý věk.', 'Sluneční kalendář na vrcholu stromu odemyká Sluneční chrám; vede k němu učenecká a stavitelská větev, ne celý strom. Po něm lze opakovaně zkoumat Správu říše, která přidává zlato.'])],
    ['Vojsko a boj', upic('warrior', 80) + upic('archer', 80) + pic('f_camp', 96),
      li(['Na jednom poli stojí nejvýš jedna vojenská a jedna civilní jednotka.', 'Zblízka utrpí ztráty obě strany, střelci (dostřel 2 pole) odvetu nedostanou. Před útokem vidíte odhad ztrát.', 'Les a pahorkatina pomáhají obránci, opevnění (F) také, útok přes řeku je slabší. Jednotka, která se tah nehýbe, se léčí.', 'Bojem jednotky sbírají zkušenosti a vybírají si povýšení; staré jednotky lze za zlato přezbrojit.', 'Barbarský tábor vypálíte tím, že na něj vstoupíte. Město dobudete, když mu srazíte hradby na nulu a vejdete do něj pěchotou.'])],
    ['Lodě', upic('galley', 80) + upic('trireme', 80) + upic('boat', 80) + pic('b_harbor', 80),
      li(['Po objevu Plavby se pozemní jednotky mohou nalodit: stačí je poslat na pobřežní vodu. Nalodění i vylodění ukončí tah.', 'Na člunech jednotka nemůže útočit a skoro se neubrání, zato obepluje hory i hradby.', 'Pobřežní město staví galéry (boj s loděmi a čluny) a později triéry, které střílejí i na břeh a města.', 'Navigace otevře oceán. Přístav dává jídlo z vodních polí a zlato.'])],
    ['Obchodní cesty', upic('trader', 88) + pic('ic_trade', 64) + pic('b_caravanserai', 80),
      li(['Po objevu Měny může město postavit jednotku Kupec. Vyberte ji a klikněte na cizí město (nebo zvolte město v jejím panelu): kupec k němu dojde, založí obchodní cestu z města, kde vznikl, a tím zanikne.', 'Cesta vynáší zlato každý tah. Víc dává vzdálenější město, cizí národ a suroviny, které výchozí město nemá. Majitel cizího města dostává malý podíl, takže mír se vyplácí oběma.', 'Národ smí mít jednu cestu a za každý Karavanseraj další. Seznam cest je v Přehledu (L), tam je lze i zrušit.', 'Válka s majitelem cílového města cestu zruší. Nepřítel nebo barbar, který se postaví na její trasu, ji může přepadnout: odnese si kořist a cesta osm tahů nevynáší.'])],
    ['Konec tahu', pic('ic_turn', 72) + pic(`em_${nat}`, 80),
      li(['Tlačítko vpravo dole (Enter) vás vždy zavede k tomu, co čeká na rozhodnutí: výzkum, město bez výroby, jednotka bez rozkazu. Když nic nečeká, ukončí tah.', 'Shift + Enter ukončí tah hned.', 'Rádce vpravo nahoře vám v prvních tazích napoví další krok. Cíle mise ukáže tlačítko Mise (M), celá pravidla tlačítko s otazníkem (H).'])],
  ]
  const n = pages.length
  const p = Math.max(0, Math.min(n - 1, page))
  const [title, pics, text] = pages[p]
  const dots = pages.map((_, i) => `<i class="${i === p ? 'on' : ''}" data-a="guide" data-v="${i}"></i>`).join('')
  const foot = `<button class="btn" data-a="close">${p === n - 1 ? 'Zavřít' : 'Přeskočit návod'}</button>${p > 0 ? `<button class="btn" data-a="guide" data-v="${p - 1}">Zpět</button>` : ''}${p < n - 1 ? `<button class="btn big" data-a="guide" data-v="${p + 1}">Další</button>` : `<button class="btn big" data-a="close">${h.app.inGame ? 'Hrát!' : 'Rozumím'}</button>`}`
  h.open('guide', `Jak hrát – ${esc(title)} <small>${p + 1} / ${n}</small>`, `<div class="guide"><div class="pics">${pics}</div><div class="txt">${text}</div></div><div class="dots">${dots}</div>`, foot, '860px')
}

/** Informace o hře: co to je, v jaké verzi, jak se ukládá a z čeho je postavená. */
export function showAbout(h: Hud): void {
  const inGame = h.app.inGame
  const build = typeof __BUILD__ === 'string' ? __BUILD__ : 'vývojové'
  const version = typeof __VERSION__ === 'string' && __VERSION__ ? __VERSION__ : ''
  h.open('about', `${ic('star')}O${NB}hře`, `
    <h4>Starý trůn</h4>
    <p>${esc('Hexová tahová strategie v pixel artu, která běží celá v prohlížeči. Původní hra s vlastními pravidly, národy i grafikou.')}</p>
    <ul>
      <li>${esc('Šest scénářů: Údolí Starého trůnu, Souostroví Sedmi větrů, Souboj v\u00a0průsmyku pro dva, Velká řeka, Trůnní město a\u00a0náhodná Neznámá země.')}</li>
      <li>${esc('Osm národů, každý s vlastností a unikátní jednotkou; ve hře 2–\u20608 národů vedených lidmi nebo počítačem.')}</li>
      <li>${esc('Až 8 hráčů u jednoho počítače nebo po síti – prohlížeče se spojí napřímo, bez herního serveru.')}</li>
      <li>${esc('Tři cesty k vítězství: dobytí, Sluneční chrám, nebo nejvyšší skóre po posledním tahu.')}</li>
    </ul>
    <h4>Ukládání</h4>
    <p>${esc('Hra se ukládá sama po každém tahu do tohoto prohlížeče. Nic se neodesílá na server; smazáním dat prohlížeče o uloženou hru přijdete.')}</p>
    <h4>Z čeho je postavená</h4>
    <p>${esc('Mapu vykresluje Phaser, síťovou hru spojuje PeerJS (WebRTC). Písma Pixelify Sans a VT323. Grafika je kreslená kódem v nástroji pxl; povrch krajiny, pobřeží a příboj se malují pro každou mapu zvlášť.')}</p>
    <p class="sub">${esc(`${version ? `Verze ${version} · ` : ''}sestavení ${build}`)}</p>`,
    inGame ? `<button class="btn" data-a="menu">Zpět</button><button class="btn" data-a="close">Zavřít</button>` : undefined, '620px')
}

/** Diagnostika: ladicí záznam, balíček s uloženou hrou ke stažení a informace o vývojovém MCP serveru. */
export function showDiag(h: Hud): void {
  const app = h.app
  const build = typeof __BUILD__ === 'string' ? __BUILD__ : 'vývojové'
  h.open('diag', `${ic('help')}Diagnostika`, `
    <p>${esc('Když se hra chová divně, pošlete autorovi balíček pro diagnostiku. Je v\u00a0něm uložená partie, nastavení zobrazení, označení sestavení a\u00a0ladicí záznam. Nic se neodesílá samo: soubor vznikne ve vašem prohlížeči a\u00a0pošlete ho, komu chcete.')}</p>
    <div class="menurow"><button class="btn" data-a="diag-save">${ic('book', 's')}Stáhnout balíček pro diagnostiku</button></div>
    <h4>Ladicí záznam</h4>
    <p>${esc('Zapisuje, co se ve hře děje a\u00a0proč se počítač rozhodl, jak se rozhodl: války, mír, tažení, boje, města, výzkum. Běží pořád a\u00a0hru neovlivňuje; sahá od chvíle, kdy jste hru naposledy otevřeli. Chcete-li, aby přežil i\u00a0obnovení stránky, zapněte uchovávání.')}</p>
    <div class="menurow"><button class="btn small" data-a="log-toggle">${app.logOn ? 'Neuchovávat po obnovení' : 'Uchovávat i po obnovení'}</button><button class="btn small" data-a="log-save" ${app.logSize ? '' : 'disabled'}>${esc(`Stáhnout jen záznam (${app.logSize}\u00a0řádků)`)}</button></div>
    <h4>MCP server pro vývoj</h4>
    <p>${esc('Přes vývojový MCP server umí hru hrát a\u00a0zkoumat programovací agent (například Claude Code). Běží jen u\u00a0vývojáře nad zdrojovým kódem; k\u00a0téhle stránce se nepřipojuje.')}</p>
    <ul>
      <li>${esc('Spuštění: ')}<code>node scripts/mcp.mjs</code>${esc(', zapojení je v\u00a0souboru ')}<code>.mcp.json</code>.</li>
      <li>${esc('Stažený balíček načte nástroj ')}<code>load</code>${esc(' a\u00a0partie pokračuje od tahu, kdy jste ji stáhli.')}</li>
    </ul>
    <p class="sub">${esc(`Sestavení ${build} · tah ${h.s.turn} · záznam ${app.logSize}\u00a0řádků${app.logOn ? ', uchovává se' : ''}`)}</p>`,
    `<button class="btn" data-a="menu">Zpět</button><button class="btn" data-a="close">Zavřít</button>`, '640px')
}
