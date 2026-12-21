// Leporelo: prkna stolu, na kterém leží deska z lepenky. Dlaždice 192×48 navazuje do všech stran
// (tři dlouhá prkna nad sebou, každé s jedním spojem jinde). Staví se zvlášť mimo atlas:
//   node ~/.claude/skills/pxl-pixel-art/bin/pxl.js build art/leporelo.px.js --out art/out-leporelo
//   cp art/out-leporelo/sprites/lep_*.png public/assets/leporelo/
pal({ s: "#241810", d: "#3a281b", b: "#4a3424", l: "#5a422d" })

// [spoj prken na x, léta dřeva jako (x, y v prkně, délka, barva)] – léta jsou dlouhá a běží po délce prkna
const ROWS = [
  [61, [[4, 3, 40, "d"], [70, 5, 66, "l"], [84, 9, 30, "d"], [150, 11, 36, "l"], [10, 10, 28, "l"], [120, 3, 50, "d"]]],
  [143, [[12, 4, 70, "l"], [30, 8, 24, "d"], [90, 11, 44, "d"], [152, 5, 30, "l"], [100, 6, 20, "l"]]],
  [27, [[40, 3, 80, "d"], [110, 6, 60, "l"], [36, 10, 40, "l"], [130, 11, 50, "d"], [0, 7, 18, "d"]]],
]
sprite("lep_table", { w: 192, h: 48 }, (c) => {
  c.rect(0, 0, 192, 48, "b")
  ROWS.forEach(([joint, grain], r) => {
    const y = r * 16
    c.hline(0, y, 192, "l")                   // horní hrana prkna chytá světlo
    c.hline(0, y + 15, 192, "s")              // spára mezi prkny
    for (const [gx, gy, len, col] of grain) c.hline(gx, y + gy, len, col)
    c.vline(joint, y, 15, "s")                // spoj dvou prken
    c.vline(joint + 1, y + 1, 14, "l")
  })
})

// Kopce pro leporelo: tytéž hřbety jako v plochém pohledu (stejný model `hillArt` z hory.px.js), jen bez namalovaného
// stínu na zemi: v leporelu kopec stojí a stín mu vrhá lampa. Díky shodě přepnutí pohledu neruší.
// `h` = jemná grafika (dvojnásobné rozlišení), `_s` = zasněžené.
pal({ q: "#e6dc78", A: "#b4c95a", e: "#93ad48", K: "#6f8a40", w: "#f7f5ee", W: "#cdd6e6", u: "#b3bac9", t: "#8a90a2", T: "#5c6278", U: "#3c4058" })
include("hory.px.js")
for (let i = 1; i <= HILLS2.length; i++) {
  sprite("lep_hill_" + i, { w: 32, h: 32 }, hillArt(i - 1, 1, HILL_GRASS, false))
  sprite("lep_hillh_" + i, { w: 64, h: 64 }, hillArt(i - 1, 2, HILL_GRASS, false))
  sprite("lep_hill_" + i + "_s", { w: 32, h: 32 }, hillArt(i - 1, 1, HILL_WHITE, false))
  sprite("lep_hillh_" + i + "_s", { w: 64, h: 64 }, hillArt(i - 1, 2, HILL_WHITE, false))
}
