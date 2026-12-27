#!/usr/bin/env python3
"""選手の絵を縮めて site/art/ に取り込み、選手名との対応 site/art.js を書く。Pillow が要る(pip install pillow)。

使い方: python3 tools/art.py <絵のフォルダー>
「膝上/HD/番号_選手名.png」(1024×1536、背景は透明)をすべて探す。前に取り込んだ選手は、同じ番号のまま絵だけを入れ替える。
001-b.webp: 膝上の絵 / 001-f.webp: 顔(膝上の絵から切り抜く)
"""
import json
import sys
from multiprocessing import Pool
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / 'site'
HEAD = '// 選手名(空白なし)と絵の番号。tools/art.py が書く\nconst ART = '


def convert(job):
    from PIL import Image
    src, no = job
    im = Image.open(src).convert('RGBA')
    if im.size != (1024, 1536):
        raise SystemExit(f'{src}: 大きさが 1024×1536 ではありません')
    top, s = im.getchannel('A').getbbox()[1], 420
    save = lambda x, k: x.save(SITE / 'art' / f'{no}-{k}.webp', quality=82, method=4)
    save(im.crop((120, 0, 904, 1536)).resize((490, 960), Image.LANCZOS), 'b')
    save(im.crop((282, top - 22, 282 + s, top - 22 + s)).resize((168, 168), Image.LANCZOS), 'f')


def main(folder):
    out = SITE / 'art.js'
    art = json.loads(out.read_text('utf-8')[len(HEAD):].rstrip().rstrip(';')) if out.exists() else {}
    files = sorted(Path(folder).glob('**/膝上/HD/*_*.png'))
    if not files:
        raise SystemExit('膝上/HD/番号_選手名.png が見つかりません')
    (SITE / 'art').mkdir(exist_ok=True)
    jobs = []
    for f in files:
        name = f.stem.split('_', 1)[1].replace(' ', '')
        art.setdefault(name, f'{max(map(int, art.values()), default=0) + 1:03d}')
        jobs.append((f, art[name]))
    with Pool() as pool:
        pool.map(convert, jobs)
    out.write_text(HEAD + json.dumps(art, ensure_ascii=False, indent=0) + ';\n', 'utf-8')
    print(f'{len(jobs)}人の絵を取り込みました(全部で{len(art)}人)')


if __name__ == '__main__':
    if len(sys.argv) != 2:
        raise SystemExit(__doc__)
    main(sys.argv[1])
