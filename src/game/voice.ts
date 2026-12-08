// Hlasy rodů v diplomacii. Každý druh má vlastní povahu a citové zabarvení (viz poznámka u každého); cynické jsou jen
// lišky. Temný tón dělá rozpor mezi tím, jak upřímně rody mluví, a tím, co na mapě dělají. Čísla a pravidla do replik
// nepatří, ta stojí vždy až za nimi.
import type { NationId } from './data.ts'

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
  },
}

/**
 * Občasné vtipné obměny: zazní zhruba v jednom případě ze tří místo základní repliky a drží povahu rodu.
 * Epitaf obměnu nemá, ten zůstává vážný.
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
  },
  khar: {
    greet: 'Kdo vám dovolil nás objevit? No dobře. Vítejte. Východ je támhle.',
    war: 'Váš posel pozdravil starostu „dobrý den“. Jaký dobrý? Co je na něm dobrého? Válka!',
    warOn: 'Výborně! Stejně jsme na vás byli naštvaní, jen jsme nevěděli proč.',
    peace: 'Mír. Zlobit se budeme dál, jen potichu.',
    gift: 'Dar. Aha. A co za to chcete? Nic? To je podezřelé. Děkujeme.',
    help: 'Rod {foe} se na nás křivě podíval. Přes celé údolí. Pojďte jim to s námi vysvětlit.',
    refuse: 'Ne. A zapisujeme si, že jste se ptali.',
  },
  thal: {
    greet: 'Ahoj! Vy žijete na suchu? To musí být hrozné. Chcete šplouchnout?',
    war: 'Vyhlašujeme vám válku! Řekly jsme to správně? Vždycky jsme to chtěly zkusit.',
    warOn: 'Jú, válka! Počkejte, a která strana jsme my?',
    peace: 'Dáme si pauzu? Zapomněly jsme, o co šlo, a žádná to nechce přiznat.',
    gift: 'Děkujeme! Už nám to spadlo do řeky, ale bylo to krásné.',
    help: 'Rod {foe} nám nechce vrátit míč. Tedy sídlo. Pomůžete nám?',
    refuse: 'Ne, to zní jako práce.',
  },
  sylv: {
    greet: 'Vítejte. Ta vaše hlídka u vchodu mimochodem spí. Jen to tak říkáme.',
    war: 'Vyhlašujeme vám válku. Vlastně už od úterý, ale nechtěly jsme vás rušit.',
    warOn: 'Odvážné. Hloupé, ale odvážné. To první vám necháme vytesat na pomník.',
    peace: 'Nabízíme mír. Ne že bychom prohrávaly, jen nám došly nápady, co vám ještě provést.',
    gift: 'Jak milé. Příště stačí slepice.',
    help: 'Rod {foe} nám přestal věřit. Nechápeme proč. Pomůžete nám ho přesvědčit?',
    refuse: 'Ne. Ale ptejte se dál, baví nás to.',
  },
  tark: {
    greet: 'Stojíte před Tisícem tlap. Je nás zhruba dvě stě padesát, ať nemusíte počítat.',
    war: 'Vyhlašujeme vám válku, čestně a předem. Vyli jsme to už včera v noci, ale prý jste to měli za počasí.',
    warOn: 'Smečka přijímá. Zavyjeme vám, až začneme, ať je to spravedlivé.',
    peace: 'Smečka nabízí mír. Vůdce se chtěl bít dál, ale přehlasovala ho jeho matka.',
    gift: 'Smečka děkuje. O dar se čestně popereme.',
    help: 'Rod {foe} nazval našeho vůdce pejskem. To se smývá jen bojem.',
    refuse: 'Ne. Radili jsme se o tom celou noc. Tedy vyli, ale vyšlo z toho ne.',
  },
  zahi: {
    greet: 'Dobrý den. Tohle nejsou zásoby, takhle plné tváře máme od narození.',
    war: 'Spočítali jsme si, že když vás napadneme první, budeme se bát kratší dobu.',
    warOn: 'Válka! To je bod sedm na našem seznamu obav! Hned za zimou a jestřábem!',
    peace: 'Prosíme o mír. Došla nám místa, kam se schovat, a ve spižírně už je plno.',
    gift: 'Děkujeme! Zakopali jsme to na bezpečném místě. Teď si jen vzpomenout, kde to bylo.',
    help: 'Rod {foe} se dívá na naši spižírnu. Zatím se jen dívá, ale jak dlouho? Pomozte!',
    refuse: 'Ne, promiňte. Zeptali jsme se nejodvážnějšího z nás a ten omdlel.',
  },
  morv: {
    greet: 'Hm? Už je jaro? Ne? Tak proč mluvíte?',
    war: 'Válka. Řekli bychom víc, ale museli bychom se posadit.',
    warOn: 'Válka. Dobře. Vzbuďte nás, až dorazíte.',
    peace: 'Mír. Zívli jsme uprostřed bitvy. To je znamení.',
    gift: 'Děkujeme. Snědli jsme to. Bylo to k jídlu?',
    help: 'Rod {foe} nám chodí po zádech. Mysleli si, že jsme kopec.',
    refuse: 'Ne. Leží se nám dobře.',
  },
  lume: {
    greet: 'Vítejte. Máme o vás tři svitky. Ve dvou to s vámi dopadne špatně, třetí je kuchařka.',
    war: 'Vyhlašujeme vám válku. Odůvodnění má čtyřicet svitků, pošleme je po částech. Je to smutné čtení.',
    warOn: 'Válka. Ach jo. Zrovna jsme měly rozepsanou kapitolu o tom, jak jste mírumilovní.',
    peace: 'Nabízíme mír. Válčí se ve dne a to my spíme.',
    gift: 'Děkujeme. Zapsaly jsme to do kroniky pod „důvody k naději“. Je to první záznam.',
    help: 'Rod {foe} tvrdí, že čtení je k ničemu. Nejvíc nás trápí, že mu to nemůžeme vyvrátit písemně.',
    refuse: 'Ne. Otočily jsme nad tím hlavou. Celou dokola.',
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
