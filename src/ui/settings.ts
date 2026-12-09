// Nastavení a menu ve hře: volba grafiky, mřížka, zvuk, odkazy na nápovědu a odchod do hlavního menu.
import type { Hud } from './hud.ts'
import { isMusicOn, isMuted, musicVolume, nowPlaying, sfxVolume, trackList } from '../audio.ts'
import { NB, esc, ic, tip } from './hud.ts'

/** Řádek nastavení grafiky: volba ze dvou podob, obě se dají přepnout kdykoli za běhu. */
export function gfxRow(h: Hud): string {
  const fine = h.app.scene.fine
  return `<div class="volrow"><span>Grafika</span><div class="seg">
      <button class="${fine ? '' : 'on'}" data-a="gfx" data-v="0"${tip('Méně pixelů|Původní pixel art: hrubší kresba krajiny, jednotek i ikon, bez hladkých prvků. Méně náročné na výkon.')}>Méně pixelů</button>
      <button class="${fine ? 'on' : ''}" data-a="gfx" data-v="1"${tip('Více pixelů|Jemná grafika: vše ve dvojnásobném rozlišení, měkké světlo a stíny, plynulá hloubka moře. Na displeji s dvojnásobnou hustotou se kreslí v jeho plném rozlišení.')}>Více pixelů</button>
    </div><p class="grow">${esc(fine ? 'Dvojnásobné rozlišení, měkké světlo a stíny.' : 'Původní pixel art.')}</p></div>`
}

/** Řádek nastavení mřížky (orámování hexů na mapě). */
export function gridRow(h: Hud): string {
  const on = h.app.scene.grid
  return `<div class="volrow"><span>Mřížka</span><p class="grow">${esc(on ? 'Hexy na mapě jsou orámované.' : 'Mapa je bez orámování polí.')}</p><button class="btn small" data-a="grid"${tip('Mřížka|Tenké orámování všech polí mapy. Pomáhá odhadnout vzdálenosti a to, které pole je které, když hranice terénu nesedí přesně na hexy.')}>${on ? 'Vypnout' : 'Zapnout'}</button></div>`
}

/** Řádek nastavení výnosů polí na mapě. */
export function yieldsRow(h: Hud): string {
  const on = h.app.scene.yields
  return `<div class="volrow"><span>Výnosy</span><p class="grow">${esc(on ? 'Na polích jsou vidět ikony jídla, výroby a žaludů.' : 'Výnosy polí jsou vidět jen v bublině pole.')}</p><button class="btn small" data-a="yields"${tip('Výnosy polí (V)|Na každém prozkoumaném poli tolik ikon jídla, výroby a žaludů, kolik pole dává vašemu rodu – včetně vylepšení, řeky, ročního období a výzkumu. Pole pod sídlem se nezobrazuje.')}>${on ? 'Vypnout' : 'Zapnout'}</button></div>`
}

/** Řádek nastavení odznaků rolí u jednotek. */
export function badgesRow(h: Hud): string {
  const on = h.app.scene.badges
  return `<div class="volrow"><span>Odznaky</span><p class="grow">${esc(on ? 'U jednotek na mapě je odznak role.' : 'Jednotky na mapě jsou bez odznaků.')}</p><button class="btn small" data-a="badges"${tip('Odznaky rolí|Štítek v barvě rodu u každé bojové jednotky: průzkum, pěchota, těžká pěchota, střelec, rychlý útočník, dobývání… Tečky pod ním jsou dostřel v polích, šipky znamenají rychlou jednotku.')}>${on ? 'Vypnout' : 'Zapnout'}</button></div>`
}

/** Nastavení z úvodní obrazovky: grafika a zvuk (ve hře je totéž v menu). */
export function showSettings(h: Hud): void {
  h.open('settings', 'Nastavení', `
    ${h.gfxRow()}
    ${h.gridRow()}
    ${yieldsRow(h)}
    ${badgesRow(h)}
    <div class="volrow"><span>Hudba</span><input id="vol-music" type="range" min="0" max="100" step="5" value="${Math.round(musicVolume() * 100)}"><button class="btn small" data-a="music">${isMusicOn() ? 'Vypnout' : 'Zapnout'}</button></div>
    <div class="volrow"><span>Zvuky</span><input id="vol-sfx" type="range" min="0" max="100" step="5" value="${Math.round(sfxVolume() * 100)}"><button class="btn small" data-a="mute">${isMuted() ? 'Zapnout vše' : 'Ztlumit vše'}</button></div>
    ${tracksRow()}`, undefined, '560px')
}

/** Řádek s tlačítkem na seznam skladeb. */
function tracksRow(): string {
  return `<div class="volrow"><span>Skladby</span><p class="grow">${esc(`Ve hře zní ${trackList().length} skladeb; kteroukoli si můžete pustit.`)}</p><button class="btn small" data-a="tracks"${tip('Skladby|Seznam všech skladeb hry s přehráváním.')}>Seznam</button></div>`
}

/** Seznam všech skladeb: kdy běžně hrají a tlačítko, které skladbu hned pustí. `back` = okno, ze kterého hráč přišel. */
export function showTracks(h: Hud): void {
  const now = isMusicOn() && !isMuted() ? nowPlaying() : ''
  const rows = trackList().map((t, i) => `<div class="volrow"${t.name === now ? ' style="color:var(--gold)"' : ''}><span style="min-width:190px">${esc(t.name)}</span><p class="grow">${esc(t.name === now ? 'právě hraje' : t.when)}</p><button class="btn small" data-a="track" data-v="${i}"${tip(`Přehrát|${t.name}`)}>${t.name === now ? 'Znovu' : 'Přehrát'}</button></div>`).join('')
  h.open('tracks', `${ic('sound')}Skladby`, `${rows}
    ${isMuted() ? `<p class="sub">${esc('Zvuk je ztlumený – skladbu neuslyšíte, dokud ho nezapnete.')}</p>` : ''}`,
    `<button class="btn" data-a="sound">Zvuk a hudba</button><button class="btn" data-a="close">Zavřít</button>`, '560px')
}

/**
 * Menu ve hře: všechno, co se nemění každý tah (nastavení, nápověda, informace, odchod), aby horní lišta
 * zůstala jen pro stav říše a okna, která hráč otevírá pořád.
 */
export function showGameMenu(h: Hud): void {
  const track = nowPlaying()
  h.open('gmenu', 'Menu', `
    <h4>Nápověda</h4>
    <div class="menurow">
      <button class="btn" data-a="help"${tip('Nápověda (H)|Cíl hry, ovládání a klávesové zkratky.')}>${ic('help', 's')}Jak hrát</button>
      <button class="btn" data-a="pedia" data-v="units"${tip('Encyklopedie (K)|Jednotky, stavby, výzkum, rody, pole a pravidla.')}>${ic('book', 's')}Encyklopedie</button>
      <button class="btn" data-a="about">${ic('star', 's')}O${NB}hře</button>
      <button class="btn" data-a="diag"${tip('Diagnostika|Ladicí záznam, balíček pro nahlášení potíží a vývojový MCP server.')}>${ic('help', 's')}Diagnostika</button>
    </div>
    <h4>Nastavení</h4>
    <div class="volrow"><span>Tipy</span><p class="grow">${esc(h.app.hints ? 'Žárovka označuje doporučené volby a rádce radí.' : 'Doporučení a rady rádce jsou skryté.')}</p><button class="btn small" data-a="hints"${tip('Tipy (I)')}>${h.app.hints ? 'Vypnout' : 'Zapnout'}</button></div>
    ${h.gfxRow()}
    ${h.gridRow()}
    ${yieldsRow(h)}
    ${badgesRow(h)}
    <div class="volrow"><span>Mapa</span><p class="grow">${esc(`Přiblížení ${h.app.scene.zoom}×`)}</p><button class="btn small sq" data-a="zoom" data-v="-1"${tip('Oddálit (−)|Jde i kolečkem myši.')}>−</button><button class="btn small sq" data-a="zoom" data-v="1"${tip('Přiblížit (+)|Jde i kolečkem myši.')}>+</button></div>
    <div class="volrow"><span>Hudba</span><input id="vol-music" type="range" min="0" max="100" step="5" value="${Math.round(musicVolume() * 100)}"><button class="btn small" data-a="music">${isMusicOn() ? 'Vypnout' : 'Zapnout'}</button></div>
    <div class="volrow"><span>Zvuky</span><input id="vol-sfx" type="range" min="0" max="100" step="5" value="${Math.round(sfxVolume() * 100)}"><button class="btn small" data-a="mute">${isMuted() ? 'Zapnout vše' : 'Ztlumit vše'}</button></div>
    ${tracksRow()}
    <p class="sub">${esc(!isMusicOn() || isMuted() ? 'Hudba je vypnutá.' : track ? `Právě hraje: ${track}.` : 'Mezi skladbami je chvíle ticha.')}</p>`,
    `<button class="btn" data-a="quit"${tip('Hlavní menu|Hra se ukládá sama, můžete v ní později pokračovat.')}>Odejít do hlavního menu</button><button class="btn" data-a="close">Zpět do hry</button>`, '560px')
}

/** Okno se zvukem: hlasitost hudby a zvuků, vypnutí hudby, ztlumení všeho a název hrané skladby. */
export function showSound(h: Hud): void {
  const track = nowPlaying()
  h.open('sound', `${ic('sound')}Zvuk a hudba`, `
    <div class="volrow"><span>Hudba</span><input id="vol-music" type="range" min="0" max="100" step="5" value="${Math.round(musicVolume() * 100)}"><button class="btn small" data-a="music">${isMusicOn() ? 'Vypnout' : 'Zapnout'}</button></div>
    <div class="volrow"><span>Zvuky</span><input id="vol-sfx" type="range" min="0" max="100" step="5" value="${Math.round(sfxVolume() * 100)}"><button class="btn small" data-a="mute">${isMuted() ? 'Zapnout vše' : 'Ztlumit vše'}</button></div>
    ${tracksRow()}
    <p class="sub">${esc(!isMusicOn() || isMuted() ? 'Hudba je vypnutá.' : track ? `Právě hraje: ${track}.` : 'Mezi skladbami je chvíle ticha.')}</p>
    <p class="sub">${esc('Hudba se mění podle hry: jiná v míru a ve válce, jiná v každém věku. Mezi skladbami je krátká pauza.')}</p>`, undefined, '440px')
}
