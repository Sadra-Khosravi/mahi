"""Adds a toman sign to Vazirmatn (OFL 1.1) and writes src/fonts/vazirmatn-toman.woff2.

The sign is the word itself, stacked: «تو» over «مان». Text stays the plain word «تومان», so copying,
searching and screen readers are unaffected; the font only draws it differently:
  - after a no-break space, which is what money() puts between a number and its unit
  - anywhere, where CSS turns on font-feature-settings 'ss01' (the .toman class)
  - for the spelling «تومانءء»

Run: pip install fonttools brotli uharfbuzz && python3 tools/toman.py
"""
from copy import deepcopy
from pathlib import Path
from fontTools.feaLib.builder import addOpenTypeFeaturesFromString
from fontTools.pens.filterPen import DecomposingFilterPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.ttLib import TTFont
from fontTools.ttLib.tables.TupleVariation import TupleVariation

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'node_modules/@fontsource-variable/vazirmatn/files/vazirmatn-arabic-wght-normal.woff2'
OUT = ROOT / 'src/fonts/vazirmatn-toman.woff2'
NAME = 'toman.sign'

# S: size of the letters. SHORT: the alef is cut short above its joint so the upper line can sit close.
S, SHORT = .68, .5
TOP = [('uniFE97', None), ('uniFEEE', None)]            # ت و
LOW = [('uniFEE3', None), ('uniFE8E', SHORT), ('uni0646', None)]  # م ا ن
PAD, DROP, RISE = 60, -130, 930

font = TTFont(SRC)
font.flavor = None


class Shorten(DecomposingFilterPen):
    """Presses a letter's stem down and leaves the joint at its foot alone."""
    JOINT = 420

    def __init__(self, out, gs, k):
        super().__init__(out, gs)
        self.k = k

    def fit(self, pts):
        return [(x, y if y <= self.JOINT else self.JOINT + (y - self.JOINT) * self.k) for x, y in pts]

    def moveTo(self, pt): self._outPen.moveTo(*self.fit([pt]))
    def lineTo(self, pt): self._outPen.lineTo(*self.fit([pt]))
    def qCurveTo(self, *pts): self._outPen.qCurveTo(*self.fit(pts))


def outline(wght):
    """The sign at one weight. Small letters need heavier strokes to match the digits beside them."""
    gs = font.getGlyphSet(location={'wght': wght})
    pen = TTGlyphPen(gs)
    flat = DecomposingFilterPen(pen, gs)
    width = lambda row: sum(gs[g].width * S for g, _ in row)
    w = max(width(TOP), width(LOW))
    for row, y, right in ((TOP, RISE, w - 40), (LOW, DROP, w)):
        x = right + PAD
        for g, squeeze in row:   # right to left
            x -= gs[g].width * S
            gs[g].draw(Shorten(TransformPen(flat, (S, 0, 0, S, x, y)), gs, squeeze or 1))
    return pen.glyph(), round(w + 2 * PAD)


NBSP = font.getBestCmap()[0xA0]
if NBSP == 'space':   # needs a glyph of its own, or an ordinary space would count too
    raise SystemExit('U+00A0 shares the glyph of the space')
base, adv = outline(690)
light, adv_l = outline(330)
black, adv_b = outline(900)

glyf, hmtx = font['glyf'], font['hmtx']
glyf[NAME] = base
font.setGlyphOrder(glyf.glyphOrder)
base.recalcBounds(glyf)
hmtx[NAME] = (adv, base.xMin)


def deltas(other, a):
    pts = [(q[0] - p[0], q[1] - p[1]) for p, q in zip(base.coordinates, other.coordinates, strict=True)]
    return pts + [(0, 0), (a - adv, 0), (0, 0), (0, 0)]


font['gvar'].variations[NAME] = [TupleVariation({'wght': (-1, -1, 0)}, deltas(light, adv_l)), TupleVariation({'wght': (0, 1, 1)}, deltas(black, adv_b))]
if 'HVAR' in font:   # advance widths then come from gvar, which every browser supports
    del font['HVAR']

# feaLib writes a whole GSUB table, so the new rules are compiled on their own and then joined to Vazirmatn's.
extra = deepcopy(font)
addOpenTypeFeaturesFromString(extra, f'''
lookup sign {{ sub uniFE97 uniFEEE uniFEE3 uniFE8E uni0646 by {NAME}; }} sign;
lookup spelled {{ sub uniFE97 uniFEEE uniFEE3 uniFE8E uni0646 uni0621 uni0621 by {NAME}; }} spelled;
lookup counted {{ sub {NBSP} uniFE97' lookup sign uniFEEE' uniFEE3' uniFE8E' uni0646'; }} counted;
feature liga {{ lookup spelled; lookup counted; }} liga;
feature ss01 {{ lookup sign; }} ss01;
''', tables=['GSUB'])
gsub, new = font['GSUB'].table, extra['GSUB'].table
shift = len(gsub.LookupList.Lookup)
for look in new.LookupList.Lookup:
    for sub in look.SubTable:
        for rule in getattr(sub, 'SubstLookupRecord', None) or []:
            rule.LookupListIndex += shift
        for sets in getattr(sub, 'ChainSubRuleSet', None) or []:
            for chain in sets.ChainSubRule if sets else []:
                for rule in chain.SubstLookupRecord:
                    rule.LookupListIndex += shift
gsub.LookupList.Lookup += new.LookupList.Lookup
gsub.LookupList.LookupCount = len(gsub.LookupList.Lookup)
added = {r.FeatureTag: [i + shift for i in r.Feature.LookupListIndex] for r in new.FeatureList.FeatureRecord}
for rec in gsub.FeatureList.FeatureRecord:
    if rec.FeatureTag == 'liga':
        rec.Feature.LookupListIndex += added['liga']
        rec.Feature.LookupCount = len(rec.Feature.LookupListIndex)
ss = next(r for r in new.FeatureList.FeatureRecord if r.FeatureTag == 'ss01')
ss.Feature.LookupListIndex = added['ss01']
gsub.FeatureList.FeatureRecord.append(ss)
gsub.FeatureList.FeatureCount = len(gsub.FeatureList.FeatureRecord)
for script in gsub.ScriptList.ScriptRecord:
    if script.ScriptTag in ('DFLT', 'arab'):
        for lang in [script.Script.DefaultLangSys] + [r.LangSys for r in script.Script.LangSysRecord]:
            lang.FeatureIndex.append(gsub.FeatureList.FeatureCount - 1)
            lang.FeatureCount = len(lang.FeatureIndex)

for rec in font['name'].names:   # a changed font should not pass for the original
    if rec.nameID in (1, 4, 16):
        rec.string = rec.toUnicode().replace('Vazirmatn', 'Vazirmatn Toman')
OUT.parent.mkdir(exist_ok=True)
font.flavor = 'woff2'
font.save(OUT)

# The rules must really fire, and only where they should.
import io
import uharfbuzz as hb
font.flavor = None
buf = io.BytesIO()
font.save(buf)
face = hb.Font(hb.Face(buf.getvalue()))


def signs(text, **features):
    b = hb.Buffer()
    b.add_str(text)
    b.guess_segment_properties()
    hb.shape(face, b, features)
    return sum(font.getGlyphName(i.codepoint) == NAME for i in b.glyph_infos)


assert signs('\u00a0تومان') == 1 and signs('تومانءء') == 1 and signs('تومان', ss01=True) == 1
assert signs('نرخ دلار به تومان') == 0 and signs(' تومان') == 0 and signs('۳ روز') == 0
print(OUT.relative_to(ROOT), OUT.stat().st_size, 'bytes')
