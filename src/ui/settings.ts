// Nastavení a menu ve hře: volba grafiky, mřížka, zvuk, odkazy na nápovědu a odchod do hlavního menu.
import type { Hud } from './hud.ts'
import { isMusicOn, isMuted, musicVolume, nowPlaying, playback, sfxVolume, trackList } from '../audio.ts'
import { NB, esc, ic, tip } from './hud.ts'
import { NATIONS } from '../game/data.ts'
import { GEMINI, GEMINI_4X } from '../view/artMode.ts'
import { GORE } from '../view/nationArt.ts'

/** Přepínač, který ukazuje stav (Zapnuto / Vypnuto), ne akci: polohou jezdce, barvou i slovem. */
function sw(action: string, on: boolean, tipText = ''): string {
  return `<button class="sw${on ? ' on' : ''}" role="switch" aria-checked="${on}" data-a="${action}"${tipText ? tip(tipText) : ''}>${on ? 'Zapnuto' : 'Vypnuto'}</button>`
}

/** Řádek nastavení: vlevo název a pod ním jednou větou, co volba dělá, vpravo ovládací prvek. */
function row(label: string, desc: string, control: string): string {
  return `<div class="setrow"><div class="lbl"><b>${esc(label)}</b>${desc ? `<small>${esc(desc)}</small>` : ''}</div>${control}</div>`
}

/** Skupina Zobrazení: grafika, mřížka, výnosy, odznaky a ve hře i přiblížení mapy. */
function displayGroup(h: Hud, inGame: boolean): string {
  const sc = h.app.scene
  return `<section><h4>Zobrazení</h4>
    ${row('Grafika', sc.fine ? 'Dvojnásobné rozlišení, měkké světlo.' : 'Původní hrubší pixel art.', `<div class="seg">
      <button class="${sc.fine ? '' : 'on'}" aria-pressed="${!sc.fine}" data-a="gfx" data-v="0"${tip('Méně pixelů|Původní pixel art: hrubší kresba krajiny, jednotek i ikon, bez hladkých prvků. Méně náročné na výkon.')}>Hrubá</button>
      <button class="${sc.fine ? 'on' : ''}" aria-pressed="${sc.fine}" data-a="gfx" data-v="1"${tip('Více pixelů|Jemná grafika: vše ve dvojnásobném rozlišení, měkké světlo a stíny, plynulá hloubka moře. Na displeji s dvojnásobnou hustotou se kreslí v jeho plném rozlišení.')}>Jemná</button></div>`)}
    ${row('Kresba', GEMINI ? 'Malované postavy, sídla, divy a ikony. Jen v jemné grafice.' : 'Původní pixel art hry.', `<div class="seg">
      <button class="${GEMINI ? '' : 'on'}" aria-pressed="${!GEMINI}" data-a="kresba" data-v="0"${tip('Původní kresba|Původní pixel art hry.')}>Původní</button>
      <button class="${GEMINI && !GEMINI_4X ? 'on' : ''}" aria-pressed="${GEMINI && !GEMINI_4X}" data-a="kresba" data-v="1"${tip('Malovaná kresba|Malované postavy všech rodů s pohybem, sídla, divy, ikony a řeky ve dvojnásobné jemnosti. Projeví se jen v jemné grafice; přepnutí načte hru znovu, rozehraná hra zůstane uložená.')}>Malovaná 2×</button>
      <button class="${GEMINI_4X ? 'on' : ''}" aria-pressed="${GEMINI_4X}" data-a="kresba" data-v="4"${tip('Malovaná kresba 4×|Stejná sada ve čtyřnásobné jemnosti, skoro hladká malba. Velký atlas, náročnější na paměť; přepnutí načte hru znovu.')}>Malovaná 4×</button>
    </div>`)}
    ${row('Smrt jednotek', GORE ? 'Černá groteska s\u00a0krví; ostatky leží na poli tři tahy.' : 'Jednotka se skácí a\u00a0zmizí.', `<div class="seg">
      <button class="${GORE ? '' : 'on'}" aria-pressed="${!GORE}" data-a="drsne" data-v="0"${tip('Mírná smrt|Padlá jednotka se skácí a\u00a0rozplyne v\u00a0prachu, bez krve.')}>Mírná</button>
      <button class="${GORE ? 'on' : ''}" aria-pressed="${GORE}" data-a="drsne" data-v="1"${tip('Drsná smrt|Padlá jednotka zemře přehnaně a\u00a0krvavě podle toho, co ji zabilo (meč, kopí, střely, balvan, kopyta, voda), a\u00a0ostatky zůstanou tři tahy ležet. Jen v\u00a0malované kresbě; přepnutí načte hru znovu, rozehraná hra zůstane uložená.')}>Drsná</button>
    </div>`)}
    ${row('Mřížka', 'Orámování polí na mapě.', sw('grid', sc.grid, 'Mřížka|Tenké orámování všech polí mapy. Pomáhá odhadnout vzdálenosti a to, které pole je které, když hranice terénu nesedí přesně na hexy.'))}
    ${row('Výnosy polí', 'Ikony jídla, výroby a žaludů na mapě.', sw('yields', sc.yields, 'Výnosy polí (V)|Na každém prozkoumaném poli tolik ikon jídla, výroby a žaludů, kolik pole dává vašemu rodu – včetně vylepšení, řeky, ročního období a výzkumu. Pole pod sídlem se nezobrazuje.'))}
    ${row('Odznaky rolí', 'Štítek role u bojových jednotek.', sw('badges', sc.badges, 'Odznaky rolí|Štítek v barvě rodu u každé bojové jednotky: průzkum, pěchota, těžká pěchota, střelec, rychlý útočník, dobývání… Tečky pod ním jsou dostřel v polích, šipky znamenají rychlou jednotku.'))}
    ${inGame ? row('Přiblížení mapy', `Teď ${sc.zoom}×, jde i kolečkem myši.`, `<button class="btn small sq" data-a="zoom" data-v="-1" aria-label="Oddálit"${tip('Oddálit (−)')}>−</button><button class="btn small sq" data-a="zoom" data-v="1" aria-label="Přiblížit"${tip('Přiblížit (+)')}>+</button>`) : ''}
  </section>`
}

/** Skupina Zvuk: vše najednou, hudba, efekty a seznam skladeb s tím, co právě hraje. */
function soundGroup(): string {
  const muted = isMuted(), track = nowPlaying()
  const playing = !isMusicOn() || muted ? 'Hudba je vypnutá.' : track ? `Právě hraje: ${track}.` : 'Mezi skladbami je chvíle ticha.'
  return `<section><h4>Zvuk</h4>
    ${row('Veškerý zvuk', 'Hudba i zvukové efekty.', sw('mute', !muted))}
    <div class="setrow${muted ? ' dim' : ''}"><div class="lbl fix"><b>Hudba</b></div><input id="vol-music" type="range" min="0" max="100" step="5" aria-label="Hlasitost hudby" value="${Math.round(musicVolume() * 100)}">${sw('music', isMusicOn())}</div>
    <div class="setrow${muted ? ' dim' : ''}"><div class="lbl fix"><b>Efekty</b></div><input id="vol-sfx" type="range" min="0" max="100" step="5" aria-label="Hlasitost zvukových efektů" value="${Math.round(sfxVolume() * 100)}"><span class="swgap"></span></div>
    ${row('Skladby', playing, `<button class="btn small" data-a="tracks"${tip(`Skladby|Přehrávač všech ${trackList().length} skladeb hry.`)}>Přehrávač</button>`)}
  </section>`
}

/** Nastavení z úvodní obrazovky: zobrazení a zvuk (ve hře je totéž v menu). */
export function showSettings(h: Hud): void {
  h.open('settings', 'Nastavení', `<div class="setcols">${displayGroup(h, false)}${soundGroup()}</div>`, undefined, '860px')
}

const mmss = (sec: number) => { const t = Math.round(sec); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}` }
const EQ = '<span class="eq"><i></i><i></i><i></i></span>'
/** Barvy skupin skladeb v přehrávači. */
const GROUP_COLOR: Record<string, string> = { 'Úvod': 'var(--gold)', 'Mír': 'var(--good)', 'Válka': 'var(--war)', 'Roční období': 'var(--sci)', 'Starý dub': 'var(--bronze)' }
let trackTimer = 0

/**
 * Přehrávač skladeb: nahoře to, co právě hraje (název, průběh, zastavení), pod tím skladby po skupinách ve dvou
 * sloupcích. Skladba se pustí kliknutím na řádek; hraný řádek poznáte podle poskakujících sloupečků.
 */
export function showTracks(h: Hud): void {
  const list = trackList()
  const groups = [...new Set(list.map(t => t.group))]
  const group = (g: string) => `<h4 style="--gc:${GROUP_COLOR[g] ?? 'var(--gold)'}">${esc(g)}</h4>` + list.map((t, i) => t.group !== g ? '' :
    `<button class="trow" data-a="track" data-v="${i}"><span class="mark">${EQ}<span class="num">${i + 1}</span><span class="go">▶</span></span><span class="n">${esc(t.name)}</span><small>${esc(t.when)}</small><span class="len">${mmss(t.seconds)}</span></button>`).join('')
  h.open('tracks', `${ic('sound')}Skladby`, `<div class="player">
      <div class="deck"><span class="eq big"><i></i><i></i><i></i><i></i><i></i></span>
        <div class="info"><b class="tn"></b><small class="tg"></small>
          <div class="prog"><span class="t0"></span><div class="line"><i></i></div><span class="t1"></span></div></div>
        <label class="vol"${tip('Hlasitost hudby|Stejný posuvník jako v okně Zvuk a hudba. Pohnutím se vypnutá hudba zapne.')}>${ic('sound', 's')}<input id="vol-music" type="range" min="0" max="100" step="5" aria-label="Hlasitost hudby" value="${Math.round(musicVolume() * 100)}"></label>
        <button class="btn small sq" data-a="track-stop" aria-label="Zastavit"${tip('Zastavit|Skladba utichne. Po chvíli ticha hudba pokračuje podle hry.')}>■</button>
      </div>
      <div class="tcols"><div>${groups.slice(0, 2).map(group).join('')}</div><div>${groups.slice(2).map(group).join('')}</div></div>
    </div>`,
    `<button class="btn" data-a="sound">Zvuk a hudba</button><button class="btn" data-a="close">Zavřít</button>`, '800px')
  syncTracks()
  if (!trackTimer) trackTimer = window.setInterval(syncTracks, 250)
}

/** Dorovná přehrávač s tím, co právě zní (běží čtyřikrát za vteřinu, dokud je okno otevřené). */
export function syncTracks(): void {
  const deck = document.querySelector<HTMLElement>('#modal .player .deck')
  if (!deck) { window.clearInterval(trackTimer); trackTimer = 0; return }
  const list = trackList(), muted = isMuted(), off = muted || !isMusicOn()
  const pb = off ? null : playback(), t = pb ? list.find(q => q.name === pb.name) : undefined
  const set = (sel: string, text: string) => { const el = deck.querySelector(sel); if (el && el.textContent !== text) el.textContent = text }
  deck.classList.toggle('on', !!pb)
  set('.tn', pb ? pb.name : muted ? 'Zvuk je ztlumený' : off ? 'Hudba je vypnutá' : 'Chvíle ticha')
  set('.tg', pb ? [t?.group, t?.when].filter(Boolean).join(' · ') : muted ? `Zapněte ho v${NB}okně Zvuk a${NB}hudba.` : off ? 'Vyberte skladbu a hudba se zapne.' : 'Vyberte skladbu, nebo počkejte – další začne sama.')
  set('.t0', pb ? mmss(pb.elapsed) : '')
  set('.t1', pb ? mmss(pb.total) : '')
  const line = deck.querySelector<HTMLElement>('.line i')
  if (line) line.style.width = pb ? `${Math.min(100, (pb.elapsed / pb.total) * 100).toFixed(1)}%` : '0'
  deck.querySelector<HTMLElement>('[data-a="track-stop"]')?.toggleAttribute('disabled', !pb)
  document.querySelectorAll<HTMLElement>('#modal .trow').forEach(r => r.classList.toggle('on', !!pb && list[Number(r.dataset.v)]?.name === pb.name))
}

/**
 * Menu ve hře: všechno, co se nemění každý tah (nastavení, nápověda, informace, odchod), aby horní lišta
 * zůstala jen pro stav říše a okna, která hráč otevírá pořád.
 */
/** Hostitel síťové hry řídí obsazení: přesadí hráče na jinou pozici, předá rod počítači nebo uvolní místo pro někoho nového. */
function seatRows(h: Hud): string {
  const net = h.app.net, l = net?.lobby(), s = h.app.state
  if (!net || net.role !== 'host' || !l || !l.started || s.over) return ''
  const live = l.members.map((_, i) => i).filter(i => s.players[i]?.alive)
  const rows = live.map(i => {
    const m = l.members[i], p = s.players[i], on = net.online(i), me = i === l.you
    const state = [me ? 'vy' : m.open ? 'volné místo' : on ? m.name : `${m.name} – bez spojení`, p.away ? (p.back ? 'od příštího kola hraje hráč' : 'hraje počítač') : ''].filter(Boolean).join(' · ')
    const ai = me ? '' : p.away
      ? (on && !p.back ? `<button class="btn" data-a="seat-ai" data-v="${i}:0"${tip('Vrátit rod hráči|Od příštího kola hraje zase hráč, který na místě sedí.')}>Vrátit hráči</button>` : '')
      : `<button class="btn" data-a="seat-ai" data-v="${i}:1"${tip('Předat rod počítači|Počítač rod převezme hned: je-li rod na tahu, dohraje ho, jinak hraje od příštího. Hráč zůstane připojený a vrátit mu rod můžete jen vy.')}>Počítač</button>`
    const free = me || on || m.open ? '' : `<button class="btn" data-a="seat-free" data-v="${i}"${tip('Uvolnit místo|Místo si vezme kdokoli, kdo se připojí kódem místnosti. Původní hráč se na ně může vrátit, dokud ho nikdo neobsadí.')}>Uvolnit</button>`
    // Na pozici jde přesadit kteréhokoli připojeného hráče z jiné pozice (i hostitele); ten, kdo tu seděl, si s ním místo vymění.
    const movers = live.filter(j => j !== i && net.online(j)).map(j => `<button class="btn" data-a="seat-move" data-v="${j}:${i}"${tip(`Přesadit sem|${j === l.you ? 'Vy budete' : `${l.members[j].name} bude`} hrát za rod ${NATIONS[m.nation].name}${on ? ` a ${me ? 'vy' : m.name} za rod ${NATIONS[l.members[j].nation].name}` : `; rod ${NATIONS[l.members[j].nation].name} převezme počítač`}.`)}>${esc(j === l.you ? 'já' : l.members[j].name)}</button>`).join('')
    return `<div class="setrow"><div class="lbl"><b>${esc(NATIONS[m.nation].name)}</b><small>${esc(state)}</small></div><div class="seatacts">${ai}${free}${movers ? `<span>${esc('sem přesadit:')}</span>${movers}` : ''}</div></div>`
  }).join('')
  return `<section><h4>${esc('Hráči a pozice')}</h4>${rows}</section>`
}

export function showGameMenu(h: Hud): void {
  h.open('gmenu', 'Menu', `
    <div class="menurow">
      <button class="btn" data-a="pedia" data-v="guide"${tip('Jak hrát a encyklopedie (H, K)|Návod pro začátek, jednotky, stavby, výzkum, rody, pole, všechna pravidla a klávesy na jednom místě.')}>${ic('book', 's')}Jak hrát a${NB}encyklopedie</button>
      <button class="btn" data-a="about">${ic('star', 's')}O${NB}hře</button>
      <button class="btn" data-a="diag"${tip('Diagnostika|Ladicí záznam, balíček pro nahlášení potíží a vývojový MCP server.')}>${ic('warn', 's')}Diagnostika</button>
      <button class="btn" data-a="file-save"${tip('Uložit do souboru|Stáhne rozehranou hru jako soubor. Načtete ho v hlavním menu a pokračujete u jednoho počítače nebo po síti – i s jinými hráči na jednotlivých pozicích.')}>${ic('book', 's')}Uložit do souboru</button>
    </div>
    ${seatRows(h)}
    <div class="setcols">
      ${displayGroup(h, true)}
      <div>
        <section><h4>Rádce</h4>
          ${row('Tipy', 'Žárovka u doporučených voleb a rady rádce.', sw('hints', h.app.hints, 'Tipy (I)'))}
        </section>
        ${soundGroup()}
      </div>
    </div>`,
    `<button class="btn quit" data-a="quit"${tip('Hlavní menu|Hra se ukládá sama, můžete v ní později pokračovat.')}>Odejít do hlavního menu</button><button class="btn big" data-a="close">Zpět do hry</button>`, '860px')
}

/** Okno se zvukem: hlasitost hudby a zvuků, vypnutí hudby, ztlumení všeho a název hrané skladby. */
export function showSound(h: Hud): void {
  h.open('sound', `${ic('sound')}Zvuk a hudba`, `${soundGroup()}
    <p class="sub">${esc('Hudba se mění podle hry: jiná v míru a ve válce, jiná v každém věku. Mezi skladbami je krátká pauza.')}</p>`, undefined, '460px')
}
