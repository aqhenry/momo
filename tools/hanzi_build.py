"""Stroke skeletons for reading a child's handwriting (js/hanzi-read.js) -> js/hanzi-strokes.json

    python3 tools/hanzi_build.py

Every character a first-grader may write (写字表 and the simpler 识字表 characters of 统编 一上), look-alikes that are easy
to write instead (土/士, 天/夫, 刀/力 …), and every character of the levels' `stroke` and `writeWord` items. The
skeletons are the stroke medians of hanzi-writer-data (Make Me a Hanzi), the source the app's 田字格 already uses.
Raw files are cached in .cache/hanzi/ (or taken from vendor/hanzi/); the output keeps a few points per stroke in a
0..100 box, y down, strokes in writing order. Characters `writeWord` items use are also copied to vendor/hanzi/ (the
stroke-order demo needs them).
"""
import json
import pathlib
import re
import urllib.parse
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
CACHE = ROOT / '.cache' / 'hanzi'
VENDOR = ROOT / 'vendor' / 'hanzi'
URL = 'https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0.1/{}.json'

WRITE = ('一二三上口耳目手日火田禾六七八十九王午下个去了子大人可叶东西竹马牙用几四小鸟是天女开关先云雨虫山水力男土木心'
         '尺本刀不少中五风立正工厂门卫月儿头里见在我左右和也又才爸妈比巴长公只多办石出来半你有牛羊爪白')
KNOWN = ('地他足站坐川路学校班级姓名哥弟画花桌纸读书打棋积鱼鸭字词句星期语文写会雪对歌清绿桃红明尖尘从众双林森条金'
         '包作业笔宝贝课早升国旗们声起么向老师医院生船弯两看闪影前常黑狗它好朋友件做到能爷奶姐妹尾谁短把伞兔最喝处找'
         '着许法放进高点数彩空问回答方久更元拼音草家青春秋冬飞气车电光自己千百万')
ALIKE = '士干于千末未夫太犬井广严人入八己已巳由甲申旦白自贝见风凤几九丸力刀刃万方木本术米禾王玉主生牛午年毛手乎子了孑土工上止正'\
        '亚立位产闭问间们用甩月目日曰口回田男女安文又叉友反厂后斤斥儿元无关天开并升弄卫卩节也他牙邪身心必小少水永氺尺尸户五互'\
        '不下卞否中申冲虫雨两丙山出击尽买头斗兴当'


def level_chars():
    write, trace = set(), set()
    for f in (ROOT / 'levels').glob('*/level.json'):
        text = f.read_text()
        trace |= set(re.findall(r'"stroke:(.):\d', text))            # pictures of a character with a red stroke (js/pics.js)
        for stage in json.loads(text).get('stages', []):
            for it in stage['items']:
                if it['type'] == 'writeWord':
                    write |= set(it['word'])
                elif it['type'] == 'stroke':
                    trace.add(it['char'])
    return write, trace


def raw(ch):
    for folder in (VENDOR, CACHE):
        p = folder / f'{ch}.json'
        if p.exists():
            return json.loads(p.read_text())
    CACHE.mkdir(parents=True, exist_ok=True)
    data = urllib.request.urlopen(URL.format(urllib.parse.quote(ch)), timeout=30).read()
    (CACHE / f'{ch}.json').write_bytes(data)
    return json.loads(data)


def simplify(pts, eps):
    """Ramer–Douglas–Peucker: keep the corners, drop points on nearly straight runs."""
    if len(pts) < 3:
        return pts
    (ax, ay), (bx, by) = pts[0], pts[-1]
    L = ((bx - ax) ** 2 + (by - ay) ** 2) ** .5 or 1
    far, at = 0, 0
    for i, (x, y) in enumerate(pts[1:-1], 1):
        d = abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / L
        if d > far:
            far, at = d, i
    if far <= eps:
        return [pts[0], pts[-1]]
    return simplify(pts[:at + 1], eps)[:-1] + simplify(pts[at:], eps)


def main():
    write, trace = level_chars()
    chars = [c for c in dict.fromkeys(WRITE + KNOWN + ALIKE + ''.join(sorted(write | trace))) if c.strip()]
    out = {}
    for ch in chars:
        try:
            medians = raw(ch)['medians']
        except Exception as e:
            print('skipped', ch, e)
            continue
        if len(medians) > 13 and ch not in write | trace:
            continue
        # the data's box is 1024 units with y up and the baseline at 900 - y
        strokes = [simplify([(x / 10.24, (900 - y) / 10.24) for x, y in m], .8) for m in medians]
        out[ch] = [[round(v) for p in s for v in p] for s in strokes]
    for ch in sorted(write | trace):
        if not (VENDOR / f'{ch}.json').exists():
            (VENDOR / f'{ch}.json').write_text(json.dumps(raw(ch), ensure_ascii=False, separators=(',', ':')))
            print('vendor/hanzi:', ch)
    path = ROOT / 'js' / 'hanzi-strokes.json'
    path.write_text('{\n' + ',\n'.join(f'"{c}":{json.dumps(s, separators=(",", ":"))}' for c, s in out.items()) + '\n}\n')
    print(f'{len(out)} characters, {path.stat().st_size / 1024:.0f} KB')


if __name__ == '__main__':
    main()
