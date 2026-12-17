// Texty pro hráče: průvodce pro začátek (ukazuje ho encyklopedie), okno O hře a diagnostika. Pravidla jsou v encyklopedii (pedia.ts).
import type { Hud } from './hud.ts'
import type { NationId } from '../game/data.ts'
import { SQUIRREL, SWAN, ERAS, GOLDEN_TURNS, OAK } from '../game/data.ts'
import { ATT, DIPLO_TECH, GARRISON_SHARE, SIEGE_UNITS, WONDER_TURNS, embassyWord } from '../game/rules.ts'
import { TECHS } from '../game/data.ts'
import { ALLY, FOE_TURNS, FRIEND, KEEP_RANGE, LORD_LEVEL, REVOLT_TURNS, STATE_BONUS, STATE_FROM, STATE_MAX } from '../game/states.ts'
import { cityIconUrl, unitIconUrl } from '../view/nationArt.ts'
import { NB, UI, buildHtml, esc, ic } from './hud.ts'

/** Návod pro začátek po kapitolách: nadpis, obrázky a text. Ukazuje ho první záložka encyklopedie. */
export function guidePages(nat: NationId): [string, string, string][] {
  const img = (src: string, w: number) => `<img src="${src}" style="width:${w}px" alt="">`
  const pic = (name: string, w = 72) => img(`${UI}${name}.png`, w)
  const upic = (type: string, w = 72) => img(unitIconUrl(type, nat), w)
  const li = (items: string[]) => `<ul>${items.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`
  const pages: [string, string, string][] = [
    ['O co jde', pic(`p_b_${nat}`, 120) + pic('f_ruins', 96) + pic('b_wonder', 80),
      `<p>${esc('Vedete svůj rod v zemi, kde osiřel Starý dub. Hraje se na tahy: nejdřív rozdáte rozkazy vy, potom táhnou soupeři a krysáci. Délku hry volíte při zakládání (běžně 120 tahů).')}</p>` +
      li(['Dobytí: držte své sídelní město a většinu cizích po 5 tahů.', `Projekt Starý dub: Kalendář hvozdu odemkne vědecký projekt. Sazenici zasadíte ve výzkumu hned na kterékoli volné pole svého území a roste vědou rodu místo výzkumu: stojí ${OAK.cost} vědy a ${OAK.fee} žaludů za každý tah (bez žaludů projekt stojí). V zimě neroste a věda se mění na žaludy. Sazenice je tajemství: ví o ní jen spojenec a kdo na ni dohlédne; dospělý dub vidí všichni. Praky vyrábějí sídla a stojí na kterémkoli volném poli rodu. S dospělým dubem střílejí Velké žaludové praky přes celou mapu: odpal stojí ${OAK.shot} žaludů, sídlu vezme ${OAK.pop} obyvatel a palisády, menší sídlo zničí. Zničené sídelní město se počítá jako dobyté. Proti zásahu chrání Kryt pod kořeny. Nepřátelské pěší vojsko, které na stromě začne tah, ho o stupeň pokácí; čenich, rychlí útočníci ani stroje kácet neumějí. Kdo získá pole pod stromem, získá i strom. Dokud roste, soupeři na dosah, kteří o něm vědí, proti němu vytáhnou do války (lovci stromů i přes smlouvy); vojsko mějte připravené dřív, než ho zasadíte.`, 'Sláva: mějte po posledním tahu nejvyšší skóre.']) +
      `<p>${esc('Stačí jedna z cest. Prohrajete, když ztratíte všechna města – dobytím, nebo pod obřími žaludy.')}</p>`],
    ['Mapa a ovládání', pic('t_grass_1', 96) + pic('hex_move', 96) + pic('hex_attack', 96),
      li(['Mapu posouváte tažením myši nebo klávesami WASD, kolečkem přibližujete.', 'Kliknutím vyberete jednotku nebo město. Esc výběr zruší.', 'S vybranou jednotkou: klik na světlé pole = pohyb ještě tento tah, klik kamkoli dál = cesta na více tahů (jednotka pak chodí sama), klik na červený rámeček = útok.', 'Shift + klik přidá jednotce další průjezdní bod.', 'Najeďte myší na cokoli v rozhraní a zobrazí se nápověda. Dole uprostřed vidíte popis pole pod kurzorem.'])],
    ['První město', upic('settler', 88) + img(cityIconUrl(1, nat), 110),
      `<p>${esc('Začínáte se stěhovavými a jednotkou Rváč; čenicha na průzkum si vyrobíte v prvním městě. Vyberte stěhovavé a založte město (klávesa B) – místo, kde stojí, je dobré.')}</p>` +
      li(['Kliknutím na město otevřete jeho okno. Obyvatelé obdělávají okolní pole a přinášejí jídlo (růst), výrobu (stavby) a žaludy.', 'Vyberte, co stavět. Další kliknutí přidávají položky do fronty, takže město může mít plán na mnoho tahů dopředu.', 'Na začátek: rváč nebo čenich, pak hrabáči a stěhovaví pro druhé město. Žárovka u položky značí, co rádce doporučuje.'])],
    ['Pole, hrabáči a kultura', upic('worker', 80) + pic('i_farm', 80) + pic('i_mine', 80) + pic('ic_culture', 60),
      li(['Hrabáči staví na polích ve vašem území záhony, lomy, ohrady a dřevárny, později trhové vsi a loviště. Na rovině volíte mezi záhonem a vsí. Když hrabáče vyberete, pole k vylepšení se označí blikající světlou značkou – stačí na ně kliknout. Rozkaz Automaticky (E) je nechá pracovat samostatně.', 'Po objevu Trakaře stavějí i stezky: pohyb po nich stojí polovinu. Lávka přes řeku přijde až s Tesařstvím.', 'Kozly a křemen je nutné vylepšit (ohrada, lom), teprve pak lze stavět rychlé útočníky a těžkou pěchotu.', 'Kultura rozšiřuje hranice města. Každé město ji střádá zvlášť a zabírá za ni okolní pole po jednom, nejdál 3 pole od sebe; každé další je dražší. Vybírá si je samo (nejdřív suroviny), v okně města můžete přepnout na ruční výběr. Zrychlí to totem, svatyně a velké město.', 'Město bez strouhy neporoste přes 6 obyvatel, bez stoky přes 12.', 'Kultura všech měst se navíc sčítá a rod si za ni vybírá tradice – trvalé výhody ve čtyřech větvích (ukazatel kultury nahoře, klávesa C). Všechny se stihnout nedají; dokončená větev přinese zlatý věk.'])],
    ['Výzkum', pic('ic_sci', 72) + pic('b_library', 80) + pic('b_academy', 80),
      li(['Vědu dávají obyvatelé, síně svitků a dutiny mudrců. Co zkoumat, volíte ve stromu technologií (klávesa T nebo ukazatel nahoře). Kliknete-li na vzdálenou technologii, naplánuje se celá cesta k ní.', 'Technologie odemykají jednotky, budovy a vylepšení polí. Po najetí myší na kartu uvidíte přesně co.', 'Každý rod začíná s jednou hotovou technologií. Počet objevů vás posouvá do dalších věků – kdo je v novém věku první, získá zlatý věk.', 'Kalendář hvozdu na vrcholu stromu odemyká Velký sněm; vede k němu učenecká a stavitelská větev, ne celý strom. Po něm lze opakovaně zkoumat Správu hvozdu, která přidává žaludy.'])],
    ['Vojsko a boj', upic('warrior', 80) + upic('archer', 80) + pic('f_camp', 96),
      li(['Na jednom poli stojí nejvýš jedna vojenská a jedna civilní jednotka.', 'Zblízka utrpí ztráty obě strany, střelci (dostřel 2 pole) odvetu nedostanou. Před útokem vidíte odhad ztrát.', 'Les a pahorkatina pomáhají obránci, opevnění (F) také, útok přes řeku je slabší. Jednotka, která se tah nehýbe, se léčí.', 'Bojem jednotky sbírají zkušenosti a vybírají si povýšení; staré jednotky lze za žaludy přezbrojit.', 'Krysí brloh vypálíte tím, že na něj vstoupíte. Město dobudete, když mu srazíte palisády na nulu a vejdete do něj pěchotou.'])],
    ['Plavidla', upic('galley', 80) + upic('trireme', 80) + upic('boat', 80) + pic('b_harbor', 80),
      li(['Po objevu Vorařství se pozemní jednotky mohou nalodit: stačí je poslat na pobřežní vodu. Nalodění i vylodění ukončí tah.', 'Na vorech jednotka nemůže útočit a skoro se neubrání, zato obepluje hory i palisády.', 'Pobřežní město staví lehká plavidla (boj s plavidly a vory) a později těžká plavidla, která střílejí i na břeh a města.', 'Hvězdná plavba otevře oceán. Přístaviště dává jídlo z vodních polí a žaludy.'])],
    ['Obchodní stezky', upic('trader', 88) + pic('ic_trade', 64) + pic('b_caravanserai', 80),
      li(['Po objevu Žaludové měny může město postavit jednotku Krosnář. Vyberte ji a klikněte na cizí město (nebo zvolte město v jejím panelu): krosnář k němu dojde, založí obchodní stezku z města, kde vznikl, a tím zanikne.', 'Stezka vynáší žaludy každý tah. Víc dává vzdálenější město, cizí rod a suroviny, které výchozí město nemá. Majitel cizího města dostává podíl, takže mír se vyplácí oběma. S cizím rodem stezce přidá po žaludu pachová značka a otevřené hranice a vztah díky ní pomalu roste; kdo má do cizího sídla vlastní stezku a vyhlásí válku, porušuje smlouvu.', 'Stezka do svobodného kmene nosí navíc výchozímu sídlu to, čím kmen je (výrobu, jídlo, vědu nebo kulturu, u kupeckého další žaludy), a dokud běží, přidá každých osm tahů bod vztahu, nejvýš do hranice spojenectví.', 'Leží-li na území cizího cílového sídla kozli nebo křemen, stezka je přiveze: uživí dvě jednotky jako vlastní ložisko, dokud běží.', 'Rod smí mít dvě stezky a za každou Hospodu u stezky další. Okno Obchod v horní liště ukáže mapku stezek a co která nosí vám a druhé straně; stezky tam lze i zrušit.', 'Válka s majitelem cílového města stezku zruší. Nepřítel nebo krysák, který se postaví na její trasu, ji může přepadnout: odnese si kořist a stezka osm tahů nevynáší.'])],
    ['Konec tahu', pic('ic_turn', 72) + pic(`em_${nat}`, 80),
      li(['Tlačítko vpravo dole (Enter) vás vždy zavede k tomu, co čeká na rozhodnutí: výzkum, město bez výroby, jednotka bez rozkazu. Když nic nečeká, ukončí tah.', 'Shift + Enter ukončí tah hned.', 'Rádce vpravo nahoře vám v prvních tazích napoví další krok. Cíle mise ukáže tlačítko Mise (M), celá pravidla jsou v dalších záložkách této encyklopedie (H nebo K).'])],
  ]
  return pages
}

/** Informace o hře: co to je, v jaké verzi, jak se ukládá a z čeho je postavená. */
export function showAbout(h: Hud): void {
  const inGame = h.app.inGame
  const version = typeof __VERSION__ === 'string' && __VERSION__ ? __VERSION__ : ''
  h.open('about', `${ic('star')}O${NB}hře`, `
    <h4>Starý dub</h4>
    <p>${esc('Hexová tahová strategie v pixel artu, která běží celá v prohlížeči. Původní hra s vlastními pravidly, rody i grafikou.')}</p>
    <ul>
      <li>${esc('Šest scénářů: Údolí Starého dubu, Souostroví Sedmi větrů, Souboj v průsmyku pro dva, Velká řeka, Dubová tvrz a náhodná Neznámá země.')}</li>
      <li>${esc('Osm rodů, každý s vlastností a unikátní jednotkou; ve hře 2–\u20608 rodů vedených lidmi nebo počítačem.')}</li>
      <li>${esc('Až 8 hráčů u jednoho počítače nebo po síti – prohlížeče se spojí napřímo, bez herního serveru.')}</li>
      <li>${esc('Dvě cesty k vítězství: dobytí (i rozstřílením obřími žaludy Projektu Starý dub), nebo nejvyšší skóre po posledním tahu.')}</li>
    </ul>
    <h4>Ukládání</h4>
    <p>${esc('Hra se ukládá sama po každém tahu do tohoto prohlížeče. Nic se neodesílá na server; smazáním dat prohlížeče o uloženou hru přijdete.')}</p>
    <p>${esc('Rozehranou hru si můžete také uložit do souboru (Menu, Uložit do souboru) a načíst ji v hlavním menu, třeba na jiném počítači. Načtenou hru jde hrát u jednoho počítače i hostit po síti: hráči si pozice rozeberou znovu, i jinak než posledně. Pozici, na kterou nikdo nesedne, vede počítač, a kdo se připojí později kódem místnosti, vezme si ji. Hostitel obsazení řídí v Menu v oddílu Hráči a pozice: kteréhokoli hráče (i sebe) přesadí na jinou pozici, rod kdykoli předá počítači nebo ho hráči vrátí a místo hráče bez spojení uvolní pro někoho nového. V místnosti před spuštěním může hráče na pozici posadit sám.')}</p>
    <h4>Z čeho je postavená</h4>
    <p>${esc('Mapu vykresluje Phaser, síťovou hru spojuje PeerJS (WebRTC). Písmo Dub je kreslené přímo pro hru. Grafika je kreslená kódem v nástroji pxl; povrch krajiny, pobřeží a příboj se malují pro každou mapu zvlášť.')}</p>
    <p class="sub">${esc(version ? `Verze ${version} · ` : '')}${buildHtml()}</p>`,
    inGame ? `<button class="btn" data-a="menu">Zpět</button><button class="btn" data-a="close">Zavřít</button>` : undefined, '620px')
}

/** Diagnostika: ladicí záznam, balíček s uloženou hrou ke stažení a informace o vývojovém MCP serveru. */
export function showDiag(h: Hud): void {
  const app = h.app
  h.open('diag', `${ic('help')}Diagnostika`, `
    <p>${esc('Když se hra chová divně, pošlete autorovi balíček pro diagnostiku. Je v\u00a0něm uložená partie, nastavení zobrazení, označení sestavení a\u00a0ladicí záznam včetně toho, co se dělo na síťovém spojení. Nic se neodesílá samo: soubor vznikne ve vašem prohlížeči a\u00a0pošlete ho, komu chcete.')}</p>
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
    <p class="sub">${buildHtml(true)}${esc(` · tah ${h.s.turn} · záznam ${app.logSize}\u00a0řádků${app.logOn ? ', uchovává se' : ''}`)}</p>`,
    `<button class="btn" data-a="menu">Zpět</button><button class="btn" data-a="close">Zavřít</button>`, '640px')
}
