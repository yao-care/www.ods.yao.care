#!/usr/bin/env python3
"""產生自架字型子集 public/fonts/ods-{kai,mark,head}.woff2（產物進版控，CI 不跑）。

主檔只收首頁與 /cases/ 真的用到的字：公文版面（楷體）與 h1／h2 標題（黑體）。
之後新增的字若不在子集裡，會個別落回系統字型，不會缺字；改了標題或範例後重跑即可。

  python3 scripts/gen-fonts.py <TW-Kai.ttf> <NotoSansCJKtc-Black.otf> <html 檔 …>

內頁多用到的字另切 ods-{kai,head}-<n>.woff2，依「出現在幾頁」分檔、各帶 unicode-range，
瀏覽器只下載那一頁用得到的檔；@font-face 由本支寫進 global.css 的標記區。字表先用
scripts/collect-font-chars.mjs 從 build 產物量出來：

  python3 scripts/gen-fonts.py <TW-Kai.ttf> <NotoSansCJKtc-Black.otf> --inner <字表.json>

來源與授權：
- 楷體：數位發展部 CNS11643 全字庫正楷體 TW-Kai（SIL OFL 1.1）https://data.gov.tw/dataset/5961
- 黑體：Noto Sans CJK TC Black（SIL OFL 1.1）https://github.com/notofonts/noto-cjk
"""
import re
import subprocess
import sys
from html.parser import HTMLParser
from pathlib import Path

KAI = {'paper', 'kind', 'quote', 'digits', 'big', 'redact', 'tabs', 'mark', 'kai', 'specimen', 'wrong', 'index'}
VOID = {'img', 'br', 'hr', 'input', 'meta', 'link', 'source'}


class P(HTMLParser):
    def __init__(self):
        super().__init__()
        self.stack, self.kai, self.head = [], set(), set()

    def handle_starttag(self, tag, attrs):
        if tag in VOID:
            return
        cls = set((dict(attrs).get('class') or '').split())
        up = self.stack[-1] if self.stack else (False, False)
        self.stack.append((up[0] or bool(cls & KAI) or tag in ('h3', 'dt', 'blockquote'), up[1] or tag in ('h1', 'h2') or 'brand-copy' in cls or 'head' in cls))

    def handle_endtag(self, tag):
        if tag not in VOID and self.stack:
            self.stack.pop()

    def handle_data(self, d):
        if self.stack:
            k, h = self.stack[-1]
            if k:
                self.kai |= set(d)
            if h:
                self.head |= set(d)


kai_src, head_src, *pages = sys.argv[1:]


def subset(src, chars, out):
    subprocess.run([sys.executable, '-m', 'fontTools.subset', src, f'--text={"".join(sorted(chars))}', f'--output-file={out}',
                    '--flavor=woff2', '--layout-features=*', '--no-hinting', '--desubroutinize'], check=True)
    print(out, len(chars), '字', Path(out).stat().st_size // 1024, 'KB')


if pages[0] == '--inner':
    import json
    from fontTools.ttLib import TTFont
    data = json.loads(Path(pages[1]).read_text('utf-8'))['inner']
    # 每檔的下限頁數：常見字一檔、其餘越少見越後面
    CUTS = {'kai': (10, 4, 2, 1), 'head': (6, 1)}
    faces = []
    for name, src, family, weight in (('kai', kai_src, 'ODS Kai', ''), ('head', head_src, 'ODS Head', '\n  font-weight: 700 900;')):
        have = {chr(c) for c in TTFont(f'public/fonts/ods-{name}.woff2').getBestCmap()}
        full = {chr(c) for c in TTFont(src).getBestCmap()}
        left = {c: n for c, n in data[name].items() if c not in have and c in full}
        for i, low in enumerate(CUTS[name], 2):
            chars = {c for c, n in left.items() if n >= low}
            left = {c: n for c, n in left.items() if c not in chars}
            if not chars:
                continue
            out = f'ods-{name}-{i}.woff2'
            subset(src, chars, f'public/fonts/{out}')
            ranges = ', '.join(f'U+{ord(c):X}' for c in sorted(chars))
            faces.append(f"@font-face {{\n  font-family: '{family}';\n  src: url('/fonts/{out}') format('woff2');{weight}\n  font-display: swap;\n  unicode-range: {ranges};\n}}")
    css = Path('src/styles/global.css')
    text = css.read_text('utf-8')
    a, b = '/* 內頁字型：開始（gen-fonts.py 產生） */', '/* 內頁字型：結束 */'
    head, rest = text.split(a)
    css.write_text(head + a + '\n' + '\n'.join(faces) + '\n' + b + rest.split(b, 1)[1], 'utf-8')
    sys.exit()
p = P()
for page in pages:
    text = Path(page).read_text('utf-8')
    p.stack = []
    p.feed(re.sub(r'<(script|style)[\s\S]*?</\1>', '', text))
base = set('0123456789０１２３４５６７８９，。、：；「」（）○　一二三四五六七八九十')
for name, src, chars in (('kai', kai_src, p.kai | base), ('mark', kai_src, {'公'}), ('head', head_src, p.head | base)):
    chars = {c for c in chars if c.strip() or c in ' 　'}
    subset(src, chars, f'public/fonts/ods-{name}.woff2')
