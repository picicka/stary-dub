# Vlastní pixelové písmo hry „Dub“ ve dvou řezech: lehký (tah jeden bod) na text a tučný (tah dva body) na nadpisy.
# Verzálky, číslice a horní dotah mají 7 bodů, malá písmena 5, dolní dotah 2; čtverčík je 12 bodů, takže ostré velikosti jsou násobky 6 px.
# Spuštění (potřebuje fonttools a brotli): python3 art/pismo.py  → src/fonts/dub-400.woff2 a dub-700.woff2
from pathlib import Path
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

U = 100
# Znak a řádky shora oddělené lomítkem; poslední leží na účaří, za „|“ jsou řádky pod ním.
LIGHT = '''
A .##./#..#/#..#/####/#..#/#..#
B ###./#..#/###./#..#/#..#/###.
C .###/#..#/#.../#.../#..#/.##.
D ###./#..#/#..#/#..#/#..#/###.
E ####/#.../###./#.../#.../####
F ####/#.../###./#.../#.../#...
G .###/#.../#.../#.##/#..#/.###
H #..#/#..#/####/#..#/#..#/#..#
I ###/.#./.#./.#./.#./###
J ..##/...#/...#/...#/#..#/.##.
K #..#/#.#./##../##../#.#./#..#
L #.../#.../#.../#.../#.../####
M #...#/##.##/#.#.#/#.#.#/#...#/#...#
N #..#/##.#/##.#/#.##/#.##/#..#
O .##./#..#/#..#/#..#/#..#/.##.
P ###./#..#/#..#/###./#.../#...
Q .##./#..#/#..#/#..#/#..#/.##.|..##
R ###./#..#/#..#/###./#.#./#..#
S .##./#..#/#.../.##./...#/#..#/.##.
T #####/..#../..#../..#../..#../..#..
U #..#/#..#/#..#/#..#/#..#/.##.
V #...#/#...#/#...#/.#.#./.#.#./..#..
W #...#/#...#/#.#.#/#.#.#/##.##/#...#
X #..#/#..#/.##./.##./#..#/#..#
Y #...#/#...#/.#.#./..#../..#../..#..
Z #####/....#/...#./..#../.#.../#..../#####
a .###/#..#/#..#/#.##/.#.#
b #.../#.../###./#..#/#..#/#..#/###.
c .##./#..#/#.../#..#/.##.
d ...#/...#/.###/#..#/#..#/#..#/.###
e .##./#..#/####/#.../.###
f .##/#../###/#../#../#../#..
g .###/#..#/#..#/#..#/.###|...#/.##.
h #.../#.../###./#..#/#..#/#..#/#..#
i #/./#/#/#/#/#
j .#/../.#/.#/.#/.#/.#|.#/#.
k #.../#.../#..#/#.#./##../#.#./#..#
l #./#./#./#./#./#./.#
m ####./#.#.#/#.#.#/#.#.#/#.#.#
n ###./#..#/#..#/#..#/#..#
o .##./#..#/#..#/#..#/.##.
p ###./#..#/#..#/#..#/###.|#.../#...
q .###/#..#/#..#/#..#/.###|...#/...#
r #.#/##./#../#../#..
s .###/#.../.##./...#/###.
t .#./.#./###/.#./.#./.#./..#
u #..#/#..#/#..#/#..#/.###
v #..#/#..#/#..#/#.#./.#..
w #.#.#/#.#.#/#.#.#/#.#.#/.#.#.
x #..#/#..#/.##./#..#/#..#
y #..#/#..#/#..#/#..#/.###|...#/.##.
z ####/..#./.#../#.../####
0 .##./#..#/#..#/#..#/#..#/.##.
1 .#./##./.#./.#./.#./###
2 .##./#..#/...#/..#./.#../####
3 ###./...#/.##./...#/...#/###.
4 #..#/#..#/#..#/####/...#/...#
5 ####/#.../###./...#/...#/###.
6 .##./#.../###./#..#/#..#/.##.
7 ####/...#/..#./..#./.#../.#..
8 .##./#..#/.##./#..#/#..#/.##.
9 .##./#..#/#..#/.###/...#/.##.
. #
, .#|#.
: #/././#
; .#/../../.#|#.
! #/#/#/#/./#
? ###./...#/..#./.#../..../.#..
( .#/#./#./#./#./#./.#
) #./.#/.#/.#/.#/.#/#.
[ ##/#./#./#./#./#./##
] ##/.#/.#/.#/.#/.#/##
/ ..#/..#/.#./.#./#../#..
+ .#./###/.#./...
- ###/.../...
– ####/..../....
− ###/.../...
= ###/.../###/...
% #..#/...#/..#./.#../#.../#..#
* #.#/.#./#.#/.../...
& .#../#.#./.#../#.##/#.#./.#.#
' #/#/././././.
" #.#/#.#/.../.../.../.../...
„ #.#|#.#
“ #.#/#.#/.../.../.../.../...
” #.#/#.#/.../.../.../.../...
· #/./.
× #.#/.#./#.#/...
± .#./###/.#./.../###
… #.#.#
→ ..#../...#./#####/...#./..#..
< ..#/.#./#../.#./..#
> #../.#./..#/.#./#..
_ |####
# .#.#./#####/.#.#./.#.#./#####/.#.#.
° .#./#.#/.#./.../.../.../...
ď ...#.#/...#.#/.###../#..#../#..#../#..#../.###..
ť .#.#/.#.#/###./.#../.#../.#../..#.
'''
BOLD = '''
A .####./##..##/##..##/######/##..##/##..##
B #####./##..##/#####./##..##/##..##/#####.
C .#####/##..##/##..../##..../##..##/.####.
D #####./##..##/##..##/##..##/##..##/#####.
E #####/##.../####./##.../##.../#####
F #####/##.../####./##.../##.../##...
G .#####/##..../##..../##.###/##..##/.#####
H ##..##/##..##/######/##..##/##..##/##..##
I ####/.##./.##./.##./.##./####
J ..####/....##/....##/....##/##..##/.####.
K ##..##/##.##./####../####../##.##./##..##
L ##.../##.../##.../##.../##.../#####
M #...##/##.###/######/#.#.##/#...##/#...##
N ##..##/###.##/###.##/######/##.###/##.###/##..##
O .####./##..##/##..##/##..##/##..##/.####.
P #####./##..##/##..##/#####./##..../##....
Q .####./##..##/##..##/##..##/##..##/.####.|...###
R #####./##..##/##..##/#####./##.##./##..##
S .####./##..##/##..../.####./....##/##..##/.####.
T ######/..##../..##../..##../..##../..##..
U ##..##/##..##/##..##/##..##/##..##/.####.
V ##..##/##..##/##..##/##..##/.####./..##..
W ##...#/##...#/##.#.#/######/###.##/##...#
X ##..##/##..##/.####./.####./##..##/##..##
Y ##..##/##..##/.####./..##../..##../..##..
Z ######/....##/...##./..##../.##.../##..../######
a .##.#/##.##/##.##/##.##/.####
b ##.../##.../####./##.##/##.##/##.##/####.
c .####/##.../##.../##.../.####
d ...##/...##/.####/##.##/##.##/##.##/.####
e .###./##.##/#####/##.../.####
f .###/##../####/##../##../##../##..
g .####/##.##/##.##/##.##/.####|...##/####.
h ##.../##.../####./##.##/##.##/##.##/##.##
i ##/../##/##/##/##/##
j .##/.../.##/.##/.##/.##/.##|.##/##.
k ##.../##.../##.##/####./###../####./##.##
l ##/##/##/##/##/##/##
m ######./##.#.##/##.#.##/##.#.##/##.#.##
n ####./##.##/##.##/##.##/##.##
o .###./##.##/##.##/##.##/.###.
p ####./##.##/##.##/##.##/####.|##.../##...
q .####/##.##/##.##/##.##/.####|...##/...##
r ##.#/####/##../##../##..
s .####/##.../####./..###/####.
t .##./.##./####/.##./.##./.##./..##
u ##.##/##.##/##.##/##.##/.####
v ##.##/##.##/##.##/.###./..#..
w ##.#.##/##.#.##/##.#.##/##.#.##/.##.##.
x ##.##/##.##/.###./##.##/##.##
y ##.##/##.##/##.##/##.##/.####|...##/####.
z #####/..##./.##../##.../#####
0 .###./##.##/##.##/##.##/##.##/.###.
1 .##./###./.##./.##./.##./####
2 ####./...##/..##./.##../##.../#####
3 ####./...##/.###./...##/...##/####.
4 ##.##/##.##/##.##/#####/...##/...##
5 #####/##.../####./...##/...##/####.
6 .###./##.../####./##.##/##.##/.###.
7 #####/...##/..##./..##./.##../.##..
8 .###./##.##/.###./##.##/##.##/.###.
9 .###./##.##/##.##/.####/...##/.###.
. ##
, .##|##.
: ##/../../##
; .##/.../.../.##|##.
! ##/##/##/##/../##
? ####./...##/..##./.##../...../.##..
( .##/##./##./##./##./##./.##
) ##./.##/.##/.##/.##/.##/##.
[ ###/##./##./##./##./##./###
] ###/.##/.##/.##/.##/.##/###
/ ..##/..##/.##./.##./##../##..
+ .##./####/.##./....
- ###/.../...
– #####/...../.....
− ####/..../....
= ####/..../####/....
% ##..#/##.#./..#../..#../.#.##/#..##
* #.#/.#./#.#/.../...
& .##../##.#./.##../##.##/##.#./.##.#
' ##/##/../../../../..
" ##.##/##.##/...../...../...../...../.....
„ ##.##|##.##
“ ##.##/##.##/...../...../...../...../.....
” ##.##/##.##/...../...../...../...../.....
· ##/../..
× ##.##/.###./##.##/.....
± .##./####/.##./..../####
… ##.##.##
→ ..##../...##./######/...##./..##..
< ..##/.##./##../.##./..##
> ##../.##./..##/.##./##..
_ |#####
# .#.##./######/.#.##./.#.##./######/.#.##.
° .#./#.#/.#./.../.../.../...
ď ...##.##/...##.##/.####.#./##.##.../##.##.../##.##.../.####...
ť .##.##/.##.##/####.#/.##.../.##.../.##.../..##..
'''
ACCENTS = {
    400: {'´': ['.#', '#.'], 'ˇ': ['#.#', '.#.'], '˚': ['.#.', '#.#', '.#.']},
    700: {'´': ['.##', '##.'], 'ˇ': ['##.##', '.###.'], '˚': ['.###.', '.#.#.', '.###.']},
}
# Tučné verzálky a r mají sudou šířku a patří nad ně sudé znaménko, pětibodové by sedělo o půl bodu vedle.
EVEN = {'ˇ': ['#..#', '.##.'], '˚': ['.##.', '#..#', '.##.']}
# Druhé í, které písmo samo nasadí před vysoká písmena a háčky, kde by po čárce zbyla díra:
# lehké má čárku o bod výš (svislá by se pletla s tečkou), tučné ji má bez přesahu doprava.
SLIM = '\ue000'
SLIM_ACUTE = {400: ['.#', '#.', '..'], 700: ['.#', '##']}
# Dvojice znak a základ.
COMPOSED = {'´': SLIM + 'ıáaéeíıóoúuýyÁAÉEÍIÓOÚUÝY', 'ˇ': 'ěešsčcřržzňnĚEŠSČCŘRŽZŇNŤTĎD', '˚': 'ůuŮU'}


# Verzálky a číslice nakreslené na 6 řádků tady dostanou sedmý zopakováním řádku (výchozí je druhý shora):
# při 18 px by se jinak od malých písmen skoro nelišily.
TALL = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
REPEAT = {'M': 4, 'N': 0, 'K': 0, 'V': 0, 'W': 0, 'X': 0, 'Y': 0, '1': 3, '4': 0, '6': 4, '7': 5}


def glyphs(src, weight):
    out = {}
    for line in src.strip().splitlines():
        ch, rows = line.split(' ', 1)
        top, _, below = rows.partition('|')
        top = top.split('/') if top else []
        if ch in TALL and len(top) < 7:
            k = REPEAT.get(ch, 1)
            top.insert(k, top[k])
        cells = {(x, len(top) - 1 - i) for i, r in enumerate(top) for x, c in enumerate(r) if c == '#'}
        below = below.split('/') if below else []
        cells |= {(x, -1 - i) for i, r in enumerate(below) for x, c in enumerate(r) if c == '#'}
        out[ch] = (cells, max(len(r) for r in top + below))
    cells, w = out['i']
    out['ı'] = ({c for c in cells if c[1] < 5}, w)
    for mark, pairs in COMPOSED.items():
        for ch, base in zip(pairs[::2], pairs[1::2]):
            cells, w = out[base]
            art = SLIM_ACUTE[weight] if ch == SLIM else EVEN[mark] if weight == 700 and w % 2 == 0 and mark in EVEN else ACCENTS[weight][mark]
            aw = len(art[0])
            # Na střed; lichý zbytek jde doprava u čárky a v lehkém řezu i u háčku, aby nechal místo čárce předchozího í.
            off = (w - aw + (mark == '´' or weight == 400)) // 2
            shift = max(0, -off)
            up = max(y for _, y in cells) + 2
            marks = {(x + off + shift, up + len(art) - 1 - i) for i, r in enumerate(art) for x, c in enumerate(r) if c == '#'}
            out[ch] = ({(x + shift, y) for x, y in cells} | marks, max(w + shift, off + shift + aw))
    return out


def outline(cells):
    """Vodorovné běhy bodů jako obdélníky; stejné běhy nad sebou se spojí, aby mezi řádky nebyly spáry."""
    runs = {}
    for x, y in sorted(cells):
        if (x - 1, y) not in cells:
            end = x
            while (end, y) in cells:
                end += 1
            runs.setdefault((x, end), set()).add(y)
    pen = TTGlyphPen(None)
    for (a, b), ys in runs.items():
        for y in sorted(ys):
            if y - 1 in ys:
                continue
            top = y
            while top in ys:
                top += 1
            for i, p in enumerate([(a, y), (a, top), (b, top), (b, y)]):
                (pen.lineTo if i else pen.moveTo)((p[0] * U, p[1] * U))
            pen.closePath()
    return pen.glyph()


# Kerning: rovné boky dělí jeden bod (to dává šířka znaku) a dvojice se posune jen o celé body, jinak by se hrany rozmazaly.
LOWER = SLIM + 'aábcčdďeéěfghiíıjklmnňoópqrřsštťuúůvwxyýzž'
UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZÁČĎÉĚÍŇÓŘŠŤÚŮÝŽ'
PUNCT = '.,:;…!?„“”"\'()[]-–'
SHORT = set(LOWER) - set('bdďfhkltť')


def kern(a, b, ca, cb, w):
    """Posun dvojice v bodech: co nejblíž, ale znaky se nedotknou ani rohem a mezera v průměru neklesne pod rovný pár."""
    tail = {c for c in ca if a in 'ďť' and c[1] >= 5 and c[0] >= w - 2}  # háček u ď a ť: písmeno pod ním smí až k rohu

    def clear(k):
        for x, y in ca:
            for dx in (-1, 0, 1):
                for dy in (-1, 0, 1):
                    if not ((x, y) in tail and dx and dy) and (x + dx - w - k, y + dy) in cb:
                        return False
        return True

    # Průměrná mezera se měří jen ve výšce, kterou mají oba znaky společnou; hlubší zářezy než 3 body oko nevnímá.
    rows = range(5 if a in SHORT or b in SHORT else 7)
    if a in PUNCT or b in PUNCT:
        rows = [y for y in range(-2, 8) if any(c[1] == y for c in (ca if a in PUNCT else cb))]

    def gap(k):
        right = [min([3] + [w - 1 - x for x, y in ca if y == r]) for r in rows]
        left = [min([3] + [x for x, y in cb if y == r]) for r in rows]
        return sum(right + left) / len(rows) + k

    if not clear(0):
        return next(k for k in (1, 2) if clear(k))
    # Mezi písmeny nejvýš jeden bod: při dvou se „Ta“ a „LT“ skoro slijí a vedle „Tě“, kam háček nepustí, to skáče.
    return next((k for k in ((-2, -1) if a in PUNCT or b in PUNCT else (-1,)) if clear(k) and gap(k) >= 1), 0)


def kerning(glyph, width):
    """Pravidla GPOS. Číslice mezi sebou se neposouvají, aby počítadla ve hře neposkakovala."""
    digits, letters = '0123456789', LOWER + UPPER
    out = []
    for a in glyph:
        for b in glyph:
            if not (a in letters and b in letters + PUNCT or a in PUNCT and b in letters or a in digits and b in '.,'):
                continue
            if k := kern(a, b, glyph[a][0], glyph[b][0], width[a]):
                out.append((a, b, k))
    # Mezera mezi slovy: za ď a ť se vrací bod, který v šířce znaku chybí, za í se ubere přesah čárky.
    return out + [(a, b, k) for a, k in (('ď', 1), ('ť', 1), ('í', -1)) for b in ' \u00a0']


def build(src, weight):
    empty = TTGlyphPen(None).glyph()
    font, width, cmap = {'.notdef': empty}, {'.notdef': 5 * U}, {}
    for ch, (cells, w) in glyphs(src, weight).items():
        name = f'u{ord(ch):04X}'
        font[name], width[name], cmap[ord(ch)] = outline(cells), (w + (ch not in 'ďť')) * U, name  # za ď a ť bez mezery: háček je nad malými písmeny
    # Mezera, pevná a úzká pevná mezera, nulový spoj.
    for cp, w in [(0x20, 3), (0xA0, 3), (0x202F, 2), (0x2060, 0)]:
        name = f'u{cp:04X}'
        font[name], width[name], cmap[cp] = empty, w * U, name
    fb = FontBuilder(12 * U, isTTF=True)
    fb.setupGlyphOrder(list(font))
    fb.setupCharacterMap(cmap)
    fb.setupGlyf(font)
    fb.setupHorizontalMetrics({n: (width[n], getattr(font[n], 'xMin', 0) or 0) for n in font})
    fb.setupHorizontalHeader(ascent=1000, descent=-200)
    fb.setupNameTable({'familyName': 'Dub', 'styleName': 'Bold' if weight == 700 else 'Regular'})
    fb.setupOS2(sTypoAscender=1000, sTypoDescender=-200, sTypoLineGap=0, usWinAscent=1100, usWinDescent=200, usWeightClass=weight)
    fb.setupPost()
    shapes = glyphs(src, weight)
    pairs = kerning(shapes, {c: width[f'u{ord(c):04X}'] // U for c in shapes})
    rules = ''.join(f'pos u{ord(a):04X} u{ord(b):04X} {k * U};\n' for a, b, k in pairs)
    step = {(a, b): k for a, b, k in pairs}
    reach = lambda a, b: width[f'u{ord(a):04X}'] // U + step.get((a, b), 0)
    tall = ' '.join(f'u{ord(b):04X}' for b in shapes if b in LOWER + UPPER + PUNCT and reach(SLIM, b) < reach('í', b))
    fb.addOpenTypeFeatures(f'languagesystem DFLT dflt; languagesystem latn dflt;\n'
                           f"feature calt {{ sub u00ED' [{tall}] by u{ord(SLIM):04X}; }} calt;\nfeature kern {{\n{rules}}} kern;")
    fb.font.flavor = 'woff2'
    fb.save(Path(__file__).parent.parent / 'src/fonts' / f'dub-{weight}.woff2')


build(LIGHT, 400)
build(BOLD, 700)
