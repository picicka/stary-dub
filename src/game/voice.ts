// Hlasy rodů v diplomacii. Každý druh má vlastní povahu a citové zabarvení (viz poznámka u každého); cynické jsou jen
// lišky. Temný tón dělá rozpor mezi tím, jak upřímně rody mluví, a tím, co na mapě dělají. Čísla a pravidla do replik
// nepatří, ta stojí vždy až za nimi.
import type { NationId } from './data.ts'
import type { StateKind } from './types.ts'

export interface Voice {
  /** První setkání. */
  greet: string
  /** Rod vyhlašuje válku hráči: důvod, kterému sám věří. */
  war: string
  /** Hráč vyhlásil válku rodu. */
  warOn: string
  /** Rod nabízí mír. */
  peace: string
  /** Poděkování za dar. */
  gift: string
  /** Žádost o pomoc ve válce; `{foe}` je jméno soupeře. */
  help: string
  /** Odmítnutí žádosti (spojenectví, hranice, výměna pohledu). */
  refuse: string
  /** Co po rodu zbylo, když byl vyhlazen. */
  epitaph: string
  /** Nabídka vyslanectví (pachové značky). */
  embassy: string
  /** Nabídka výměny pohledu na sídla. */
  view: string
  /** Žádost o otevření hranic. */
  borders: string
  /** Co rod vzkáže ostatním, když vyhlásil válku třetímu rodu; `{foe}` je jméno napadeného. */
  warNews: string
  /** Co rod vzkáže ostatním, když uzavřel mír s třetím rodem; `{foe}` je jméno druhé strany. */
  peaceNews: string
  /** Co rod vzkáže ostatním, když si s třetím rodem vyměnil značky (vyslanectví); `{foe}` je jméno druhé strany. */
  markNews: string
  /** Co rod vzkáže ostatním, když si podrobil svobodný kmen; `{foe}` je jméno kmene. */
  vassalNews: string
  /** Co rod vzkáže ostatním, když svobodný kmen osvobodil; `{foe}` je jméno kmene. */
  freeNews: string
  /** Slova dobyvatele k hráči, kterému vzal sídlo. */
  take: string
  /** Slova vítěze k poraženému hráči na závěrečné obrazovce. */
  win: string
  /** Slova soupeře k hráči, který zvítězil. */
  lose: string
}

export const VOICE: Partial<Record<NationId, Voice>> = {
  // Svědomití a laskaví, válka je upřímně trápí a omlouvají se za ni.
  aur: {
    greet: 'Dobrý den, to jsme rádi! Kdybyste potřebovali půjčit dřevo nebo poradit se stavbou, stačí říct.',
    war: 'Moc nás to mrzí, opravdu. Potřebujeme vaše údolí na hráz a jinak to nejde. Zkuste se prosím nezlobit.',
    warOn: 'Ale proč? Udělali jsme něco špatně? Budeme se bránit, i když neradi.',
    peace: 'Prosím, nechme toho. Nikdo z nás už nespí a hráze se samy neopraví.',
    gift: 'To jste nemuseli! Děkujeme, oplatíme vám to, jen co dostavíme.',
    help: 'Je nám trapné žádat, ale rod {foe} nám boří hráze. Pomohli byste nám, prosím?',
    refuse: 'Promiňte, to teď opravdu nejde. Mrzí nás to víc než vás.',
    epitaph: 'Poslední hráz zůstala nedostavěná.',
    embassy: 'Rádi bychom si u vás vytyčili značku a vy u nás. Kdyby se něco pokazilo, ať se máme komu omluvit hned.',
    view: 'Ukážeme vám, kde bydlíme, když nám ukážete, kde bydlíte vy. Ať vám omylem nezatopíme sídlo.',
    borders: 'Potřebovali bychom přejít přes vaše území, jestli to nevadí. Půjdeme po kraji a nic neokoušeme. Vy přes naše samozřejmě smíte také.',
    warNews: 'Rod {foe} to musel odnést, je nám to líto. Vy s tím nic nemáte, klidně stavte dál.',
    peaceNews: 'S rodem {foe} jsme se usmířili. Škody sepíšeme a opravíme, co půjde.',
    markNews: 'S rodem {foe} jsme si vyměnili značky. Kdybyste o nějakou stáli také, rádi vám uvolníme kousek břehu.',
    vassalNews: 'Kmen {foe} je teď pod naší ochranou. Mrzí nás, že se ho na to nikdo nezeptal, ale hráz mu postavíme pořádnou.',
    freeNews: 'Kmen {foe} je zase svobodný. Za nepořádek, který jsme při tom nadělali, se omlouváme.',
    take: 'Vaše sídlo jsme museli obsadit, moc se omlouváme. Co jsme rozbili, opravíme, a líp.',
    win: 'Moc nás mrzí, že to tak dopadlo. O hvozd se postaráme, slibujeme. Bude z něj krásná nádrž.',
    lose: 'Blahopřejeme, opravdu. Kdybyste potřebovali něco postavit, víte, kde nás najdete. Pokud nás tam necháte.',
  },
  // Vzteklí a urážliví, nic neodpouštějí.
  khar: {
    greet: 'Co tu chcete? Tohle jsou naše kopce. No dobře, vítejte. Ale přes nory nám nechoďte.',
    war: 'Tak dost! Třikrát jsme to přešli, počtvrté ne. Vyřídíme si to venku.',
    warOn: 'Vy? Na nás? To si budeme pamatovat ještě sedm pokolení!',
    peace: 'Vztek nás nepřešel, to si nemyslete. Ale máme toho dost. Mír, a nemluvte na nás.',
    gift: 'Hm. No. Děkujeme. Ne že bychom to potřebovali.',
    help: 'Rod {foe} nás urazil a to se nenechává být. Jdete s námi, nebo jste stejní jako oni?',
    refuse: 'Ne! A už s tím nechoďte.',
    epitaph: 'Nikomu neodpustili. Už nemají komu.',
    embassy: 'Chceme u vás značku. A vy si dejte k nám. Aspoň budeme vědět, na koho křičet.',
    view: 'Ukažte, kde máte nory. My ukážeme svoje. A pak tam nikdo nikomu nepoleze.',
    borders: 'Musíme přes vaše území. Pusťte nás a my pustíme vás. A nikdo se na nikoho nebude dívat.',
    warNews: 'Rod {foe} si o to říkal. Kdo se ho zastane, je další na řadě.',
    peaceNews: 'S rodem {foe} je mír. To neznamená, že ho máme rádi.',
    markNews: 'Rod {foe} má u nás značku. Jedinou. Ostatní ať si nedělají naděje.',
    vassalNews: 'Kmen {foe} teď poslouchá nás. Kdo má něco proti, ví, kde nás najde.',
    freeNews: 'Kmen {foe} je volný. Ne z dobroty. Jeho pán nás štval víc.',
    take: 'Sídlo je naše. Stálo na našem kopci. Že o tom nevíte, je vaše chyba.',
    win: 'Říkali jsme to od začátku. Naše kopce, náš hvozd. A teď ven.',
    lose: 'Vyhráli jste. Dobře. Budeme se zlobit doma a potichu. Ale budeme.',
  },
  // Veselé a bezstarostné, válku berou jako hru.
  thal: {
    greet: 'Jé, noví! Pojďte se podívat na peřeje, je tam krásně. Umíte plavat?',
    war: 'Tak jo, zkusíme si to! Kdo vyhraje, bere břeh. Bude to zábava, uvidíte.',
    warOn: 'Vážně? No dobře, hrajeme! Ale neberte si to pak osobně.',
    peace: 'Hele, už nás to nebaví. Co kdybychom toho nechali a šli se vykoupat?',
    gift: 'Dárek! Pro nás? Jste nejlepší sousedi na celé řece.',
    help: 'Hrajeme zrovna proti rodu {foe} a ve dvou je to veselejší. Přidáte se?',
    refuse: 'Ne ne, tohle ne. Ale zeptejte se zítra, třeba budeme mít jinou náladu!',
    epitaph: 'Na peřejích se už nikdo nesměje.',
    embassy: 'Pojďme si navzájem označit břeh! Budeme si posílat zprávy a mušle.',
    view: 'Ukážeme vám naše zátoky, když nám ukážete, kde bydlíte! Třeba je to kousek a můžeme se navštěvovat.',
    borders: 'Pustíte nás přes svoje území? My vás přes naše taky! Vezmeme to po vodě, ani o nás nebudete vědět.',
    warNews: 'Hrajeme si s rodem {foe} na válku! Kdo chce, může fandit ze břehu.',
    peaceNews: 'S rodem {foe} už si na válku nehrajeme. Bylo to hezké, ale všeho moc škodí!',
    markNews: 'Máme značku u rodu {foe} a on u nás! Chodíme se navštěvovat po vodě, je to rychlejší a veselejší.',
    vassalNews: 'Kmen {foe} teď hraje s námi! Pravidla určujeme my, ale jinak je to úplně dobrovolné.',
    freeNews: 'Kmen {foe} je na svobodě! Na břehu se má každý držet sám, tak je to správně.',
    take: 'Máme vaše sídlo! Bylo to napínavé až do konce. O které hrajeme příště?',
    win: 'Vyhrály jsme! To byla hra. Dáme si odvetu? Ne? Škoda.',
    lose: 'Vy jste vyhráli? Jé, blahopřejeme! A o co se vlastně hrálo?',
  },
  // Cynické a chladně zdvořilé; jediný rod, který ví, co dělá, a nevadí mu to.
  sylv: {
    greet: 'Těší nás. Víme o vás už nějakou dobu, jen jste si nás nevšimli.',
    war: 'Nic osobního. Stáli jste na okraji lesa a les se rozrůstá.',
    warOn: 'Čekaly jsme to o tři noci dřív. Aspoň byl čas se připravit.',
    peace: 'Lov skončil nerozhodně. Rozejděme se, dokud si obě strany myslí, že vyhrály.',
    gift: 'Děkujeme. Dar bez háčku jsme ještě neviděly, takže ten háček dál hledáme.',
    help: 'Rod {foe} se právě dívá jinam. Lepší chvíle na společný lov nebude.',
    refuse: 'Zajímavá nabídka. Vrátíme se k ní, až z ní budeme mít něco my.',
    epitaph: 'V Nočním hvozdu je ticho. Tentokrát doopravdy.',
    embassy: 'Navrhujeme vyměnit si značky. Je užitečné vědět, co si soused myslí, dřív než to udělá.',
    view: 'Vy nám ukážete svá sídla, my vám svá. Obě strany tak přijdou jen o to, co už ta druhá tuší.',
    borders: 'Otevřete nám hranice a my otevřeme své. Projdeme tiše. Většinou si toho nikdo ani nevšimne.',
    warNews: 'Rod {foe} přestal být užitečný. Ostatních se to netýká. Zatím.',
    peaceNews: 'S rodem {foe} máme mír. Obě strany tvrdí, že vyhrály. Jedna z nich má pravdu.',
    markNews: 'S rodem {foe} máme vzájemné značky. Víme teď o sobě vše, co si ten druhý přeje, abychom věděli.',
    vassalNews: 'Kmen {foe} přijal naši ochranu. Odmítnout ji bylo možné jen teoreticky.',
    freeNews: 'Kmen {foe} je díky nám opět svobodný. Vděčnost je také druh závazku.',
    take: 'Vaše sídlo změnilo správu. Obyvatelé rozdíl nepoznají. Odvody ano.',
    win: 'Hrálo se to dobře. Vy jste jen nevěděli, že se hraje už od prvního dne.',
    lose: 'Blahopřejeme. Kdo stojí nahoře, na toho je odevšad vidět. Budeme se dívat.',
  },
  // Hrdí a čestní, mluví slavnostně a nepřítele si váží.
  tark: {
    greet: 'Stojíte před Tisícem tlap. Kdo s námi mluví rovně, má naši úctu. Mluvte tedy rovně.',
    war: 'Říkáme vám to do očí, jak se sluší: jdeme si pro vaši zem. Braňte se statečně.',
    warOn: 'Konečně někdo, kdo se nebojí. Bude nám ctí vás porazit.',
    peace: 'Bojovali jste dobře a smečka si toho váží. Rozejděme se se ctí.',
    gift: 'Smečka nezapomíná zlé ani dobré. Tohle bylo dobré.',
    help: 'Rod {foe} napadl smečku. Kdo se teď postaví po našem boku, je náš bratr.',
    refuse: 'To po smečce nežádejte. Slovo dáváme jen těm, za které bychom padli.',
    epitaph: 'Padli v boji, všichni. Jinak to nechtěli.',
    embassy: 'Smečka chce znát vaši stopu a dát vám svou. Kdo se zná po čichu, toho nepřepadá ze zálohy.',
    view: 'Smečka se neskrývá. Ukážeme vám svá sídla a čekáme od vás totéž.',
    borders: 'Smečka žádá průchod vaší zemí a nabízí vám průchod svou. Půjdeme za světla a po stezkách, jak se sluší.',
    warNews: 'Smečka vyhlásila rodu {foe} boj, čestně a do očí. Ať to všichni vědí.',
    peaceNews: 'Smečka uzavřela s rodem {foe} čestný mír. Bojoval dobře.',
    markNews: 'Smečka a rod {foe} si navzájem označili území. Kdo ctí cizí značku, toho ctíme i my.',
    vassalNews: 'Kmen {foe} se podřídil smečce. Bránil se statečně a bude mu to přičteno.',
    freeNews: 'Smečka vrátila kmenu {foe} svobodu. Kdo se bránil se ctí, nemá sloužit cizímu.',
    take: 'Vaše sídlo padlo. Bránili jste ho se ctí a smečka na to nezapomene.',
    win: 'Bojovali jste se ctí a smečka na to nezapomene. Hvozd teď patří Tisíci tlap.',
    lose: 'Smečka uznává silnějšího. Skláníme hlavu, jednou a ne hlouběji, než je třeba.',
  },
  // Úzkostní, pořád se bojí o zásoby a snadno propadají panice.
  zahi: {
    greet: 'Dobrý den, dobrý den. Nejdete si pro naše zásoby, že ne? Dobře. To je dobře. Vítejte.',
    war: 'Nemáme na vybranou, zima bude dlouhá a u vás je plno. Odpusťte, nebo ne, hlavně ať je to rychle za námi.',
    warOn: 'Věděli jsme to! Říkali jsme to celou dobu! Všichni do spižíren a zamknout!',
    peace: 'Prosím, už dost. Zásoby mizí, nikdo nespí, pořád to počítáme znovu a nevychází to.',
    gift: 'To je pro nás? Opravdu? Děkujeme, děkujeme. Hned to schováme, kdyby něco.',
    help: 'Rod {foe} nám jde po zásobách! Pomozte, prosíme, sami to neustojíme.',
    refuse: 'To nejde, to je moc velké riziko. Co kdyby se něco stalo?',
    epitaph: 'Báli se dlouhé zimy. Nedočkali se jí.',
    embassy: 'Mohli bychom si vyměnit značky? Jen abychom věděli, že jste to vy, když v noci něco zašustí.',
    view: 'Kdybyste nám ukázali svá sídla, ukážeme vám naše. Většinu. Tedy všechna, všechna, samozřejmě.',
    borders: 'Mohli bychom chodit přes vaše území? Okolo je to daleko a venku je tolik věcí, které nás můžou sníst. Vy přes naše smíte také.',
    warNews: 'Museli jsme napadnout rod {foe}, než napadne on nás. Vás nenapadneme. Pokud tedy nic nechystáte. Nechystáte?',
    peaceNews: 'S rodem {foe} je mír, konečně. Vylézáme ze spižíren. Pomalu. Po jednom.',
    markNews: 'Máme značku u rodu {foe} a on u nás. Konečně víme, co dělá. Nespíme o nic líp, ale víme to.',
    vassalNews: 'Kmen {foe} jsme museli podrobit, byl moc blízko zásob. Teď je náš, takže je to v pořádku. Asi.',
    freeNews: 'Osvobodili jsme kmen {foe}. Svobodný soused je menší starost než cizí posádka u spižíren. Doufáme.',
    take: 'Vaše sídlo jsme museli zabrat, bylo moc blízko. Teď je naše a je pořád moc blízko. Vám.',
    win: 'My? Vyhráli? Opravdu? Tak to teď budeme muset hlídat. Všechno. Pořád.',
    lose: 'Blahopřejeme, blahopřejeme. Zásoby nám necháte, že ano? Aspoň ty malé?',
  },
  // Rozespalí dobráci, mluví málo a chtějí hlavně klid.
  morv: {
    greet: 'Hm. Sousedé. Buďte potichu a budeme spolu vycházet.',
    war: 'Vzbudili jste nás. Někdo to teď musí odnést.',
    warOn: 'Dobře. Vyřídíme to před zimou, ať je pak klid.',
    peace: 'Jde na nás spaní. Dobojujeme to jindy, nebo vůbec.',
    gift: 'Med by byl lepší. Ale potěšilo to.',
    help: 'Rod {foe} dělá hluk. Pomozte ho ztišit, ať se dá spát.',
    refuse: 'Ne. A podruhé se neptejte, usínáme.',
    epitaph: 'Bílá skála spí. Tentokrát ji nikdo nevzbudí.',
    embassy: 'Dejte si k nám značku. My k vám taky. Pak nemusíme tolik mluvit.',
    view: 'Ukažte, kde bydlíte. Ukážeme, kde spíme. Ať o sebe nezakopáváme.',
    borders: 'Půjdeme přes vás. Vy smíte přes nás. Našlapujte zlehka.',
    warNews: 'Rod {foe} nás vzbudil. Ostatní ať jsou potichu.',
    peaceNews: 'Mír s rodem {foe}. Jdeme spát.',
    markNews: 'Rod {foe} má u nás značku. My u něj. Ať se u ní mluví potichu.',
    vassalNews: 'Kmen {foe} je teď náš. Dělal hluk.',
    freeNews: 'Kmen {foe} je volný. Ať má klid. My ho chceme taky.',
    take: 'Sídlo je naše. Bylo tam hlučno. Už není.',
    win: 'Tak. Hotovo. Teď bude konečně ticho.',
    lose: 'Vyhráli jste. Dobře. Vládněte potichu.',
  },
  // Smutné a moudré, vědí, jak to končí, a mrzí je to.
  lume: {
    greet: 'Viděly jsme vás přicházet. Viděly jsme už přicházet mnoho rodů. Buďte vítáni, dokud to jde.',
    war: 'Četly jsme, jak tohle končí, a přesto to děláme. Odpusťte nám to. My si to neodpustíme.',
    warOn: 'Tak i vy. Zapíšeme to, jako jsme zapsaly všechny před vámi. Je nám z toho smutno.',
    peace: 'Dost svitků už shořelo. Skončeme to, než nezbude nikdo, kdo by to sepsal.',
    gift: 'Laskavost je vzácná a dlouho nevydrží. O to víc děkujeme.',
    help: 'Rod {foe} pálí, co jsme sepsaly. Neprosíme rády, ale prosíme.',
    refuse: 'Ne. Víme, kam by to vedlo, a tam už jít nechceme.',
    epitaph: 'Svitky zůstaly. Není, kdo by je četl.',
    embassy: 'Vyměňme si značky. Rody, které spolu přestaly mluvit, máme zapsané na zvláštní polici. Je dlouhá.',
    view: 'Ukažte nám svá sídla a my vám svá. Ať je aspoň zapsáno, kde všechno stálo.',
    borders: 'Otevřeme si hranice. Meze mezi rody jsme viděly vznikat i mizet a pokaždé to někoho stálo příliš.',
    warNews: 'Zapisujeme válku s rodem {foe}. Je to smutná kapitola a píšeme ji vlastním brkem.',
    peaceNews: 'S rodem {foe} jsme uzavřely mír. Zapsaly jsme ho malým písmem, takové zápisy déle vydrží.',
    markNews: 'S rodem {foe} jsme si vyměnily značky. Jeho omyly teď budeme zapisovat z větší blízkosti.',
    vassalNews: 'Kmen {foe} jsme vzaly pod křídla. Víme, jak takové kapitoly končí, a přesto ji píšeme.',
    freeNews: 'Kmen {foe} je zase svobodný. Je to jeden z mála zápisů, které jsme psaly rády.',
    take: 'Vaše sídlo jsme zapsaly pod naše jméno. Škrtat to vaše nás netěšilo.',
    win: 'Věděly jsme, že to takhle skončí. Radost z toho nemáme. Zapíšeme vás hezky.',
    lose: 'Zapsaly jsme vaše vítězství. Všechna vítězství před vámi máme zapsaná také. Leží o pár polic níž.',
  },
}

/**
 * Občasné vtipné obměny: zazní zhruba v jednom případě ze tří místo základní repliky a drží povahu rodu.
 * Epitaf a slova na konci hry obměnu nemají, ty zůstávají vážné.
 */
export const JOKES: Partial<Record<NationId, Partial<Voice>>> = {
  aur: {
    greet: 'Dobrý den! Promiňte ten nepořádek, zrovna přestavujeme řeku.',
    war: 'Je nám to hrozně líto. Sepsali jsme vám omluvný dopis, ale museli jsme jím ucpat hráz.',
    warOn: 'Válka? Teď? Máme rozdělanou hráz! Nešlo by to až po dostavbě?',
    peace: 'Navrhujeme mír. A omlouváme se za ten strom, co vám spadl na sídlo. I za ty ostatní.',
    gift: 'Děkujeme! Je to moc hezké. Dá se to ohlodat?',
    help: 'Rod {foe} o naší hrázi říká, že je to hromada klacků. Pomozte nám, prosím. Je to nosná hromada klacků.',
    refuse: 'Rádi bychom, ale celý rod má tenhle týden hráz. Příští týden taky.',
    embassy: 'Vytyčíme si u vás značku? Slibujeme, že kůl, na kterém bude, neohlodáme. Tedy ne celý.',
    view: 'Ukažte nám svá sídla a my vám svá. Ta naše poznáte snadno, kolem nich už nerostou stromy.',
    borders: 'Smíme přes vaše území? Kdyby po nás zůstal pařez, předem se omlouváme. Kdyby jich bylo víc, tak také.',
    warNews: 'S rodem {foe} máme drobný spor o údolí. Všem ostatním se omlouváme za hluk.',
    peaceNews: 'S rodem {foe} je mír. Omluvili jsme se jim za sebe a pro jistotu i nám za ně.',
    markNews: 'Rod {foe} má u nás značku a my u něj. Tu svou jsme pro jistotu natřeli, aby nehnila.',
    vassalNews: 'Kmenu {foe} jsme vysvětlili, že mu s námi bude líp. Poslouchal pozorně, palisádu už neměl.',
    freeNews: 'Osvobodili jsme kmen {foe}. Palisádu mu opravíme, je to to nejmenší. Rozbili jsme ji my.',
    take: 'Sídlo je teď naše a stydíme se. Ne tolik, abychom ho vrátili.',
  },
  khar: {
    greet: 'Kdo vám dovolil nás objevit? No dobře. Vítejte. Východ je támhle.',
    war: 'Váš posel pozdravil starostu „dobrý den“. Jaký dobrý? Co je na něm dobrého? Válka!',
    warOn: 'Výborně! Stejně jsme na vás byli naštvaní, jen jsme nevěděli proč.',
    peace: 'Mír. Zlobit se budeme dál, jen potichu.',
    gift: 'Dar. Aha. A co za to chcete? Nic? To je podezřelé. Děkujeme.',
    help: 'Rod {foe} se na nás křivě podíval. Přes celé údolí. Pojďte jim to s námi vysvětlit.',
    refuse: 'Ne. A zapisujeme si, že jste se ptali.',
    embassy: 'Dejte si k nám značku. Ale ke vchodu, dál ne. A ať nepáchne víc než naše.',
    view: 'Řekneme vám, kde bydlíme, a vy nám taky. Ne abyste chodili na návštěvu. Jen ať víte, kam nechodit.',
    borders: 'Otevřete hranice. My taky otevřeme. Ale zamračeně, ať je jasné, že neradi.',
    warNews: 'Rod {foe} ví proč. A jestli neví, tím hůř pro něj.',
    peaceNews: 'Mír s rodem {foe}. Nikdo ať nám neblahopřeje.',
    markNews: 'Značka rodu {foe} stojí u naší nory. Kdo o ni zakopne, ať si stěžuje jemu.',
    vassalNews: 'Kmen {foe} je náš. Ptal se proč. Už se neptá.',
    freeNews: 'Pustili jsme kmen {foe} na svobodu. Ať nám neděkuje, to nesnášíme.',
    take: 'Vaše sídlo jsme vzali. Stěžovat si můžete u palisády. Už tam není.',
  },
  thal: {
    greet: 'Ahoj! Vy žijete na suchu? To musí být hrozné. Chcete šplouchnout?',
    war: 'Vyhlašujeme vám válku! Řekly jsme to správně? Vždycky jsme to chtěly zkusit.',
    warOn: 'Jú, válka! Počkejte, a která strana jsme my?',
    peace: 'Dáme si pauzu? Zapomněly jsme, o co šlo, a žádná to nechce přiznat.',
    gift: 'Děkujeme! Už nám to spadlo do řeky, ale bylo to krásné.',
    help: 'Rod {foe} nám nechce vrátit míč. Tedy sídlo. Pomůžete nám?',
    refuse: 'Ne, to zní jako práce.',
    embassy: 'Značku jsme vám už udělaly, ale odplavala. Zkusíme to znovu a tentokrát obě strany?',
    view: 'Budeme hrát na schovávanou, nebo si rovnou řekneme, kde kdo bydlí? Schovávaná s vámi není ono, neumíte se potopit.',
    borders: 'Pustíte nás k sobě a my vás k nám? Máte prý pěknou tůň. Vojsko jde s námi, ale taky se chce jen vykoupat.',
    warNews: 'Válčíme s rodem {foe}. Zatím vedeme, aspoň myslíme. Body nikdo nepočítá.',
    peaceNews: 'Mír s rodem {foe}! Kdo vyhrál, nevíme, ale oslavu děláme my.',
    markNews: 'Rod {foe} si u nás vytyčil značku. Už ji třikrát někdo přeplaval. Nevíme kdo. Víme.',
    vassalNews: 'Kmen {foe} je náš nový spoluhráč. Zatím se moc nesměje, ale to přijde.',
    freeNews: 'Kmen {foe} je volný! Oslava je před jeho palisádou, dovnitř nás nepustil.',
    take: 'Vaše sídlo je teď naše! Nebojte, je v dobrých tlapkách. V mokrých, ale dobrých.',
  },
  sylv: {
    greet: 'Vítejte. Ta vaše hlídka u vchodu mimochodem spí. Jen to tak říkáme.',
    war: 'Vyhlašujeme vám válku. Vlastně už od úterý, ale nechtěly jsme vás rušit.',
    warOn: 'Odvážné. Hloupé, ale odvážné. To první vám necháme vytesat na pomník.',
    peace: 'Nabízíme mír. Ne že bychom prohrávaly, jen nám došly nápady, co vám ještě provést.',
    gift: 'Jak milé. Příště stačí slepice.',
    help: 'Rod {foe} nám přestal věřit. Nechápeme proč. Pomůžete nám ho přesvědčit?',
    refuse: 'Ne. Ale ptejte se dál, baví nás to.',
    embassy: 'Vyměníme si značky? My u vás jednu máme od jara, takhle to aspoň bude zdvořilé.',
    view: 'Vyměníme si pohled na sídla? Ta vaše už známe, jde nám o dojem rovnosti.',
    borders: 'Žádáme o otevření hranic. Chodíme tudy už dlouho, jen bychom rády přestaly našlapovat.',
    warNews: 'O rodu {foe} se říká, že je s námi ve válce. Nevyvracíme to.',
    peaceNews: 'Mír s rodem {foe}. Čtěte to jako přestávku.',
    markNews: 'Rod {foe} má u nás značku. Je z ní vidět přesně to, co vidět být má.',
    vassalNews: 'Kmen {foe} nám odvádí dobrovolné dary. Míru dobrovolnosti určujeme my.',
    freeNews: 'Kmen {foe} je díky nám svobodný. Účet neposíláme. Zatím.',
    take: 'Sídlo je naše. Berte to tak, že máte o jednu starost méně.',
  },
  tark: {
    greet: 'Stojíte před Tisícem tlap. Je nás zhruba dvě stě padesát, ať nemusíte počítat.',
    war: 'Vyhlašujeme vám válku, čestně a předem. Vyli jsme to už včera v noci, ale prý jste to měli za počasí.',
    warOn: 'Smečka přijímá. Zavyjeme vám, až začneme, ať je to spravedlivé.',
    peace: 'Smečka nabízí mír. Vůdce se chtěl bít dál, ale přehlasovala ho jeho matka.',
    gift: 'Smečka děkuje. O dar se čestně popereme.',
    help: 'Rod {foe} nazval našeho vůdce pejskem. To se smývá jen bojem.',
    refuse: 'Ne. Radili jsme se o tom celou noc. Tedy vyli, ale vyšlo z toho ne.',
    embassy: 'Smečka vám nabízí výměnu značek. Tu naši vytyčí vůdce osobně. Je to čest, i když to tak nevypadá.',
    view: 'Ukážeme vám svá sídla a vy nám svá. Ta naše stejně slyšíte každý úplněk.',
    borders: 'Smečka žádá průchod a nabízí svůj. Půjdeme potichu. Kromě úplňku, to nám nikdo nemůže mít za zlé.',
    warNews: 'Smečka jde na rod {foe}. Kdo v noci slyšel vytí, to nebyla píseň, to bylo oznámení.',
    peaceNews: 'Mír s rodem {foe}. Zavyli jsme si spolu. Falešně, ale spolu.',
    markNews: 'Rod {foe} má značku na našem území. Je to jediná cizí značka, kterou jsme nepřeznačili.',
    vassalNews: 'Kmen {foe} teď patří ke smečce. Výt se učí pomalu, ale snaží se.',
    freeNews: 'Kmen {foe} je volný. Smečka nic nežádá. Kus zvěřiny by ale neurazil.',
    take: 'Sídlo je naše. Jeho obránci bojovali dobře. Dnes v noci vyjeme i za ně.',
  },
  zahi: {
    greet: 'Dobrý den. Tohle nejsou zásoby, takhle plné tváře máme od narození.',
    war: 'Spočítali jsme si, že když vás napadneme první, budeme se bát kratší dobu.',
    warOn: 'Válka! To je bod sedm na našem seznamu obav! Hned za zimou a jestřábem!',
    peace: 'Prosíme o mír. Došla nám místa, kam se schovat, a ve spižírně už je plno.',
    gift: 'Děkujeme! Zakopali jsme to na bezpečném místě. Teď si jen vzpomenout, kde to bylo.',
    help: 'Rod {foe} se dívá na naši spižírnu. Zatím se jen dívá, ale jak dlouho? Pomozte!',
    refuse: 'Ne, promiňte. Zeptali jsme se nejodvážnějšího z nás a ten omdlel.',
    embassy: 'Vyměníme si značky? Tu naši u vás prosím nehledejte, bude schovaná. Ale bude tam, čestné slovo.',
    view: 'Ukážeme vám svá sídla, když nám ukážete svá. Spižírny na tom obrázku nejsou. Žádné nemáme.',
    borders: 'Pustíte nás přes své území? Poběžíme rychle a při zemi, ani nás neuvidíte. My vás u nás uvidíme, ale to je jen opatrnost.',
    warNews: 'Jsme ve válce s rodem {foe}. Prosíme všechny ostatní, ať nedělají prudké pohyby.',
    peaceNews: 'Mír s rodem {foe}! Přepočítali jsme zásoby čtyřikrát a konečně to vyšlo stejně.',
    markNews: 'Rod {foe} má u nás značku. Postavili jsme mu ji daleko od spižíren. Hodně daleko.',
    vassalNews: 'Kmen {foe} nám odvádí zásoby. Přepočítáváme je každý večer, co kdyby si to rozmyslel.',
    freeNews: 'Kmen {foe} je volný. Poděkoval nám. Co tím myslel?',
    take: 'Sídlo je naše. Jeho zásoby jsme přepočítali. Dvakrát. Děkujeme.',
  },
  morv: {
    greet: 'Hm? Už je jaro? Ne? Tak proč mluvíte?',
    war: 'Válka. Řekli bychom víc, ale museli bychom se posadit.',
    warOn: 'Válka. Dobře. Vzbuďte nás, až dorazíte.',
    peace: 'Mír. Zívli jsme uprostřed bitvy. To je znamení.',
    gift: 'Děkujeme. Snědli jsme to. Bylo to k jídlu?',
    help: 'Rod {foe} nám chodí po zádech. Mysleli si, že jsme kopec.',
    refuse: 'Ne. Leží se nám dobře.',
    embassy: 'Značku. My u vás, vy u nás. Otřeme se o strom a je to. Jen ať je pevný.',
    view: 'Ukážeme vám, kde spíme. Abyste věděli, kde být potichu. Vy ukažte, kde bydlíte.',
    borders: 'Pusťte nás přes své území, pustíme vás přes naše. V zimě možná zůstaneme ležet, toho si nevšímejte.',
    warNews: 'Jdeme na rod {foe}. Pomalu. Ale dojdeme.',
    peaceNews: 'S rodem {foe} je klid. Kdo ho zkazí, toho si najdeme. Na jaře.',
    markNews: 'Značka rodu {foe} stojí u brlohu. Dobře se o ni drbou záda.',
    vassalNews: 'Kmen {foe} jsme si vzali k sobě. Bude nás budit na jaro.',
    freeNews: 'Pustili jsme kmen {foe}. Hlídat ho se nám nechtělo.',
    take: 'Vzali jsme vám sídlo. Dobře se v něm leží.',
  },
  lume: {
    greet: 'Vítejte. Máme o vás tři svitky. Ve dvou to s vámi dopadne špatně, třetí je kuchařka.',
    war: 'Vyhlašujeme vám válku. Odůvodnění má čtyřicet svitků, pošleme je po částech. Je to smutné čtení.',
    warOn: 'Válka. Ach jo. Zrovna jsme měly rozepsanou kapitolu o tom, jak jste mírumilovní.',
    peace: 'Nabízíme mír. Válčí se ve dne a to my spíme.',
    gift: 'Děkujeme. Zapsaly jsme to do kroniky pod „důvody k naději“. Je to první záznam.',
    help: 'Rod {foe} tvrdí, že čtení je k ničemu. Nejvíc nás trápí, že mu to nemůžeme vyvrátit písemně.',
    refuse: 'Ne. Otočily jsme nad tím hlavou. Celou dokola.',
    embassy: 'Vyměňme si značky. Tu vaši si opíšeme třikrát, kdyby něco shořelo. Ono obvykle něco shoří.',
    view: 'Ukažte nám svá sídla, my vám svá. V noci jsme si je stejně prohlédly shora, tohle je pro pořádek.',
    borders: 'Otevřete nám hranice a my vám. Létáme přes ně už teď, ale rády bychom to měly písemně.',
    warNews: 'Válčíme s rodem {foe}. Kronika to vylíčí nestranně. Píšeme ji my.',
    peaceNews: 'Mír s rodem {foe}. Kapitolu jsme zavřely. Záložku jsme v ní nechaly.',
    markNews: 'Rod {foe} má u nás značku. Zapsaly jsme ji do seznamu věcí, které dobře začaly.',
    vassalNews: 'Kmen {foe} je náš. V kronice stojí, že o to požádal. Kroniku vedeme my.',
    freeNews: 'Kmen {foe} je volný. Zapsaly jsme to dvakrát, dobré zprávy se snadno ztrácejí.',
    take: 'Sídlo je naše. V kronice jsme mu nechaly vaše jméno v závorce. Závorky časem blednou.',
  },
}

/**
 * Replika rodu, nebo `fallback`, když rod vlastní hlas nemá (krysáci, svobodné kmeny). Se `seed` (tah a číslo hráče)
 * zazní občas vtipná obměna; stejný `seed` dá vždy stejnou repliku, takže se v otevřeném okně nemění.
 */
export function voice(nation: NationId, key: keyof Voice, fallback = '', seed?: number): string {
  const joke = seed !== undefined && seed % 3 === 0 ? JOKES[nation]?.[key] : undefined
  return joke ?? VOICE[nation]?.[key] ?? fallback
}

/** Replika za hlášením třetím stranám: „ Vůdce: „…““, nebo prázdný text, když rod hlas nemá. `name` nahradí `{foe}`. */
export function voiceNews(nation: NationId, leader: string, key: keyof Voice, name: string, seed: number): string {
  const line = voice(nation, key, '', seed).replace('{foe}', name)
  return line ? ` ${leader}: „${line}“` : ''
}

/** Hlas svobodného kmene. Kmeny jsou usazení krysáci: na staré řemeslo vzpomínají a nové berou vážně. */
export interface TribeVoice {
  /** První setkání a kmen, se kterým hráč zatím nic nemá. */
  greet: string
  /** Kmen má hráče za přítele. */
  friend: string
  /** Kmen je hráčův spojenec. */
  ally: string
  /** Hráč kmen napadl. */
  foe: string
  /** Podrobený kmen mluví ke svému pánovi. */
  lord: string
  /** Poděkování za splněný úkol. */
  thanks: string
  /** Kmen se vzbouřil a je znovu svobodný. */
  revolt: string
}

export const TRIBES: Record<StateKind, TribeVoice> = {
  // Řemeslný: nemluvní dříči, chválí neradi.
  prod: {
    greet: 'Dřív jsme sídla vypalovali, teď je stavíme. Řemeslo je to podobné, jen z druhého konce.',
    friend: 'Pro přátele děláme poctivě. Skoro tak poctivě, jako jsme kdysi kradli.',
    ally: 'Vaše dílny jsou naše dílny. Naše dílny jsou pořád naše, ale chápete, jak to myslíme.',
    foe: 'Tak takhle. Dobře. Palisádu jsme stavěli sami a víme, co vydrží.',
    lord: 'Děláme, co poručíte. Kladivo ale držíme my, na to pamatujte.',
    thanks: 'Dobrá práce. To od nás uslyší málokdo.',
    revolt: 'Dozor odešel a dílna zase patří těm, kdo v ní dělají.',
  },
  // Kupecký: všechno má cenu a všechno si zapisují.
  gold: {
    greet: 'Vítejte. Dřív jsme brali bez placení, dnes bereme s přirážkou. Je to bezpečnější a vynáší to víc.',
    friend: 'Přátelům dáváme slevu. Jak velkou, to je obchodní tajemství.',
    ally: 'Spojenectví je taky smlouva. Tu s vámi jsme podepsali rádi a jen jednou.',
    foe: 'Napadnout nás vyjde draho. Účet vám posíláme přes palisádu.',
    lord: 'Odvádíme, co žádáte. Vedeme si o tom záznamy, kdyby se časy změnily.',
    thanks: 'Splněno a vyrovnáno. S vámi je radost počítat.',
    revolt: 'Dluh je splacen. Ode dneška zase účtujeme sami za sebe.',
  },
  // Rolnický: prostí, mluví o úrodě a počasí.
  food: {
    greet: 'Dobrý den. Dřív jsme pole plenili, teď je okopáváme. Je to větší dřina, ale nikdo za námi neběhá s klackem.',
    friend: 'Kdo pomůže při sklizni, ten u nás hlady neumře. A vy jste pomohli.',
    ally: 'Co vyroste u nás, vyroste i pro vás. Jen na jaře nechoďte přes záhony.',
    foe: 'Pošlapali jste nám úrodu. Motyka se dá držet i jinak, to jsme nezapomněli.',
    lord: 'My sklízíme a vy berete. Kdysi jsme to dělali jiným, tak aspoň víme, jaké to je.',
    thanks: 'Zaplať vám to déšť. Budeme si to pamatovat do příští sklizně, a to je u nás dlouho.',
    revolt: 'Úroda je zase celá naše. Pán se o ni stejně nikdy nestaral.',
  },
  // Učený: pedanti, všechno měří a zapisují.
  sci: {
    greet: 'Vítejte. Kdysi jsme svitky brali na podpal, dnes je čteme. Mrzí nás, v jakém pořadí jsme na to přišli.',
    friend: 'S přáteli se dělíme o to, co víme. O to, co jen tušíme, až se spojenci.',
    ally: 'Co vybádáme, uslyšíte první. Včetně věcí, které byste slyšet nechtěli.',
    foe: 'Spočítali jsme, jak dlouho palisáda vydrží. Výsledek vás nepotěší.',
    lord: 'Bádáme pro vás, jak žádáte. Závěry si ale děláme vlastní.',
    thanks: 'Děkujeme. Zapsali jsme si to jako ověřený poznatek: s vámi se dá počítat.',
    revolt: 'Pokus s cizí nadvládou skončil. Závěr: neosvědčila se.',
  },
  // Posvátný: zbožní obrácení lupiči.
  culture: {
    greet: 'Buďte vítáni. Dřív jsme loupili, pak jsme prozřeli. Loupit jsme přestali o něco později.',
    friend: 'Zpíváme za vás při každém úplňku. Falešně, ale upřímně.',
    ally: 'Vaše jméno zní v našich zpěvech hned za Starým dubem. Před ním nezní nikdo.',
    foe: 'Vztáhli jste tlapu na posvátné místo. Odpustíme vám. Později. Teď střílíme.',
    lord: 'Sloužíme vám, jak si přejete. Starý dub se dívá a má dlouhou paměť.',
    thanks: 'Starý dub vám to přičte k dobru. My také, a my jsme blíž.',
    revolt: 'Znamení byla jasná: pán odešel a nevrátil se. Jsme opět svobodní.',
  },
}

/** Replika svobodného kmene podle jeho zaměření. */
export function tribeVoice(kind: StateKind, key: keyof TribeVoice): string { return TRIBES[kind][key] }

/**
 * Krysáci: hladoví, drzí a bez výčitek, mluví krátce. Ke každé příležitosti mají několik replik:
 * `burnt` po vypálení brlohu, `raid` po vyplenění sídla, `settle` když se z brlohu stane svobodný kmen.
 */
export const RATS = {
  burnt: ['Stejně tam táhlo.', 'To nebyl brloh, to byl domov! No dobře, brloh. Ale náš.', 'Vyhrabeme si jiný. Vždycky si vyhrabeme jiný.'],
  raid: ['Bylo otevřeno. Skoro.', 'My nekrademe. Jen to teď máme u sebe.', 'Díky za zásoby. Přijdeme zas, až dojdou.'],
  settle: ['Dost bylo běhání. Postavili jsme plot a teď je to naše doopravdy.', 'Loupit nás přestalo bavit. Teď budeme slušní. Uvidíme, jak dlouho.', 'Kdo má co ztratit, ten se usadí. My už máme.'],
} satisfies Record<string, string[]>

/** Replika krysáků; `seed` (tah a místo) vybírá, která zazní. */
export function ratVoice(key: keyof typeof RATS, seed: number): string { const l = RATS[key]; return l[Math.abs(Math.trunc(seed)) % l.length] }

/**
 * Havěť: veverka zlodějka je uspěchaná a o svém právu na cizí žaludy nepochybuje, labuť je povýšená a břeh má za svůj.
 * `out` veverka vylezla z lesa, `steal` kradla, `caught` byla chycena, `gone` utekla s kořistí;
 * `land` labuť připlula, `eat` žere ze břehu, `dead` její poslední slova; `sail` morská prasátka, která labuť přivezla,
 * `click` co prasátko řekne, když na ně hráč klikne. Morské prasátko mluví slovensky.
 */
export const VERMIN = {
  out: ['Jen se dívám. Zatím.', 'Hezká pokladnice. Škoda, že je tak plná.', 'Já tu nejsem. Nikdo tu není.'],
  steal: ['To není krádež, to je uskladnění.', 'Zakopu je na zimu. Kam, to zapomenu, takže je to skoro spravedlivé.', 'Vám by se jen povalovaly.'],
  caught: ['Dobře, dobře! Stejně už jsem nevěděla, kam s tím.', 'Tohle se mi stává jen u vás.', 'Berte to jako úschovu. Ještě se uvidíme.'],
  gone: ['Děkuji za spolupráci.', 'Na jaře z toho vyroste les. Nemáte zač.', 'Kdybyste je hledali, já budu taky.'],
  land: ['Tento břeh je odteď můj. Děkuji, že jste ho udržovali.', 'Neobtěžujte se vítáním.', 'Ustupte. Stojíte mi ve výhledu na vaše zásoby.'],
  eat: ['Nic moc. Přidejte.', 'Jím jen z povinnosti. Někdo tu musí mít úroveň.', 'Syčím, tedy jsem.'],
  dead: ['Tohle si odnesete. Mám příbuzné.', 'Takhle se s krásou nezachází.', 'Stejně se to nedalo jíst.'],
  sail: ['Dobrý deň, sme z\u00a0mora. Kde máte špajzu?', 'Labuť nás vyhodila tu. Vraj konečná.', 'Sme morské, ale plávať nevieme. Preto tá labuť.'],
  click: [
    'Čo čumíš? Prasiatko si ešte nevidel?',
    'Nie som morča. Som morské. To je rozdiel.',
    'Kvík. To bolo po slovensky.',
    'Ja som z\u00a0mora. A\u00a0ty si odkiaľ?',
    'Neklikaj na mňa, šteklí to.',
    'Máš mrkvu? Nemáš? Tak načo sme sa bavili.',
    'Rozumieš mi? Dobre. Ja tebe nie.',
    'Nie prasátko. Prasiatko. Ale píšte si, ako chcete.',
    'Krysáci? Nepoznám. My sme lepšia spoločnosť.',
    'Nekradneme. Iba ochutnávame.',
  ],
} satisfies Record<string, string[]>

/** Replika havěti; `seed` (tah a místo) vybírá, která zazní. */
export function verminVoice(key: keyof typeof VERMIN, seed: number): string { const l = VERMIN[key]; return l[Math.abs(Math.trunc(seed)) % l.length] }
