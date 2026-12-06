// ---------------------------------------------------------------- prapor sídel (barvy rodu N/M dosadí hra za běhu)
// Prapor; `wave` = druhý snímek, kdy se cíp látky ve větru prohne dolů.
const banner = (c, x, y, h, wave) => {
  c.vline(x, y, h, "B")
  if (!wave) { c.rect(x + 1, y, 4, 3, "N"); c.hline(x + 1, y + 2, 4, "M"); c.px(x + 4, y + 1, "M") }
  else { c.rect(x + 1, y, 2, 3, "N"); c.hline(x + 1, y + 2, 2, "M"); c.rect(x + 3, y + 1, 2, 3, "N"); c.hline(x + 3, y + 3, 2, "M"); c.px(x + 3, y + 1, "M") }
}
