#!/usr/bin/env python3
"""產生自架字型子集 public/fonts/ods-{kai,mark,head}.woff2（產物進版控，CI 不跑）。

只收首頁與 /cases/ 真的用到的字：公文版面（楷體）與 h1／h2 標題（黑體）。
之後新增的字若不在子集裡，會個別落回系統字型，不會缺字；改了標題或範例後重跑即可。

  python3 scripts/gen-fonts.py <TW-Kai.ttf> <NotoSansCJKtc-Black.otf> <html 檔或目錄 …>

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
p = P()
for page in pages:
    text = Path(page).read_text('utf-8')
    p.stack = []
    p.feed(re.sub(r'<(script|style)[\s\S]*?</\1>', '', text))
base = set('0123456789０１２３４５６７８９，。、：；「」（）○　一二三四五六七八九十')
for name, src, chars in (('kai', kai_src, p.kai | base), ('mark', kai_src, {'公'}), ('head', head_src, p.head | base)):
    chars = {c for c in chars if c.strip() or c in ' 　'}
    out = f'public/fonts/ods-{name}.woff2'
    subprocess.run([sys.executable, '-m', 'fontTools.subset', src, f'--text={"".join(sorted(chars))}', f'--output-file={out}',
                    '--flavor=woff2', '--layout-features=*', '--no-hinting', '--desubroutinize'], check=True)
    print(out, len(chars), '字', Path(out).stat().st_size // 1024, 'KB')
