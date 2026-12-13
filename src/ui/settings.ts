// Nastavení a menu ve hře: volba grafiky, mřížka, zvuk, odkazy na nápovědu a odchod do hlavního menu.
import type { Hud } from './hud.ts'
import { isMusicOn, isMuted, musicVolume, nowPlaying, playback, sfxVolume, trackList } from '../audio.ts'
import { NB, esc, ic, tip } from './hud.ts'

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
export function showGameMenu(h: Hud): void {
  h.open('gmenu', 'Menu', `
    <div class="menurow">
      <button class="btn" data-a="help"${tip('Nápověda (H)|Cíl hry, ovládání a klávesové zkratky.')}>${ic('help', 's')}Jak hrát</button>
      <button class="btn" data-a="pedia" data-v="units"${tip('Encyklopedie (K)|Jednotky, stavby, výzkum, rody, pole a pravidla.')}>${ic('book', 's')}Encyklopedie</button>
      <button class="btn" data-a="about">${ic('star', 's')}O${NB}hře</button>
      <button class="btn" data-a="diag"${tip('Diagnostika|Ladicí záznam, balíček pro nahlášení potíží a vývojový MCP server.')}>${ic('warn', 's')}Diagnostika</button>
    </div>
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
