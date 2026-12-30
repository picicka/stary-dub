// Projekt Starý dub ve skutečné hře: scénář Zkouška Starého dubu v prohlížeči – kresby na mapě, ukazatel v liště,
// okno projektu, míření, potvrzení, animace odpalu, okno se stařešinou, zvuky a seznam skladeb.
// Potřebuje Chromium z Playwrightu (npx playwright install chromium); bez něj se test přeskočí.
import { test } from 'node:test'
import assert from 'node:assert/strict'

test('Starý dub v prohlížeči: kresby, míření, odpal s animací, okno stařešiny, žalozpěv, seznam skladeb a skladby ročních období', { timeout: 240_000 }, async t => {
  const { chromium } = await import('playwright')
  const browser = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }).catch(() => null)
  if (!browser) { t.skip('Chromium pro Playwright není nainstalované'); return }
  const { createServer } = await import('vite')
  const server = await createServer({ root: new URL('..', import.meta.url).pathname, logLevel: 'silent', server: { port: 5199 } })
  await server.listen()
  const url = server.resolvedUrls!.local[0]
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
    const errors: string[] = []
    page.on('pageerror', e => errors.push(String(e)))
    await page.addInitScript(() => { localStorage.clear() })
    await page.goto(url)
    await page.waitForFunction(() => (window as any).game?.isRunning, null, { timeout: 30_000 })
    await page.mouse.click(5, 5)
    await page.evaluate(() => (window as any).app.newGame(['lume'], 'normal', 'oak'))
    await page.waitForFunction(() => (window as any).app.state?.turn === 120, null, { timeout: 90_000 })
    await page.waitForTimeout(1200)
    const closeAll = () => page.evaluate(() => { const h = (window as any).app.hud; for (let k = 0; k < 8 && h.modalOpen; k++) h.closeModal() })
    await closeAll()
    const frames = (tile: number) => page.evaluate(i => ((window as any).app.scene.tileDyn[i] ?? []).map((o: any) => o.frame?.name ?? ''), tile)

    // Mapa: dospělý strom a dva nabité praky; soupeřův doubek.
    const st = await page.evaluate(() => { const s = (window as any).app.state; return { mine: s.oaks.find((o: any) => o.owner === 0).tile, foe: s.oaks.find((o: any) => o.owner !== 0), slings: s.slings.filter((q: any) => q.owner === 0).map((q: any) => q.tile), gold: s.players[0].gold, W: s.W } })
    await page.evaluate(() => { const a = (window as any).app, p = a.state.players[0]; p.explored.fill(1); p.visible.fill(1); a.scene.syncAll() })
    assert.ok((await frames(st.mine)).some((f: string) => /f_oak_3$/.test(f)), 'dospělý strom je na mapě')
    for (const q of st.slings) assert.ok((await frames(q)).some((f: string) => /f_sling$/.test(f)), 'nabitý prak je na mapě')
    assert.ok((await frames(st.foe.tile)).some((f: string) => /f_oak_1$/.test(f)), 'soupeřův doubek je na mapě')

    // Lišta a okno projektu.
    // Počítač si v předehrané partii mohl postavit praků víc než dva, které zkouška zaručuje.
    assert.ok(st.slings.length >= 2)
    assert.match((await page.textContent('[data-a="oak"]')) ?? '', new RegExp(`${st.slings.length}\\s*\\/\\s*${st.slings.length}`))
    await page.click('[data-a="oak"]')
    assert.match((await page.textContent('.modal, #modal, body')) ?? '', /Velké žaludové praky/)
    assert.equal(await page.locator('[data-a="oak-aim"]:not([disabled])').count(), st.slings.length)

    // Válka, míření na soupeřův strom, potvrzení a odpal.
    await page.evaluate(vs => (window as any).app.cmd({ t: 'war', vs }), st.foe.owner)
    await page.click('[data-a="oak-aim"]:not([disabled])')
    const fx = st.foe.tile % st.W, fy = Math.floor(st.foe.tile / st.W)
    assert.ok(await page.evaluate(() => (window as any).app.aim >= 0), 'míření běží')
    await page.evaluate(([x, y]) => (window as any).app.onHover(x, y), [fx, fy])
    assert.equal(await page.evaluate(() => (window as any).app.scene.aimMarks.length), 7, 'pod kurzorem je vyznačeno sedm polí')
    await page.evaluate(([x, y]) => (window as any).app.onTileClick(x, y, false), [fx, fy])
    assert.match((await page.textContent('body')) ?? '', /Odpálit obří žalud\?/)
    const t0 = Date.now()
    await page.click('#confirm-yes')
    await page.waitForFunction(() => (window as any).app.busy, null, { timeout: 5000 }).catch(() => {})
    await page.waitForFunction(() => !(window as any).app.busy, null, { timeout: 30_000 })
    assert.ok(Date.now() - t0 > 1200, 'animace odpalu nějakou dobu trvala')

    // Výsledek: žaludy, zničený strom, houští, vystřelený prak, okno se stařešinou, žalozpěv.
    const after = await page.evaluate(() => { const a = (window as any).app, s = a.state; return { gold: s.players[0].gold, shots: s.players[0].shots, foeOak: s.oaks.some((o: any) => o.owner !== 0), aim: a.aim, kind: a.hud.modalKind, fired: s.slings.find((q: any) => q.owner === 0 && q.ready > s.turn)?.tile } })
    assert.equal(after.gold, st.gold - 120)
    assert.equal(after.shots, 1)
    assert.equal(after.foeOak, false, 'přímý zásah soupeřův strom zničil')
    assert.equal(after.aim, -1)
    assert.equal(after.kind, 'wonderalert', 'po prvním odpalu vyskočí okno')
    assert.match((await page.textContent('body')) ?? '', /stařešina rodu/)
    // Stařešina má vlastní portrét (ne vůdcův) a obrázek se opravdu načetl.
    const elder = await page.evaluate(() => { const i = document.querySelector('#modal .wonderalert img.p') as HTMLImageElement | null; return i ? { src: i.getAttribute('src') ?? '', w: i.naturalWidth } : null })
    assert.match(elder?.src ?? '', /p_e_lume\.png$/)
    assert.ok((elder?.w ?? 0) >= 48, 'portrét stařešiny se načetl')
    const audio = await page.evaluate(async () => { const a = await import('/src/audio.ts' as string); return { now: a.nowPlaying(), sfx: ['launch', 'whistle', 'blast'].every((id: string) => a.hasSfx(id)), tracks: a.trackList().length } })
    assert.equal(audio.now, 'Žalozpěv hvozdu', 'po dopadu zní žalozpěv')
    assert.ok(audio.sfx, 'zvuky odpalu existují')
    await closeAll()
    await page.evaluate(() => (window as any).app.scene.syncAll())
    assert.ok((await frames(st.foe.tile)).some((f: string) => /f_wild_[12]$/.test(f)), 'na místě dopadu roste houští')
    assert.ok((await frames(after.fired)).some((f: string) => /f_sling_0$/.test(f)), 'vystřelený prak je prázdný')

    // Seznam skladeb: všechny jdou pustit a vybraná opravdu hraje.
    await page.evaluate(() => (window as any).app.hud.showSettings())
    await page.click('#modal [data-a="tracks"]')
    assert.equal(await page.locator('[data-a="track"]').count(), audio.tracks)
    await page.click('[data-a="track"][data-v="9"]')
    await page.waitForTimeout(1500)
    assert.equal(await page.evaluate(async () => (await import('/src/audio.ts' as string)).nowPlaying()), 'Pochod')

    // Přelom ročního období spustí jeho skladbu: tah z jednoho období do dalšího, pak název hrané skladby.
    const turnTo = (from: number, to: number) => page.evaluate(async ([a, b]) => {
      const app = (window as any).app, audio = await import('/src/audio.ts' as string)
      app.state.turn = a; app.refresh(); app.state.turn = b; app.refresh()
      return audio.nowPlaying()
    }, [from, to])
    assert.equal(await turnTo(8, 9), 'Pochod', 'uvnitř jara se nic nemění')
    assert.equal(await turnTo(9, 10), 'Letní dusno')
    assert.equal(await turnTo(10, 11), 'Letní dusno', 'skladba hraje dál')
    assert.equal(await turnTo(14, 15), 'Podzimní listí')
    assert.equal(await turnTo(19, 20), 'Zimní mráz')
    assert.equal(await turnTo(24, 25), 'Jarní tání')
    assert.equal(await turnTo(26, 40), 'Jarní tání', 'skok o víc tahů (načtená hra) novou skladbu nespustí')
    // První tah partie má vlastní skladbu; zazní jednou, další hlášení téhož tahu ji nespustí znovu.
    assert.equal(await turnTo(40, 1), 'Mlha nad hvozdem')
    assert.equal(await turnTo(1, 1), 'Mlha nad hvozdem')
    // Žalozpěv má přednost: skladba období počká, až dozní.
    await page.evaluate(async () => (await import('/src/audio.ts' as string)).elegy(0.1))
    assert.equal(await turnTo(49, 50), 'Žalozpěv hvozdu')
    // Projekt jako položka výzkumu: nová hra, Kalendář hvozdu, karta ve stromu technologií, výběr pole, zasazení a přepínání vědy.
    await page.evaluate(() => (window as any).app.newGame(['lume'], 'normal', 'valley'))
    await page.waitForFunction(() => { const s = (window as any).app.state; return s?.scenario === 'valley' && s.turn === 1 }, null, { timeout: 60_000 })
    await page.waitForTimeout(800)
    await closeAll()
    const site = await page.evaluate(async () => {
      const a = (window as any).app, s = a.state
      a.cmd({ t: 'found', unit: s.units.find((u: any) => u.owner === 0 && u.type === 'settler').id })
      const data = await import('/src/game/data.ts' as string), oak = await import('/src/game/oak.ts' as string)
      s.players[0].techs = [...data.TECH_IDS]; s.players[0].research = null; s.players[0].gold = 500
      a.refresh()
      const h = a.hud
      for (let k = 0; k < 8 && h.modalOpen; k++) h.closeModal()
      h.showTech()
      const i = oak.oakTiles(s, 0)[0]
      return [i % s.W, Math.floor(i / s.W)]
    })
    assert.match((await page.textContent('.tech.oakcard')) ?? '', /Projekt Starý dub/)
    await page.click('.tech.oakcard b')
    assert.ok(await page.evaluate(() => (window as any).app.plant), 'běží výběr pole pro sazenici')
    await page.evaluate(([x, y]) => (window as any).app.onTileClick(x, y, false), site)
    assert.match((await page.textContent('body')) ?? '', /Zasadit sazenici sem\?/)
    await page.click('#confirm-yes')
    await page.waitForFunction(() => (window as any).app.state.oaks?.some((o: any) => o.owner === 0), null, { timeout: 10_000 })
    await page.waitForFunction(() => !(window as any).app.busy && (window as any).app.hud.modalKind === 'oak', null, { timeout: 10_000 })
    const planted = await page.evaluate(() => { const a = (window as any).app, s = a.state; a.refresh(); return { work: !!s.players[0].oakWork, plant: a.plant, kind: a.hud.modalKind, top: document.querySelector('.research')?.textContent ?? '' } })
    assert.ok(planted.work, 'věda jde do stromu')
    assert.equal(planted.plant, false)
    assert.equal(planted.kind, 'oak', 'po zasazení se otevře přehled projektu')
    assert.match(planted.top, /Starý dub/, 'ukazatel výzkumu v liště ukazuje projekt')
    assert.match((await page.textContent('#modal')) ?? '', /Projekt běží|Zima/)
    await page.click('#modal [data-a="oak-work"]')
    assert.equal(await page.evaluate(() => !!(window as any).app.state.players[0].oakWork), false, 'věda je zpět ve výzkumu')
    assert.match((await page.textContent('#modal')) ?? '', /pozastaven/)
    await page.evaluate(() => (window as any).app.hud.showTech())
    assert.match((await page.textContent('.tech.oakcard')) ?? '', /Pozastaveno/)
    await page.click('.tech.oakcard b')
    assert.equal(await page.evaluate(() => !!(window as any).app.state.players[0].oakWork), true, 'klik na kartu projekt znovu spustí')
    assert.deepEqual(errors, [], 'žádná chyba v prohlížeči')
  } finally {
    await browser.close()
    await server.close()
  }
})
