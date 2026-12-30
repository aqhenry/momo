"""Hand-drawn pixel pictures for the art library, for when image generation is unavailable.

Each picture is built from flat shapes (or from an existing library picture, recoloured / with extras),
then given the same finish as tools/art_build.py: a light/dark bevel per shape and a 1px dark outline.

    .venv/bin/python tools/art_draw.py            # draw every picture defined here that has no PNG yet
    .venv/bin/python tools/art_draw.py pear yurt  # (re)draw these
"""
import colorsys
import pathlib
import sys

from PIL import Image, ImageDraw

ROOT = pathlib.Path(__file__).resolve().parent.parent
ART = ROOT / 'art'
SIZE = 32
OUTLINE = (34, 26, 22, 255)


def hexc(c):
    c = c.lstrip('#')
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4)) + (255,)


def shade(col, k):
    return tuple(max(0, min(255, round(v * k))) for v in col[:3]) + (255,)


class Pic:
    def __init__(self, base=None):
        self.img = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
        if base:
            self.img.alpha_composite(base)

    def layer(self, draw_fn, color, bevel=True):
        """Draw one flat shape on its own layer, bevel it, and put it on top."""
        lay = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
        draw_fn(ImageDraw.Draw(lay), hexc(color))
        if bevel:
            px = lay.load()
            on = lambda x, y: 0 <= x < SIZE and 0 <= y < SIZE and px[x, y][3] > 0
            out = lay.copy()
            po = out.load()
            for y in range(SIZE):
                for x in range(SIZE):
                    if not px[x, y][3]:
                        continue
                    if not on(x, y - 1) or not on(x - 1, y):
                        po[x, y] = shade(px[x, y], 1.18)
                    elif not on(x, y + 1) or not on(x + 1, y):
                        po[x, y] = shade(px[x, y], 0.78)
            lay = out
        self.img.alpha_composite(lay)
        return self

    # shape helpers: each takes a colour and draws one layer
    def rect(self, box, color, bevel=True):
        return self.layer(lambda d, c: d.rectangle(box, fill=c), color, bevel)

    def ellipse(self, box, color, bevel=True):
        return self.layer(lambda d, c: d.ellipse(box, fill=c), color, bevel)

    def poly(self, pts, color, bevel=True):
        return self.layer(lambda d, c: d.polygon(pts, fill=c), color, bevel)

    def line(self, pts, color, width=1, bevel=False):
        return self.layer(lambda d, c: d.line(pts, fill=c, width=width), color, bevel)

    def px(self, pts, color):
        p = self.img.load()
        for x, y in pts:
            p[x, y] = hexc(color)
        return self

    def finish(self):
        px = self.img.load()
        edge = [(x, y) for y in range(SIZE) for x in range(SIZE)
                if px[x, y][3] == 0 and any(0 <= x + dx < SIZE and 0 <= y + dy < SIZE and px[x + dx, y + dy][3]
                                            for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
        for x, y in edge:
            px[x, y] = OUTLINE
        return self.img


def library(name):
    return Image.open(ART / f'{name}.png').convert('RGBA')


def strip_outline(img):
    """Remove the 1px outline so a recoloured / extended picture can be outlined again."""
    px = img.load()
    for y in range(SIZE):
        for x in range(SIZE):
            if px[x, y][3] and px[x, y][:3] == OUTLINE[:3]:
                px[x, y] = (0, 0, 0, 0)
    return img


def recolor(img, rule):
    px = img.load()
    for y in range(SIZE):
        for x in range(SIZE):
            r, g, b, a = px[x, y]
            if a:
                new = rule(x, y, (r, g, b))
                if new is not None:
                    px[x, y] = new
    return img


def hsv(c):
    return colorsys.rgb_to_hsv(*(v / 255 for v in c))


# ---------- pictures ----------
DRAW = {}


def pic(fn):
    DRAW[fn.__name__] = fn
    return fn


@pic
def pencil():
    p = Pic()
    p.line([(7, 25), (23, 9)], '#f2c230', width=5)
    p.line([(9, 26), (24, 11)], '#c99a1c', width=1)
    p.poly([(23, 5), (27, 4), (26, 8)], '#e9c79a')              # sharpened wood
    p.px([(26, 4), (27, 4), (27, 5)], '#3a3a3a')                 # graphite
    p.line([(5, 27), (7, 25)], '#c9c9c9', width=5)               # metal band
    p.ellipse((1, 25, 6, 30), '#f08aa8')                         # eraser
    return p.finish()


@pic
def eraser():
    p = Pic()
    p.rect((5, 11, 26, 22), '#f4f1ea')
    p.rect((13, 11, 26, 22), '#3f7fd8')
    p.rect((15, 14, 24, 19), '#9cc4f5', bevel=False)
    return p.finish()


@pic
def ruler():
    p = Pic()
    p.rect((2, 11, 29, 20), '#f2c94c')
    for x in range(4, 29, 2):
        p.line([(x, 12), (x, 13 if x % 4 else 15)], '#3a2c10')
    return p.finish()


@pic
def pencil_case():
    p = Pic()
    p.layer(lambda d, c: d.rounded_rectangle((2, 9, 29, 24), radius=4, fill=c), '#3a72c8')
    p.line([(4, 12), (27, 12)], '#c9c9c9')
    p.rect((25, 10, 28, 14), '#e0e0e0')                          # zip pull
    p.rect((7, 15, 15, 20), '#f7f7f0', bevel=False)              # name label
    p.line([(2, 23), (29, 23)], '#c8344a')
    return p.finish()


@pic
def soap():
    p = Pic()
    p.layer(lambda d, c: d.rounded_rectangle((4, 15, 27, 26), radius=3, fill=c), '#f29bb8')
    p.rect((8, 18, 23, 21), '#f8c4d6', bevel=False)
    for box in ((6, 8, 11, 13), (13, 4, 19, 10), (20, 9, 24, 13)):
        p.ellipse(box, '#e8f6ff')
    p.px([(8, 9), (15, 5), (21, 10)], '#ffffff')
    return p.finish()


@pic
def towel():
    p = Pic()
    p.rect((4, 8, 27, 25), '#3f8fd8')
    p.rect((4, 8, 27, 11), '#6fb0ee')                            # fold
    for y in (19, 22):
        p.line([(4, y), (27, y)], '#f4f4f4')
    return p.finish()


@pic
def pear():
    p = Pic()
    p.ellipse((7, 13, 25, 30), '#f2d23c')
    p.ellipse((10, 6, 21, 19), '#f2d23c')
    p.px([(12, 9), (12, 10), (11, 16), (11, 17)], '#fff2a0')
    p.line([(16, 2), (16, 6)], '#6a4020', width=2)
    p.poly([(18, 3), (24, 1), (21, 6)], '#5aaa3a')
    return p.finish()


@pic
def cabbage():
    p = Pic()
    p.ellipse((9, 9, 23, 30), '#f2f2e6')                         # white stem
    p.ellipse((7, 2, 25, 20), '#8fd060')                         # leafy top
    p.ellipse((5, 6, 14, 22), '#79bd4c')
    p.ellipse((18, 6, 27, 22), '#79bd4c')
    for x in (13, 16, 19):
        p.line([(x, 18), (16, 28)], '#d8e8c0')
    p.line([(16, 4), (16, 16)], '#b8e090')
    return p.finish()


@pic
def scissors():
    p = Pic()
    p.line([(9, 22), (26, 3)], '#c9ccd2', width=3)
    p.line([(22, 22), (5, 3)], '#aeb2ba', width=3)
    p.ellipse((3, 20, 13, 30), '#d6343a')
    p.ellipse((18, 20, 28, 30), '#d6343a')
    p.ellipse((6, 23, 10, 27), '#000000')
    p.ellipse((21, 23, 25, 27), '#000000')
    img = p.img
    px = img.load()
    for y in range(SIZE):                                        # finger holes see-through
        for x in range(SIZE):
            if px[x, y][:3] == (0, 0, 0) and px[x, y][3]:
                px[x, y] = (0, 0, 0, 0)
    return p.finish()


@pic
def willow():
    p = Pic()
    p.rect((14, 14, 17, 30), '#7a5230')
    p.ellipse((5, 2, 26, 16), '#5fae3c')
    for i, x in enumerate(range(5, 27, 2)):
        bottom = 22 + (i * 5) % 7
        p.line([(x, 10), (x + (1 if x > 16 else -1), bottom)], '#78c850' if i % 2 else '#4f9a30', width=1)
    p.px([(10, 5), (11, 4), (18, 4), (20, 6)], '#a8e080')
    return p.finish()


@pic
def yurt():
    p = Pic()
    p.rect((1, 27, 30, 29), '#6cc04a')
    p.rect((5, 17, 26, 27), '#f2efe6')
    p.layer(lambda d, c: d.pieslice((4, 6, 27, 29), 180, 360, fill=c), '#f8f6ef')
    p.line([(5, 17), (26, 17)], '#d6343a', width=2)
    p.line([(9, 11), (22, 11)], '#d6343a')
    p.rect((13, 20, 18, 27), '#9a5a2a')
    p.rect((14, 4, 17, 6), '#9a5a2a')
    return p.finish()


@pic
def grandma():
    # from the library's mum: grey hair with a bun, purple cardigan, no stray background bits
    img = strip_outline(library('mom'))

    def rule(x, y, c):
        h, s, v = hsv(c)
        if (x < 7 or x > 22) and y > 6:
            return (0, 0, 0, 0)                                  # leftover background shapes
        if v < 0.32:
            if y > 15 and (x < 11 or x > 20):
                return (0, 0, 0, 0)                              # short hair, not down to the shoulders
            return shade((196, 196, 204), 0.85 + v)              # hair -> grey
        if s > 0.45 and (h < 0.05 or h > 0.9) and y > 17:
            return shade((140, 92, 200), 0.6 + v * 0.5)          # top -> purple
        return None
    p = Pic(recolor(img, rule))
    p.ellipse((13, 2, 18, 6), '#c4c4cc')
    return p.finish()


def kid_with(extra):
    p = Pic(strip_outline(library('kid')))
    extra(p)
    return p.finish()


@pic
def kid_cold():
    def extra(p):
        p.layer(lambda d, c: d.pieslice((9, 1, 22, 14), 180, 360, fill=c), '#d6343a')   # woolly hat
        p.rect((9, 6, 22, 7), '#f4f4f4', bevel=False)
        p.ellipse((14, 0, 17, 3), '#f4f4f4')
        p.rect((10, 13, 21, 15), '#3f8fd8')                       # scarf
        p.rect((17, 15, 19, 19), '#3f8fd8')
        for x, y in ((3, 4), (27, 6), (4, 15), (28, 18), (2, 25), (27, 27)):
            p.px([(x, y), (x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)], '#cfeaff')
    return kid_with(extra)


@pic
def kid_hot():
    def extra(p):
        for a, b in (((22, 1), (31, 10)), ((22, 10), (31, 1)), ((26, 0), (26, 11)), ((21, 5), (31, 5))):
            p.line([a, b], '#ff9a20')                             # sun rays
        p.ellipse((23, 2, 29, 8), '#ffd23a')
        p.ellipse((5, 6, 8, 10), '#7fd0ff')                       # sweat drops
        p.ellipse((23, 11, 26, 15), '#7fd0ff')
        p.px([(11, 11), (20, 11)], '#ff7a6a')                     # red cheeks
    return kid_with(extra)


@pic
def kid_thirsty():
    def extra(p):
        p.line([(18, 11), (27, 2)], '#9fd8f5', width=4)            # water bottle at the mouth
        p.rect((25, 1, 28, 3), '#3f8fd8')
        p.line([(19, 10), (25, 4)], '#d8f2ff')
        p.ellipse((5, 4, 8, 8), '#7fd0ff')
    return kid_with(extra)


@pic
def kid_hungry():
    def extra(p):
        p.ellipse((20, 0, 31, 11), '#ffffff')                     # thought bubble with a rice bowl
        p.layer(lambda d, c: d.pieslice((21, 1, 30, 10), 0, 180, fill=c), '#3f8fd8')
        p.ellipse((22, 3, 29, 7), '#fffbe8')
        p.px([(22, 10), (21, 12)], '#ffffff')
        p.rect((12, 17, 19, 19), '#f2c094')                       # hands on the tummy
    return kid_with(extra)


@pic
def bun():
    p = Pic()
    p.ellipse((3, 10, 28, 28), '#f6f0e2')
    p.ellipse((9, 6, 22, 18), '#fbf7ee')
    for a, b in (((16, 7), (16, 14)), ((12, 9), (15, 14)), ((20, 9), (17, 14))):
        p.line([a, b], '#d9ccb0')
    return p.finish()


@pic
def dolphin():
    p = Pic()
    p.ellipse((3, 10, 25, 22), '#6aa8d8')
    p.poly([(22, 13), (30, 8), (29, 17), (24, 18)], '#6aa8d8')     # tail
    p.poly([(11, 11), (15, 4), (17, 11)], '#4f8fc4')                 # fin
    p.poly([(1, 16), (5, 14), (5, 18)], '#6aa8d8')                   # nose
    p.ellipse((5, 16, 18, 22), '#dceefa', bevel=False)               # belly
    p.px([(7, 14)], '#1d2a3a')
    return p.finish()


@pic
def lollipop():
    p = Pic()
    p.rect((15, 17, 16, 30), '#f4f4f4')
    p.ellipse((6, 2, 25, 21), '#ff6f9a')
    for box in ((9, 5, 22, 18), (12, 8, 19, 15)):
        p.ellipse(box, '#ffe3ec' if box[0] == 9 else '#ff6f9a', bevel=False)
    p.ellipse((14, 10, 17, 13), '#ffe3ec', bevel=False)
    return p.finish()


@pic
def peach():
    p = Pic()
    p.ellipse((5, 8, 27, 29), '#ffb38a')
    p.ellipse((7, 10, 18, 24), '#ff8f8f', bevel=False)
    p.line([(16, 10), (14, 26)], '#e8786a')
    p.poly([(16, 9), (22, 2), (25, 6)], '#5aaa3a')
    p.poly([(15, 9), (9, 3), (8, 7)], '#4f9a30')
    return p.finish()


@pic
def mushroom():
    p = Pic()
    p.rect((12, 16, 19, 28), '#f4ecd8')
    p.layer(lambda d, c: d.pieslice((2, 3, 29, 28), 180, 360, fill=c), '#e0353a')
    for box in ((7, 8, 11, 12), (15, 5, 18, 8), (21, 9, 25, 13)):
        p.ellipse(box, '#ffffff', bevel=False)
    return p.finish()


@pic
def tomato():
    p = Pic()
    p.ellipse((3, 7, 28, 29), '#e33a2e')
    p.ellipse((7, 11, 12, 16), '#ff8a7a', bevel=False)
    p.poly([(16, 4), (11, 9), (16, 8), (21, 9)], '#4f9a30')
    p.line([(16, 2), (16, 6)], '#3f7a25', width=2)
    return p.finish()


@pic
def bird():
    p = Pic()
    p.ellipse((5, 10, 24, 26), '#5ab0e8')
    p.ellipse((16, 5, 27, 16), '#5ab0e8')
    p.poly([(27, 9), (31, 11), (27, 13)], '#ffb020')
    p.poly([(6, 14), (15, 16), (8, 22)], '#3f8fc8')
    p.poly([(3, 18), (7, 15), (7, 22)], '#3f8fc8')
    p.px([(23, 9)], '#1d2a3a')
    return p.finish()


@pic
def banana():
    p = Pic()
    p.layer(lambda d, c: d.arc((3, 0, 29, 26), 30, 160, fill=c, width=7), '#ffd23a')
    p.line([(26, 16), (29, 13)], '#6a4a20', width=2)
    p.px([(4, 16), (4, 17)], '#6a4a20')
    return p.finish()


@pic
def books():
    p = Pic()
    for k, (col, y) in enumerate((('#d6343a', 22), ('#3f8fd8', 16), ('#4f9a30', 10))):
        x0 = 4 + (k % 2) * 2
        p.rect((x0, y, x0 + 22, y + 5), col)
        p.rect((x0 + 2, y + 1, x0 + 20, y + 1), '#f8f4e8', bevel=False)
    return p.finish()


@pic
def schoolbag():
    p = Pic()
    p.layer(lambda d, c: d.rounded_rectangle((5, 8, 26, 29), radius=5, fill=c), '#e0353a')
    p.layer(lambda d, c: d.rounded_rectangle((8, 18, 23, 27), radius=3, fill=c), '#c22a30')
    p.layer(lambda d, c: d.arc((10, 2, 21, 14), 180, 360, fill=c, width=3), '#7a2020')
    p.rect((14, 21, 17, 23), '#ffd23a')
    return p.finish()


# ---------- English unit 5: animals and people ----------
def heart(p, x, y, col='#ff4f7a'):
    p.px([(x, y), (x + 2, y), (x - 1, y + 1), (x, y + 1), (x + 1, y + 1), (x + 2, y + 1), (x + 3, y + 1),
          (x, y + 2), (x + 1, y + 2), (x + 2, y + 2), (x + 1, y + 3)], col)


@pic
def dog():
    p = Pic()
    p.poly([(22, 22), (28, 15), (29, 17), (24, 25)], '#d89a52')                 # tail
    p.ellipse((9, 15, 23, 29), '#e2a862')                                        # body
    p.ellipse((12, 19, 20, 28), '#fbf1de', bevel=False)                          # chest
    p.ellipse((8, 3, 24, 18), '#e2a862')                                         # head
    p.ellipse((5, 5, 11, 16), '#8a5a2e')                                         # floppy ears
    p.ellipse((21, 5, 27, 16), '#8a5a2e')
    p.ellipse((12, 10, 20, 17), '#fbf1de', bevel=False)                          # muzzle
    p.rect((15, 11, 17, 12), '#2a1d18', bevel=False)                             # nose
    p.px([(12, 8), (19, 8), (12, 9), (19, 9)], '#2a1d18')                        # eyes
    p.px([(15, 14), (16, 14), (16, 15)], '#ff7a8a')                              # tongue
    p.rect((10, 26, 13, 28), '#e2a862'); p.rect((19, 26, 22, 28), '#e2a862')     # paws
    return p.finish()


@pic
def hamster():
    p = Pic()
    p.ellipse((5, 8, 27, 29), '#e0a060')                                         # round body
    p.ellipse((10, 15, 22, 28), '#fbf1de', bevel=False)                          # belly
    p.ellipse((6, 5, 12, 11), '#e0a060'); p.ellipse((20, 5, 26, 11), '#e0a060')  # ears
    p.ellipse((8, 7, 10, 9), '#ffb0b8', bevel=False); p.ellipse((22, 7, 24, 9), '#ffb0b8', bevel=False)
    p.ellipse((7, 13, 12, 17), '#ffb0a0', bevel=False); p.ellipse((20, 13, 25, 17), '#ffb0a0', bevel=False)  # cheeks
    p.px([(11, 12), (20, 12), (11, 13), (20, 13)], '#2a1d18')                    # eyes
    p.px([(15, 14), (16, 14)], '#ff7a8a')                                        # nose
    p.rect((14, 18, 17, 22), '#7cc04a')                                          # green snack in its paws
    p.rect((12, 19, 13, 21), '#f0c8a0', bevel=False); p.rect((18, 19, 19, 21), '#f0c8a0', bevel=False)
    return p.finish()


@pic
def tiger():
    p = Pic()
    p.ellipse((4, 4, 11, 11), '#f08a24'); p.ellipse((21, 4, 28, 11), '#f08a24')  # ears
    p.ellipse((6, 6, 9, 9), '#fbf1de', bevel=False); p.ellipse((23, 6, 26, 9), '#fbf1de', bevel=False)
    p.ellipse((4, 6, 28, 29), '#f08a24')                                         # big head
    for pts in (((15, 7), (15, 11)), ((17, 7), (17, 11)), ((12, 8), (13, 11)), ((20, 8), (19, 11)),
                ((5, 15), (9, 16)), ((5, 19), (9, 19)), ((27, 15), (23, 16)), ((27, 19), (23, 19))):
        p.line(list(pts), '#2a1d18', width=1)                                    # stripes
    p.ellipse((9, 17, 23, 28), '#fbf1de', bevel=False)                           # white muzzle
    p.px([(11, 14), (12, 14), (20, 14), (21, 14)], '#3a8a2a')                    # green eyes
    p.px([(11, 15), (12, 15), (20, 15), (21, 15)], '#2a1d18')
    p.rect((14, 18, 18, 19), '#d0505a', bevel=False)                             # nose
    p.line([(16, 20), (16, 22)], '#2a1d18'); p.line([(13, 23), (16, 22), (19, 23)], '#2a1d18')
    return p.finish()


@pic
def snake():
    p = Pic()
    p.layer(lambda d, c: d.arc((6, 14, 26, 29), 200, 520, fill=c, width=5), '#5ab43a')   # coil
    p.layer(lambda d, c: d.arc((10, 4, 22, 20), 90, 300, fill=c, width=5), '#5ab43a')    # neck
    p.ellipse((14, 2, 27, 11), '#6ac44a')                                        # head
    p.ellipse((17, 1, 21, 5), '#ffffff'); p.ellipse((22, 1, 26, 5), '#ffffff')   # eyes
    p.px([(19, 3), (24, 3)], '#2a1d18')
    p.line([(27, 8), (30, 8)], '#e0303a'); p.px([(31, 7), (31, 9)], '#e0303a')   # tongue
    for x, y in ((8, 23), (12, 27), (19, 27), (24, 22), (11, 13)):
        p.px([(x, y), (x + 1, y)], '#c8e85a')                                    # spots
    return p.finish()


def crown(p, x0, y0, w, col='#ffcf30'):
    p.poly([(x0, y0 + 5), (x0, y0 + 1), (x0 + w // 4, y0 + 3), (x0 + w // 2, y0), (x0 + 3 * w // 4, y0 + 3), (x0 + w, y0 + 1), (x0 + w, y0 + 5)], col)
    p.px([(x0 + w // 2, y0 + 3)], '#e0303a')
    p.px([(x0 + 2, y0 + 4), (x0 + w - 2, y0 + 4)], '#3f8fd8')


@pic
def king():
    img = strip_outline(library('kid'))

    def rule(x, y, c):
        h, s, v = hsv(c)
        if y > 13 and 0.5 < h < 0.72 and s > 0.35:
            return shade((214, 40, 48), 0.55 + v * 0.5)                          # blue shirt -> red robe
        return None
    p = Pic(recolor(img, rule))
    p.rect((9, 13, 22, 15), '#f6f2ea')                                           # fur collar
    p.px([(12, 14), (16, 14), (20, 14)], '#2a1d18')
    p.line([(26, 6), (26, 28)], '#e8b020', width=2)                              # sceptre
    p.ellipse((24, 3, 28, 7), '#e0303a')
    crown(p, 10, 0, 11)
    return p.finish()


@pic
def queen():
    img = strip_outline(library('girl'))

    def rule(x, y, c):
        h, s, v = hsv(c)
        if y > 15 and (h > 0.85 or h < 0.04) and s > 0.2 and v > 0.5:
            return shade((150, 60, 170), 0.6 + v * 0.45)                         # pink dress -> purple gown
        return None
    p = Pic(recolor(img, rule))
    p.poly([(9, 26), (22, 26), (25, 30), (6, 30)], '#9a3cb0')                    # long skirt
    p.rect((10, 22, 21, 23), '#ffcf30', bevel=False)                             # gold belt
    crown(p, 10, 0, 11)
    return p.finish()


@pic
def baby():
    p = Pic()
    p.ellipse((9, 18, 22, 29), '#ffffff')                                        # nappy / body
    p.ellipse((5, 18, 10, 23), '#f6c9a0'); p.ellipse((21, 18, 26, 23), '#f6c9a0')  # arms
    p.ellipse((10, 26, 15, 31), '#f6c9a0'); p.ellipse((17, 26, 22, 31), '#f6c9a0')  # legs
    p.ellipse((7, 3, 24, 20), '#f8d2ae')                                         # big head
    p.poly([(14, 4), (16, 0), (19, 4)], '#8a5a2e')                               # curl of hair
    p.px([(12, 11), (19, 11), (12, 12), (19, 12)], '#2a1d18')
    p.px([(10, 14), (21, 14)], '#ff9a9a')
    p.line([(14, 15), (15, 16), (16, 16), (17, 15)], '#c04050')
    p.rect((25, 14, 29, 23), '#e8f4ff'); p.rect((26, 11, 28, 13), '#f0a040')     # bottle
    p.rect((25, 18, 29, 23), '#fffbe8', bevel=False)
    return p.finish()


@pic
def garden():
    p = Pic()
    p.rect((0, 22, 31, 31), '#5aaa3a')                                           # grass
    p.ellipse((22, 1, 30, 9), '#ffd23a')                                         # sun
    for x in range(1, 31, 5):
        p.poly([(x, 22), (x, 13), (x + 1, 11), (x + 3, 13), (x + 3, 22)], '#c08a50')   # fence pickets
    p.rect((0, 15, 31, 16), '#a06a38')
    for x, col in ((4, '#e0303a'), (12, '#ffd23a'), (20, '#ff6fa0'), (27, '#e0303a')):
        p.line([(x, 21), (x, 26)], '#3f7a25')
        p.ellipse((x - 2, 17, x + 2, 21), col)                                   # flowers
    for x in (8, 16, 24):
        p.poly([(x - 1, 27), (x + 2, 27), (x, 31)], '#ff8a20')                   # carrots in the soil
        p.px([(x, 26), (x + 1, 25)], '#4f9a30')
    return p.finish()


@pic
def careful():
    p = Pic()
    p.poly([(16, 2), (30, 28), (2, 28)], '#ffcf30')                              # yellow warning sign
    p.poly([(16, 6), (27, 26), (5, 26)], '#2a1d18', bevel=False)
    p.poly([(16, 9), (25, 25), (7, 25)], '#ffcf30', bevel=False)
    p.rect((15, 12, 17, 20), '#2a1d18', bevel=False)                             # !
    p.rect((15, 22, 17, 23), '#2a1d18', bevel=False)
    return p.finish()


@pic
def lovely():
    img = strip_outline(library('cat'))

    def rule(x, y, c):
        h, s, v = hsv(c)
        if s > 0.3 and 0.03 < h < 0.15:
            return shade((250, 214, 160), 0.7 + v * 0.35)                        # orange -> cream
        return None
    p = Pic(recolor(img, rule))
    p.ellipse((11, 11, 14, 13), '#ff8aa8', bevel=False); p.ellipse((21, 11, 24, 13), '#ff8aa8', bevel=False)  # blush
    heart(p, 2, 3); heart(p, 26, 2, '#ff6f9a'); heart(p, 27, 20, '#ff4f7a')
    return p.finish()


def kid_scene(dx, extra):
    base = strip_outline(library('kid'))
    img = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    img.alpha_composite(base, (dx, 0))
    p = Pic(img)
    extra(p)
    return p.finish()


@pic
def fishing():
    def extra(p):
        p.rect((20, 25, 31, 31), '#4fa0e0')                                      # pond
        p.line([(22, 26), (25, 26)], '#bfe6ff'); p.line([(27, 29), (30, 29)], '#bfe6ff')
        p.line([(17, 17), (29, 2)], '#3f6fd0', width=2)                          # rod
        p.line([(30, 2), (30, 23)], '#f4f4f4')                                   # line
        p.ellipse((27, 22, 31, 25), '#e0303a')                                   # little red fish on the hook
        p.layer(lambda d, c: d.pieslice((5, 0, 22, 12), 180, 360, fill=c), '#ffd23a')   # sun hat
        p.rect((4, 5, 23, 6), '#ffd23a')
    return kid_scene(-4, extra)


@pic
def put():
    def extra(p):
        p.layer(lambda d, c: d.rounded_rectangle((19, 17, 30, 30), radius=3, fill=c), '#5aaa5a')   # bag
        p.layer(lambda d, c: d.arc((21, 12, 28, 21), 180, 360, fill=c, width=2), '#2f6a30')
        p.rect((23, 22, 26, 23), '#ffd23a')
        p.rect((17, 9, 23, 16), '#e0303a')                                       # book going in
        p.rect((18, 10, 22, 10), '#ffd0d0', bevel=False)
        p.line([(24, 9), (25, 12)], '#2a1d18'); p.px([(24, 12), (26, 11)], '#2a1d18')   # little arrow
    return kid_scene(-6, extra)


@pic
def animals():
    # four friends together: dog, cat, rabbit, bird at half size
    img = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    for name, (x, y) in (('rabbit', (8, 0)), ('bird', (17, 3)), ('dog', (0, 14)), ('cat', (15, 14))):
        small = library(name).resize((17, 17), Image.NEAREST)
        img.alpha_composite(small, (x, y))
    return img


# ---------- 雪地里的小画家 / 秋天 ----------
@pic
def duck():
    p = Pic()
    p.ellipse((5, 14, 26, 28), '#ffd23a')                                        # body
    p.poly([(5, 18), (1, 14), (6, 15)], '#ffd23a')                               # tail
    p.ellipse((15, 4, 27, 16), '#ffd23a')                                        # head
    p.ellipse((9, 17, 19, 24), '#f2b820', bevel=False)                           # wing
    p.rect((26, 10, 31, 12), '#ff8a20')                                          # bill
    p.px([(22, 8), (22, 9)], '#2a1d18')
    p.rect((11, 28, 13, 30), '#ff8a20'); p.rect((18, 28, 20, 30), '#ff8a20')     # feet
    return p.finish()


@pic
def bamboo_leaf():
    # three narrow leaves from one point, like a chick's footprint in the snow
    p = Pic()
    p.line([(16, 30), (16, 22)], '#5a8a30', width=2)
    for pts in ([(16, 22), (12, 14), (6, 3), (9, 13)], [(16, 22), (18, 12), (16, 1), (14, 12)], [(16, 22), (21, 14), (27, 4), (23, 15)]):
        p.poly(pts, '#5aaa3a')
    return p.finish()


@pic
def plum_flower():
    # five round petals, like a puppy's paw print
    p = Pic()
    for cx, cy in ((16, 7), (25, 13), (22, 24), (10, 24), (7, 13)):
        p.ellipse((cx - 6, cy - 6, cx + 6, cy + 6), '#ff6f9a')
    p.ellipse((12, 12, 20, 20), '#ffd23a')
    p.px([(16, 14), (14, 16), (18, 16)], '#c06a10')
    return p.finish()


@pic
def maple_leaf():
    p = Pic()
    p.poly([(16, 1), (19, 9), (26, 5), (24, 13), (31, 14), (25, 19), (27, 24), (19, 22), (17, 27),
            (15, 27), (13, 22), (5, 24), (7, 19), (1, 14), (8, 13), (6, 5), (13, 9)], '#e8502a')
    p.line([(16, 27), (16, 31)], '#8a3a1a', width=2)
    p.line([(16, 26), (16, 8)], '#b83a1a')
    p.line([(16, 18), (24, 12)], '#b83a1a'); p.line([(16, 18), (8, 12)], '#b83a1a')
    return p.finish()


@pic
def crescent():
    # a crescent moon, like a horse's hoof print
    p = Pic()
    p.layer(lambda d, c: (d.ellipse((3, 3, 29, 29), fill=c), d.ellipse((10, 0, 33, 26), fill=(0, 0, 0, 0))), '#ffd23a')
    return p.finish()


@pic
def geese():
    # wild geese flying south in a 人 shape
    p = Pic()
    for x, y in ((15, 4), (11, 9), (7, 14), (3, 19), (19, 9), (23, 14), (27, 19)):
        p.line([(x - 2, y + 1), (x, y), (x + 2, y + 1)], '#4a4a52', width=1)
        p.px([(x, y + 1)], '#4a4a52')
    p.px([(15, 3)], '#4a4a52')
    return p.finish()


# ---------- battle monsters (每日副本 / Boss) ----------
def face(p, ex1, ex2, ey, mouth_y, angry=False):
    p.rect((ex1, ey, ex1 + 2, ey + 2), '#ffffff', bevel=False); p.rect((ex2, ey, ex2 + 2, ey + 2), '#ffffff', bevel=False)
    p.px([(ex1 + 1, ey + 1), (ex2 + 1, ey + 1)], '#1d1a22')
    if angry:
        p.line([(ex1 - 1, ey - 2), (ex1 + 2, ey - 1)], '#1d1a22'); p.line([(ex2 + 3, ey - 2), (ex2, ey - 1)], '#1d1a22')
    p.line([((ex1 + ex2) // 2, mouth_y), ((ex1 + ex2) // 2 + 3, mouth_y)], '#1d1a22')


@pic
def mob_slime():
    p = Pic()
    p.layer(lambda d, c: d.rounded_rectangle((4, 9, 27, 29), radius=5, fill=c), '#5fd06a')
    p.layer(lambda d, c: d.rounded_rectangle((8, 13, 23, 25), radius=3, fill=c), '#8fe89a', bevel=False)
    p.px([(7, 11), (8, 11), (7, 12)], '#d8ffe0')
    face(p, 10, 18, 16, 22)
    return p.finish()


@pic
def mob_mushroom():
    p = Pic()
    p.rect((10, 16, 21, 27), '#f4e6c8')
    p.rect((9, 27, 13, 29), '#8a5a2e'); p.rect((18, 27, 22, 29), '#8a5a2e')
    p.layer(lambda d, c: d.pieslice((2, 2, 29, 26), 180, 360, fill=c), '#c84a9a')
    for box in ((6, 6, 9, 9), (14, 4, 17, 7), (21, 7, 24, 10)):
        p.ellipse(box, '#ffe0f4', bevel=False)
    face(p, 11, 17, 18, 24)
    return p.finish()


@pic
def mob_ghost():
    p = Pic()
    p.poly([(6, 12), (8, 5), (16, 2), (24, 5), (26, 12), (26, 29), (22, 26), (19, 29), (16, 26), (13, 29), (10, 26), (6, 29)], '#eef2ff')
    p.poly([(26, 14), (30, 18), (26, 20)], '#eef2ff')
    p.ellipse((10, 11, 14, 16), '#2a2a44', bevel=False); p.ellipse((18, 11, 22, 16), '#2a2a44', bevel=False)
    p.px([(11, 12), (19, 12)], '#ffffff')
    p.ellipse((14, 19, 18, 23), '#2a2a44', bevel=False)
    return p.finish()


@pic
def mob_bat():
    p = Pic()
    p.poly([(15, 12), (2, 6), (5, 12), (1, 15), (7, 17), (6, 22), (15, 18)], '#6a4ab0')
    p.poly([(17, 12), (30, 6), (27, 12), (31, 15), (25, 17), (26, 22), (17, 18)], '#6a4ab0')
    p.ellipse((10, 9, 22, 24), '#8a6ad0')
    p.poly([(11, 10), (12, 4), (15, 9)], '#8a6ad0'); p.poly([(21, 10), (20, 4), (17, 9)], '#8a6ad0')
    p.px([(13, 14), (14, 14), (18, 14), (19, 14)], '#ffd23a')
    p.px([(14, 19), (18, 19)], '#ffffff')
    return p.finish()


@pic
def mob_golem():
    p = Pic()
    p.rect((5, 13, 26, 27), '#8a8f98')                                           # body
    p.rect((3, 15, 7, 25), '#7a7f88'); p.rect((24, 15, 28, 25), '#7a7f88')       # arms
    p.rect((9, 3, 22, 13), '#9aa0aa')                                            # head
    p.rect((8, 27, 13, 30), '#6a6f78'); p.rect((18, 27, 23, 30), '#6a6f78')      # feet
    for x, y in ((11, 17), (19, 21), (14, 23), (8, 20)):
        p.px([(x, y), (x + 1, y)], '#5fd06a')                                    # moss
    p.rect((11, 7, 13, 8), '#5ee0ff', bevel=False); p.rect((18, 7, 20, 8), '#5ee0ff', bevel=False)   # glowing eyes
    p.line([(13, 11), (18, 11)], '#4a4f58')
    return p.finish()


@pic
def boss_slime_king():
    p = Pic()
    p.layer(lambda d, c: d.rounded_rectangle((1, 9, 30, 31), radius=6, fill=c), '#9a5ad8')
    p.layer(lambda d, c: d.rounded_rectangle((5, 13, 26, 27), radius=4, fill=c), '#b88ae8', bevel=False)
    p.px([(4, 11), (5, 11), (4, 12)], '#f0e0ff')
    p.poly([(7, 10), (7, 2), (11, 6), (16, 0), (21, 6), (25, 2), (25, 10)], '#ffcf30')      # crown
    p.px([(16, 5)], '#e0303a'); p.px([(10, 8), (22, 8)], '#3f8fd8')
    face(p, 9, 20, 16, 23, angry=True)
    return p.finish()


@pic
def boss_golem_king():
    # 石头巨人王 (math adventures): a mossy stone giant with a crown and glowing number runes
    p = Pic()
    p.rect((3, 14, 28, 28), '#7f858f')                                           # body
    p.rect((0, 15, 5, 27), '#6f747e'); p.rect((26, 15, 31, 27), '#6f747e')       # arms
    p.rect((8, 6, 23, 15), '#959ba6')                                            # head
    p.rect((6, 28, 12, 31), '#5f646e'); p.rect((19, 28, 25, 31), '#5f646e')     # feet
    p.poly([(8, 7), (8, 1), (11, 4), (15, 0), (19, 4), (23, 1), (23, 7)], '#ffcf30')   # crown
    p.px([(15, 3)], '#e0303a')
    for x, y in ((6, 17), (24, 22), (10, 25), (20, 16)):
        p.px([(x, y), (x + 1, y)], '#5fd06a')                                    # moss
    p.rect((10, 9, 13, 11), '#ff7a30', bevel=False); p.rect((18, 9, 21, 11), '#ff7a30', bevel=False)   # angry eyes
    p.line([(9, 8), (13, 9)], '#2a2a30'); p.line([(22, 8), (18, 9)], '#2a2a30')
    p.line([(12, 13), (19, 13)], '#3a3f48')
    p.line([(12, 19), (15, 19)], '#5ee0ff'); p.line([(13, 18), (13, 20)], '#5ee0ff')      # + rune
    p.line([(17, 22), (20, 22)], '#5ee0ff')                                               # - rune
    return p.finish()


@pic
def boss_ink_squid():
    # 墨水乌贼王 (Chinese adventures): an ink squid with a crown, holding a brush
    p = Pic()
    for x in (4, 9, 14, 19, 24):
        p.poly([(x, 20), (x + 4, 20), (x + 3, 30), (x + 1, 30)], '#3a3f6a')     # tentacles
    p.layer(lambda d, c: d.ellipse((3, 6, 28, 24), fill=c), '#4a5090')          # head
    p.layer(lambda d, c: d.ellipse((7, 10, 24, 21), fill=c), '#5e66b0', bevel=False)
    p.poly([(9, 8), (9, 2), (12, 5), (16, 1), (20, 5), (23, 2), (23, 8)], '#ffcf30')   # crown
    p.px([(16, 4)], '#e0303a')
    face(p, 10, 18, 13, 18, angry=True)
    p.line([(27, 12), (31, 4)], '#a0662a', width=2)                              # brush handle
    p.ellipse((25, 11, 29, 16), '#1d1a22', bevel=False)                          # brush tip of ink
    p.px([(6, 26), (26, 29), (2, 22)], '#1d1a22')                                 # ink drops
    return p.finish()


# ---------- The Hungry Giant / P41 letters / 3A "When did you start ...?" ----------
@pic
def giant():
    p = Pic()
    p.rect((9, 22, 14, 29), '#2f4f9a'); p.rect((17, 22, 22, 29), '#2f4f9a')      # striped trousers
    for y in (23, 25, 27):
        p.rect((9, y, 14, y), '#f4f4f4', bevel=False); p.rect((17, y, 22, y), '#f4f4f4', bevel=False)
    p.layer(lambda d, c: d.rounded_rectangle((4, 29, 14, 31), radius=1, fill=c), '#d6343a')   # big red shoes
    p.layer(lambda d, c: d.rounded_rectangle((17, 29, 27, 31), radius=1, fill=c), '#d6343a')
    p.layer(lambda d, c: d.rounded_rectangle((6, 12, 25, 24), radius=4, fill=c), '#2f62b0')   # blue coat
    p.rect((6, 21, 25, 22), '#e8b020', bevel=False)                               # belt
    p.ellipse((9, 2, 22, 14), '#e8a07a')                                          # head
    p.layer(lambda d, c: d.pieslice((8, 0, 23, 9), 180, 360, fill=c), '#e8e8ee')  # white hair
    p.poly([(9, 8), (22, 8), (21, 18), (16, 21), (10, 18)], '#f4f4f8')           # big white beard
    p.ellipse((14, 6, 18, 10), '#d8706a')                                         # nose
    p.line([(10, 4), (13, 5)], '#2a1d18'); p.line([(18, 5), (21, 4)], '#2a1d18')  # cross eyebrows
    p.px([(12, 6), (19, 6)], '#2a1d18')
    p.rect((13, 12, 18, 13), '#7a2020', bevel=False)                              # roaring mouth
    p.ellipse((1, 13, 7, 19), '#e8a07a'); p.ellipse((24, 13, 30, 19), '#e8a07a')  # fists
    return p.finish()


@pic
def club():
    p = Pic()
    p.line([(5, 29), (17, 15)], '#8a5a2e', width=4)                                # handle
    for a, b in (((20, 3), (20, 26)), ((8, 12), (31, 12)), ((11, 5), (29, 23)), ((11, 21), (29, 3))):
        p.line([a, b], '#c4c4cc', width=1)                                         # spikes
    p.ellipse((13, 5, 27, 19), '#7a3a20')                                         # knob
    p.px([(17, 8), (22, 9), (16, 14), (23, 15), (20, 12)], '#e8e8ee')
    return p.finish()


@pic
def butter():
    p = Pic()
    p.ellipse((2, 20, 29, 29), '#e8f0f8')                                         # plate
    p.poly([(7, 14), (21, 10), (27, 14), (27, 21), (13, 25), (7, 21)], '#ffd84a')
    p.poly([(7, 14), (21, 10), (27, 14), (13, 18)], '#fff09a')                    # top face
    p.line([(13, 18), (13, 25)], '#e0b420')
    return p.finish()


@pic
def honey():
    p = Pic()
    p.layer(lambda d, c: d.rounded_rectangle((6, 9, 25, 30), radius=4, fill=c), '#f0a018')   # jar of honey
    p.rect((8, 5, 23, 9), '#d6343a')                                              # lid
    p.rect((10, 15, 21, 23), '#fff6d8')                                           # label
    p.ellipse((13, 17, 18, 21), '#ffd23a')
    p.px([(15, 17), (16, 17), (14, 19), (17, 19)], '#2a1d18')
    p.poly([(8, 9), (12, 9), (11, 14), (9, 12)], '#ffc030')                       # drip
    return p.finish()


@pic
def beehive():
    p = Pic()
    p.rect((3, 28, 28, 31), '#8a8a92')                                            # stone
    for k, (y, w) in enumerate(((22, 12), (16, 11), (10, 9), (5, 6))):
        p.layer(lambda d, c, y=y, w=w: d.rounded_rectangle((16 - w, y, 15 + w, y + 6), radius=3, fill=c), '#f0b030' if k % 2 == 0 else '#e09a20')
    p.ellipse((13, 22, 18, 27), '#3a2a1a', bevel=False)                           # door
    for x, y in ((27, 6), (4, 9)):
        p.ellipse((x - 2, y - 1, x + 1, y + 2), '#ffd23a')
        p.px([(x - 1, y - 2), (x + 1, y - 2)], '#e8f4ff')
    return p.finish()


@pic
def people():
    img = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    for name, (x, y) in (('girl', (0, 6)), ('kid', (15, 6)), ('dad', (7, 1))):
        small = library(name).resize((19, 19), Image.NEAREST)
        img.alpha_composite(small, (x, y + 7))
    return img


@pic
def crawl():
    p = Pic()
    p.ellipse((9, 13, 24, 22), '#7fc0f0')                                         # body on all fours
    p.rect((10, 20, 12, 27), '#f6c9a0'); p.rect((21, 20, 23, 27), '#f6c9a0')     # arms / knees
    p.rect((8, 25, 13, 27), '#f6c9a0'); p.rect((20, 25, 25, 27), '#f6c9a0')
    p.ellipse((21, 8, 31, 18), '#f8d2ae')                                         # head
    p.poly([(25, 8), (27, 5), (28, 9)], '#8a5a2e')
    p.px([(28, 12)], '#2a1d18'); p.px([(29, 15)], '#ff9a9a')
    p.rect((0, 28, 31, 31), '#c8a070')                                            # floor
    return p.finish()


@pic
def walk():
    p = Pic()
    p.rect((0, 29, 31, 31), '#5aaa3a')
    p.line([(13, 21), (9, 28)], '#3f6fd0', width=3); p.line([(17, 21), (21, 28)], '#3f6fd0', width=3)   # legs mid-step
    p.rect((7, 27, 11, 29), '#e0303a'); p.rect((20, 27, 24, 29), '#e0303a')
    p.layer(lambda d, c: d.rounded_rectangle((10, 12, 20, 22), radius=3, fill=c), '#ffd23a')   # body
    p.line([(10, 14), (5, 10)], '#f6c9a0', width=2); p.line([(20, 14), (25, 10)], '#f6c9a0', width=2)   # arms up for balance
    p.ellipse((8, 1, 22, 14), '#f8d2ae')                                          # big head
    p.poly([(13, 2), (15, 0), (17, 2)], '#8a5a2e')
    p.px([(12, 7), (18, 7)], '#2a1d18')
    p.line([(13, 10), (15, 11), (17, 10)], '#c04050')
    return p.finish()


@pic
def tricycle():
    p = Pic()
    p.ellipse((14, 9, 31, 26), '#2a2a2a')                                         # big front wheel (ring)
    p.ellipse((17, 12, 28, 23), '#e8f0f8', bevel=False)
    p.line([(22, 12), (22, 23)], '#8a8a92'); p.line([(17, 17), (28, 17)], '#8a8a92')
    p.ellipse((1, 18, 11, 28), '#2a2a2a')                                         # small back wheel
    p.ellipse((3, 20, 9, 26), '#e8f0f8', bevel=False)
    p.line([(6, 23), (21, 13)], '#d6343a', width=3)                               # frame
    p.line([(22, 17), (19, 4)], '#d6343a', width=2)                               # fork up to the handlebar
    p.line([(15, 4), (22, 3)], '#2a2a2a', width=2)
    p.rect((4, 14, 11, 16), '#3f6fd0')                                            # seat
    p.line([(8, 16), (9, 21)], '#8a8a92', width=2)
    p.ellipse((20, 16, 24, 20), '#ffd23a')                                        # pedal hub
    return p.finish()


@pic
def school():
    p = Pic()
    p.rect((0, 29, 31, 31), '#5aaa3a')
    p.rect((3, 13, 28, 29), '#f2e6c8')                                            # building
    p.poly([(1, 14), (16, 5), (30, 14)], '#d6343a')                               # roof
    p.ellipse((13, 8, 18, 13), '#ffffff')                                         # clock
    p.px([(15, 9), (15, 10), (16, 10)], '#2a1d18')
    for x in (5, 21):
        p.rect((x, 17, x + 5, 21), '#7fc8f0')                                     # windows
    p.rect((13, 20, 18, 29), '#8a5a2e')                                           # door
    p.line([(26, 5), (26, 1)], '#5a5a5a'); p.rect((27, 1, 30, 3), '#e0303a')      # flag
    return p.finish()


@pic
def home():
    p = Pic()
    p.rect((0, 29, 31, 31), '#5aaa3a')
    p.rect((5, 15, 26, 29), '#e8d0a0')
    p.poly([(2, 16), (16, 4), (29, 16)], '#8a4a2a')
    p.rect((21, 5, 24, 11), '#8a8a92')                                            # chimney
    p.rect((13, 20, 18, 29), '#5a8ad0')
    p.rect((7, 18, 11, 22), '#ffe680'); p.rect((20, 18, 24, 22), '#ffe680')
    return p.finish()


@pic
def queen_bee():
    p = Pic(strip_outline(library('bee').copy()))
    crown(p, 10, 0, 11)
    return p.finish()


# ---------- 方块之夜 (english-mc): a block-world night on the farm and in the mine ----------
def zombie_body(p, skin='#7fae6a', shirt='#8a5a3a', pants='#5a4a8a', arms=True):
    # a friendly-looking generic zombie: grey-green skin, torn brown shirt, arms forward
    p.rect((10, 25, 14, 31), pants); p.rect((17, 25, 21, 31), pants)
    p.rect((9, 14, 22, 26), shirt)
    p.px([(10, 25), (13, 24), (19, 25)], '#%02x%02x%02x' % shade(hexc(shirt), 0.7)[:3])                   # torn hem
    if arms:
        p.rect((22, 15, 30, 18), skin); p.rect((1, 15, 9, 18), skin)                # arms reaching forward
    p.rect((9, 2, 22, 14), skin)
    p.rect((11, 6, 13, 8), '#1d1a22', bevel=False); p.rect((18, 6, 20, 8), '#1d1a22', bevel=False)
    p.px([(12, 7), (19, 7)], '#ff5a4a')
    p.rect((13, 10, 18, 11), '#3f5a32', bevel=False)
    p.px([(10, 3), (15, 3), (20, 4)], '#%02x%02x%02x' % shade(hexc(skin), 0.75)[:3])


@pic
def zombie():
    p = Pic()
    zombie_body(p)
    return p.finish()


@pic
def boss_zombie_king():
    # 僵尸王 (english-mc boss): a big zombie with a crown and a cape
    p = Pic()
    p.poly([(7, 13), (24, 13), (28, 31), (3, 31)], '#7a2a5a')                       # cape
    zombie_body(p, skin='#6f9e5a', shirt='#5a3a2a', pants='#3a3a6a')
    crown(p, 9, 0, 13)
    return p.finish()


@pic
def torch():
    p = Pic()
    p.rect((14, 13, 17, 30), '#8a5a2e')
    p.rect((13, 11, 18, 14), '#5a3a1e')
    p.layer(lambda d, c: d.polygon([(15, 0), (20, 6), (19, 11), (12, 11), (11, 6)], fill=c), '#ff9a2a')
    p.layer(lambda d, c: d.polygon([(15, 4), (18, 8), (17, 11), (14, 11), (13, 8)], fill=c), '#ffe25a', bevel=False)
    p.px([(9, 3), (22, 5), (21, 1)], '#ffd23a')                                     # sparks
    return p.finish()


@pic
def spider():
    p = Pic()
    for y, dy in ((12, -4), (16, -1), (20, 2), (24, 5)):
        p.line([(10, y), (5, y + dy), (2, y + dy + 4)], '#2a2228', width=2)
        p.line([(21, y), (26, y + dy), (29, y + dy + 4)], '#2a2228', width=2)
    p.ellipse((9, 11, 22, 28), '#3a3036')
    p.ellipse((11, 5, 20, 14), '#4a3e44')
    p.px([(12, 8), (13, 8), (18, 8), (19, 8), (14, 10), (17, 10)], '#ff3a3a')
    return p.finish()


@pic
def sun():
    p = Pic()
    for a in range(8):
        import math
        x, y = 16 + 13 * math.cos(a * math.pi / 4), 16 + 13 * math.sin(a * math.pi / 4)
        p.rect((round(x) - 2, round(y) - 2, round(x) + 1, round(y) + 1), '#ffb02a')
    p.ellipse((7, 7, 25, 25), '#ffd23a')
    p.ellipse((10, 10, 17, 15), '#fff0a0', bevel=False)
    return p.finish()


@pic
def sunset():
    # the sun going down behind a hill
    p = Pic()
    p.layer(lambda d, c: d.pieslice((4, 8, 28, 32), 180, 360, fill=c), '#ff8a3a')
    p.rect((4, 18, 27, 19), '#ffb05a', bevel=False)
    p.rect((0, 20, 31, 31), '#4a8a3a')
    p.layer(lambda d, c: d.ellipse((-8, 18, 14, 34), fill=c), '#5a9a44')
    p.px([(2, 6), (29, 9), (25, 3)], '#ffcf8a')
    return p.finish()


@pic
def diamond():
    p = Pic()
    p.poly([(6, 11), (11, 5), (21, 5), (26, 11), (16, 28)], '#5ee0e8')
    p.poly([(6, 11), (26, 11), (16, 28)], '#3ab8d0')
    p.poly([(11, 11), (21, 11), (16, 24)], '#8af0f4', bevel=False)
    p.px([(12, 7), (13, 7), (14, 6)], '#ffffff')
    return p.finish()


@pic
def horse_sleep():
    # the library horse lying down asleep, eyes closed, with a little "z z"
    img = strip_outline(library('horse').copy())
    lying = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    lying.alpha_composite(img.crop((0, 0, SIZE, 24)), (0, 8))       # cut the legs off: lying in the straw
    p = Pic(lying)
    p.rect((1, 28, 30, 31), '#e8c85a')                                # straw
    p.px([(4, 29), (9, 30), (15, 29), (22, 30), (27, 29)], '#c8a03a')
    p.line([(22, 3), (25, 3), (22, 6), (25, 6)], '#3f6fd0')
    p.line([(27, 0), (29, 0), (27, 2), (29, 2)], '#3f6fd0')
    return p.finish()

@pic
def pond():
    # a small pond with grass round it and ripples, for "in the water"
    p = Pic()
    p.layer(lambda d, c: d.ellipse((1, 9, 30, 29), fill=c), '#4a8a3a')
    p.layer(lambda d, c: d.ellipse((3, 11, 28, 27), fill=c), '#3a8ad8')
    p.layer(lambda d, c: d.ellipse((6, 13, 25, 24), fill=c), '#5aa6ec')
    for x, y, w in ((9, 16, 5), (17, 20, 6), (12, 22, 3)):
        p.rect((x, y, x + w, y), '#bfe2ff', bevel=False)
    p.px([(4, 9), (7, 7), (26, 8), (28, 10), (2, 13)], '#6aba4a')
    return p.finish()


# ---------- 钟楼修理师 (math-clock): a day's routine ----------
@pic
def bed():
    # a kid asleep in a wooden bed under a blue blanket, with a little "z z"
    p = Pic()
    p.rect((2, 12, 5, 28), '#8a5a2e')                                  # headboard
    p.rect((26, 18, 29, 28), '#8a5a2e')                                # footboard
    p.rect((5, 20, 26, 25), '#c8925a')                                 # frame
    p.rect((6, 15, 12, 19), '#f4f4f4')                                 # pillow
    p.ellipse((8, 11, 15, 18), '#f2c89a')                              # head
    p.rect((8, 11, 15, 13), '#5a3a22', bevel=False)                    # hair
    p.px([(10, 15), (13, 15)], '#3a2a20')                              # closed eyes
    p.rect((12, 16, 26, 21), '#3f7fd0')                                # blanket
    p.rect((12, 16, 26, 16), '#6aa0e8', bevel=False)
    p.line([(19, 3), (22, 3), (19, 6), (22, 6)], '#3f6fd0')
    p.line([(24, 0), (26, 0), (24, 2), (26, 2)], '#3f6fd0')
    return p.finish()


# ---------- 磨耳朵 MC story packs (2026-12-20) ----------
@pic
def cabin():
    # a little block house: plank walls, log corners, a stepped roof, a door and two glass windows
    p = Pic()
    p.rect((0, 29, 31, 31), '#5aaa3a')
    p.rect((4, 13, 27, 29), '#b8874a')
    for y in (16, 19, 22, 25, 28):
        p.rect((5, y, 26, y), '#9a6e3a', bevel=False)
    p.rect((3, 12, 5, 29), '#6b4a2a'); p.rect((26, 12, 28, 29), '#6b4a2a')
    p.rect((1, 9, 30, 12), '#5a3a22'); p.rect((5, 6, 26, 9), '#5a3a22'); p.rect((10, 3, 21, 6), '#5a3a22')
    p.rect((13, 20, 18, 29), '#7a5230'); p.px([(17, 25)], '#e8c050')
    for x0 in (7, 21):
        p.rect((x0, 15, x0 + 3, 18), '#bfe6f5')
    return p.finish()


def bucket_of(inside):
    p = Pic()
    p.line([(6, 13), (8, 5), (23, 5), (25, 13)], '#5a5f68', width=2)
    p.poly([(6, 13), (25, 13), (23, 29), (8, 29)], '#a8adb5')
    p.rect((8, 18, 23, 19), '#8a8f98', bevel=False)
    p.ellipse((5, 10, 26, 16), '#c8ccd2')
    p.ellipse((7, 11, 24, 15), inside, bevel=False)
    return p.finish()


@pic
def milk():
    return bucket_of('#ffffff')


@pic
def bucket():
    return bucket_of('#3a8ad8')


def canine(p, fur, light, tail, ears_tall=True):
    p.poly(tail, fur)
    p.ellipse((9, 13, 26, 24), fur)
    p.ellipse((9, 16, 15, 24), light, bevel=False)
    for x in (11, 15, 20, 23):
        p.rect((x, 22, x + 2, 29), '#%02x%02x%02x' % shade(hexc(fur), 0.55)[:3])
    p.ellipse((2, 8, 14, 19), fur)
    p.poly([(0, 14), (6, 12), (8, 18), (1, 17)], light)
    top = 2 if ears_tall else 4
    p.poly([(3, 10), (5, top), (8, 9)], fur); p.poly([(9, 9), (11, top), (13, 10)], fur)
    p.px([(5, top + 3), (11, top + 3)], '#3a2a22')
    p.px([(6, 12)], '#1d1a22'); p.px([(0, 15), (1, 15)], '#1d1a22')


@pic
def fox():
    p = Pic()
    canine(p, '#e8762a', '#f6efe4', [(23, 15), (30, 10), (31, 17), (26, 23)])
    p.poly([(28, 10), (31, 10), (31, 14)], '#f6efe4')                 # white tail tip
    return p.finish()


@pic
def wolf():
    p = Pic()
    canine(p, '#9a9ea6', '#dfe1e4', [(24, 15), (30, 19), (29, 25), (24, 20)], ears_tall=False)
    return p.finish()


@pic
def snowman():
    # two snowballs, a carved pumpkin head, stick arms
    p = Pic()
    p.line([(10, 16), (3, 10)], '#7a5230', width=1); p.line([(21, 16), (28, 10)], '#7a5230', width=1)
    p.ellipse((6, 19, 25, 31), '#f4f8fc')
    p.ellipse((9, 11, 22, 22), '#f4f8fc')
    p.rect((10, 2, 21, 12), '#e8892a')
    p.rect((15, 0, 16, 2), '#5a8a2a')
    p.rect((12, 5, 13, 6), '#5a2a10', bevel=False); p.rect((18, 5, 19, 6), '#5a2a10', bevel=False)
    p.rect((13, 9, 18, 9), '#5a2a10', bevel=False)
    p.px([(15, 15), (15, 18), (15, 24)], '#3a3a42')
    return p.finish()


@pic
def igloo():
    p = Pic()
    p.rect((0, 24, 31, 27), '#dfeef8')
    p.layer(lambda d, c: d.chord((3, 6, 28, 42), 180, 360, fill=c), '#f4f9fd')
    for y in (11, 16, 20):
        p.rect((5, y, 26, y), '#b8d4e8', bevel=False)
    for x, y0 in ((10, 7), (20, 7), (7, 12), (15, 12), (23, 12), (11, 17), (19, 17)):
        p.rect((x, y0, x, y0 + 3), '#b8d4e8', bevel=False)
    p.layer(lambda d, c: d.chord((11, 15, 20, 30), 180, 360, fill=c), '#2a3448', bevel=False)
    p.rect((11, 22, 20, 24), '#2a3448', bevel=False)
    return p.finish()


@pic
def boat():
    p = Pic()
    p.rect((0, 23, 31, 31), '#3a8ad8')
    for x, y in ((3, 27), (14, 29), (24, 26)):
        p.rect((x, y, x + 4, y), '#bfe2ff', bevel=False)
    p.poly([(2, 14), (29, 14), (25, 25), (6, 25)], '#9a6a3a')
    p.rect((4, 19, 27, 19), '#7a5230', bevel=False)
    p.rect((2, 13, 29, 15), '#c8925a')
    p.line([(20, 8), (27, 22)], '#7a5230', width=2)                          # an oar
    return p.finish()


@pic
def island():
    # a little sand island with a palm tree and a red X, in the sea
    p = Pic()
    p.ellipse((0, 15, 31, 31), '#3a8ad8')
    p.ellipse((5, 18, 27, 28), '#f2d58a')
    p.line([(15, 23), (14, 16), (16, 8)], '#8a5a2e', width=2)
    for pts in ([(16, 8), (6, 7), (10, 4)], [(16, 8), (26, 6), (22, 3)], [(16, 8), (8, 13), (10, 9)],
                [(16, 8), (25, 12), (23, 9)], [(16, 8), (14, 1), (18, 2)]):
        p.poly(pts, '#3aa04a')
    p.line([(20, 21), (23, 24)], '#e0303a', width=1); p.line([(23, 21), (20, 24)], '#e0303a', width=1)
    return p.finish()


def tower_at(p, x0, x1, y0, stone='#9a9aa2'):
    p.rect((x0, y0 + 4, x1, 31), stone)
    w = x1 - x0
    for k in range(0, w + 1, 4):
        p.rect((x0 + k, y0, min(x1, x0 + k + 2), y0 + 4), stone)
    for y in range(y0 + 8, 31, 4):
        p.rect((x0 + 1, y, x1 - 1, y), '#7a7a82', bevel=False)


@pic
def tower():
    p = Pic()
    tower_at(p, 9, 22, 2)
    p.layer(lambda d, c: d.chord((13, 11, 18, 17), 180, 360, fill=c), '#2a3448', bevel=False)
    p.rect((13, 14, 18, 19), '#2a3448', bevel=False)
    return p.finish()


@pic
def castle():
    p = Pic()
    tower_at(p, 9, 22, 12)
    tower_at(p, 0, 9, 5); tower_at(p, 22, 31, 5)
    p.layer(lambda d, c: d.chord((12, 20, 19, 28), 180, 360, fill=c), '#7a5230')
    p.rect((12, 24, 19, 31), '#7a5230')
    for x in (4, 26):
        p.line([(x, 5), (x, 0)], '#5a3a22', width=1)
        p.poly([(x + 1, 0), (x + 5, 1), (x + 1, 3)], '#e0303a')
        p.rect((x - 1, 13, x + 1, 16), '#2a3448', bevel=False)
    return p.finish()


@pic
def wheat_gold():
    # ripe wheat: tall golden stalks with heavy ears, on farmland
    p = Pic()
    p.rect((0, 28, 31, 31), '#6a4a2a')
    for x, top in ((5, 7), (11, 4), (17, 6), (23, 3), (28, 8)):
        p.line([(x, 28), (x, top + 8)], '#b89030', width=1)
        p.ellipse((x - 2, top, x + 2, top + 9), '#e8c050')
        p.px([(x - 1, top + 2), (x + 1, top + 4), (x - 1, top + 6)], '#c99a30')
    return p.finish()


@pic
def dragon():
    # a friendly little green dragon with orange wings and a yellow belly
    p = Pic()
    p.line([(11, 23), (4, 21), (2, 15)], '#3e9a3c', width=3)
    p.poly([(0, 14), (4, 12), (3, 17)], '#f0a040')
    p.poly([(14, 15), (9, 3), (21, 11)], '#f0a040')
    p.ellipse((9, 13, 24, 28), '#4cb04a')
    p.ellipse((14, 18, 23, 28), '#f2d86a', bevel=False)
    p.rect((11, 25, 14, 30), '#3e9a3c'); p.rect((19, 25, 22, 30), '#3e9a3c')
    p.ellipse((18, 5, 28, 16), '#4cb04a')
    p.ellipse((23, 9, 31, 16), '#4cb04a')
    p.poly([(20, 6), (19, 1), (22, 5)], '#f6efe4'); p.poly([(24, 6), (25, 1), (26, 6)], '#f6efe4')
    p.rect((22, 8, 23, 9), '#ffffff', bevel=False); p.px([(23, 9)], '#1d1a22')
    p.px([(30, 12)], '#1d3a1a')
    p.rect((25, 14, 29, 14), '#2a6a2a', bevel=False)                      # smile
    return p.finish()


@pic
def dragon_egg():
    p = Pic()
    p.rect((4, 27, 27, 30), '#7a7a82')
    p.ellipse((8, 3, 23, 29), '#7a3ac0')
    for box in ((11, 8, 14, 11), (17, 13, 20, 16), (12, 19, 15, 22), (18, 22, 20, 24)):
        p.ellipse(box, '#c08af0', bevel=False)
    p.px([(11, 6), (12, 5)], '#e8d0ff')
    return p.finish()


# ---------- 汉字工坊 (yuwen-u6): 小书包, 升国旗 ----------
@pic
def notebook():
    # 作业本: an exercise book with a label
    p = Pic()
    p.rect((6, 3, 26, 29), '#5aa0e0')
    p.rect((6, 3, 8, 29), '#3a7ac0', bevel=False)
    p.rect((11, 7, 23, 14), '#f8f4e8')
    for y in (9, 12):
        p.rect((13, y, 21, y), '#9a9aa2', bevel=False)
    p.rect((11, 20, 23, 25), '#f8f4e8')
    for x in (14, 17, 20):
        p.rect((x, 20, x, 25), '#e08a8a', bevel=False)
    return p.finish()


@pic
def sharpener():
    # 转笔刀: a little red sharpener with a pencil in it and a curl of shaving
    p = Pic()
    p.layer(lambda d, c: d.rounded_rectangle((12, 10, 28, 25), radius=3, fill=c), '#e0503a')
    p.rect((14, 12, 25, 18), '#c8ccd2')
    p.ellipse((15, 13, 19, 17), '#2a2a32', bevel=False)
    p.line([(2, 25), (14, 16)], '#f2c230', width=4)
    p.poly([(13, 14), (17, 15), (14, 18)], '#e9c79a')
    p.line([(4, 29), (7, 27), (9, 29), (11, 27)], '#c9844a', width=1)
    return p.finish()


@pic
def flag():
    # 五星红旗 on a flagpole: red field, one big star and four small stars in an arc (positions from the 30x20 grid)
    p = Pic()
    p.line([(3, 2), (3, 31)], '#c8ccd2', width=2)
    p.ellipse((2, 0, 5, 3), '#ffd23a')
    x0, y0, w, hgt = 5, 3, 27, 18
    p.rect((x0, y0, x0 + w - 1, y0 + hgt - 1), '#de2910')
    import math
    def star(cx, cy, r, rot=0.0):
        pts = []
        for k in range(10):
            a = -math.pi / 2 + rot + k * math.pi / 5
            rr = r if k % 2 == 0 else r * 0.42
            pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
        p.layer(lambda d, c: d.polygon(pts, fill=c), '#ffde00', bevel=False)
    gx, gy = w / 30, hgt / 20
    star(x0 + 5 * gx, y0 + 5 * gy, 3 * gx + 0.4)
    for sx, sy in ((10, 2), (12, 4), (12, 7), (10, 9)):
        p.px([(round(x0 + sx * gx), round(y0 + sy * gy))], '#ffde00')
    return p.finish()


@pic
def kid_back():
    # the boy seen from behind, with his schoolbag (前后左右: his left is the left of the picture)
    p = Pic()
    p.rect((12, 23, 14, 28), '#4a5a8a'); p.rect((17, 23, 19, 28), '#4a5a8a')      # legs
    p.rect((11, 28, 14, 30), '#e0503a'); p.rect((17, 28, 20, 30), '#e0503a')      # shoes
    p.layer(lambda d, c: d.rounded_rectangle((9, 13, 22, 24), radius=3, fill=c), '#3f9ae0')   # jumper
    p.rect((7, 15, 9, 21), '#3f9ae0'); p.rect((22, 15, 24, 21), '#3f9ae0')        # arms
    p.rect((7, 21, 9, 23), '#f6c9a0'); p.rect((22, 21, 24, 23), '#f6c9a0')        # hands
    p.layer(lambda d, c: d.rounded_rectangle((11, 13, 20, 22), radius=2, fill=c), '#f0902a')  # schoolbag
    p.rect((13, 17, 18, 20), '#ffc05a')
    p.rect((15, 17, 16, 18), '#8a4a1a', bevel=False)
    p.rect((7, 6, 8, 10), '#f6c9a0'); p.rect((23, 6, 24, 10), '#f6c9a0')          # ears
    p.rect((14, 11, 17, 13), '#f0b88c', bevel=False)                               # neck
    p.layer(lambda d, c: d.rounded_rectangle((8, 1, 23, 12), radius=5, fill=c), '#3a2a22')    # hair
    p.px([(15, 3), (16, 4), (15, 5)], '#5a4436')
    return p.finish()


@pic
def moon_boat():
    # 弯弯的月儿小小的船: a crescent moon as a boat, the boy sitting in it, two stars
    p = Pic()
    p.layer(lambda d, c: d.pieslice((2, 3, 29, 30), 0, 180, fill=c), '#ffd23f')
    hole = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
    ImageDraw.Draw(hole).ellipse((4, -3, 27, 21), fill=(255, 255, 255, 255))
    px, ph = p.img.load(), hole.load()
    for y in range(SIZE):
        for x in range(SIZE):
            if ph[x, y][3]:
                px[x, y] = (0, 0, 0, 0)
    p.px([(8, 23), (12, 26), (21, 26), (24, 22)], '#fff2b0')
    p.layer(lambda d, c: d.rounded_rectangle((12, 14, 19, 22), radius=2, fill=c), '#3f9ae0')
    p.ellipse((11, 6, 20, 15), '#f8d2ae')
    p.layer(lambda d, c: d.pieslice((10, 4, 21, 15), 180, 360, fill=c), '#3a2a22')
    p.px([(13, 11), (18, 11)], '#2a1d18'); p.px([(15, 13), (16, 13)], '#c04050')
    for cx, cy in ((5, 5), (27, 4)):
        p.px([(cx, cy), (cx - 1, cy), (cx + 1, cy), (cx, cy - 1), (cx, cy + 1)], '#ffe98a')
    return p.finish()


@pic
def hands():
    # 双手: two open hands
    p = Pic()
    for x0, flip in ((1, False), (17, True)):
        f = lambda x: x0 + (13 - x if flip else x)
        box = lambda a, b, c, d: (min(f(a), f(c)), b, max(f(a), f(c)), d)
        for k, top in ((0, 9), (3, 6), (6, 5), (9, 7)):
            p.layer(lambda d, c, k=k, top=top: d.rounded_rectangle(box(k + 1, top, k + 2, 17), radius=1, fill=c), '#f6c9a0')
        p.layer(lambda d, c: d.rounded_rectangle(box(1, 14, 11, 24), radius=2, fill=c), '#f6c9a0')
        p.poly([(f(11), 16), (f(13), 13), (f(13), 17), (f(10), 21)], '#f6c9a0')
        p.rect(box(3, 24, 9, 28), '#3f9ae0')
        p.line([(f(3), 18), (f(8), 19)], '#d89a70')
    return p.finish()


@pic
def brain():
    # 大脑: a friendly brain with a spark
    p = Pic()
    for box in ((3, 9, 16, 22), (15, 9, 28, 22), (7, 5, 18, 16), (14, 5, 25, 16), (6, 15, 16, 25), (15, 15, 25, 25)):
        p.ellipse(box, '#f29ab0')
    p.line([(15, 6), (16, 12), (15, 18), (16, 24)], '#c25f7c')
    for pts in ([(7, 13), (10, 12), (11, 15)], [(6, 19), (9, 18), (11, 20)], [(24, 13), (21, 12), (20, 15)], [(25, 19), (22, 18), (20, 20)], [(11, 8), (13, 10)], [(20, 8), (18, 10)]):
        p.line(pts, '#c25f7c')
    p.rect((14, 25, 17, 29), '#e07c96')
    p.poly([(27, 1), (24, 6), (27, 6), (25, 10), (31, 4), (28, 4), (30, 1)], '#ffd23a')
    return p.finish()


def main():
    names = sys.argv[1:] or [n for n in DRAW if not (ART / f'{n}.png').exists()]
    for n in names:
        DRAW[n]().save(ART / f'{n}.png')
        print('drew', n)


if __name__ == '__main__':
    main()
