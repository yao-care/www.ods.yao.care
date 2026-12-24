/**
 * 找出每一頁真的用楷體／標題黑體顯示的字，給 scripts/gen-fonts.py 切子集用（讀 build 產物，本機跑）。
 *   PLAYWRIGHT=/mnt/yao-care/seo-ops/node_modules/playwright/index.js node scripts/collect-font-chars.mjs <dist 目錄> <輸出.json>
 */
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join } from 'node:path';

const { chromium } = (await import(process.env.PLAYWRIGHT)).default;
const [dist, out] = process.argv.slice(2);
const TYPE = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript' };
const server = createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]);
  if (p.endsWith('/')) p += 'index.html';
  try {
    const body = readFileSync(join(dist, p));
    r.writeHead(200, { 'content-type': TYPE[extname(p)] ?? 'application/octet-stream' }).end(body);
  } catch { r.writeHead(404).end(); }
}).listen(0, '127.0.0.1');
await new Promise((ok) => server.once('listening', ok));
const origin = `http://127.0.0.1:${server.address().port}`;
const pages = readdirSync(dist, { recursive: true }).filter((f) => f.endsWith('.html'))
  .filter((f) => !/http-equiv="refresh"/.test(readFileSync(join(dist, f), 'utf8')));

const b = await chromium.launch();
const page = await b.newPage();
await page.route('**/*', (r) => (r.request().url().startsWith(origin) && !/\.(webp|woff2|png)$/.test(r.request().url()) ? r.continue() : r.abort()));
const base = { kai: new Set(), head: new Set() };
const inner = { kai: new Map(), head: new Map() }; // 字 → 出現在幾頁
for (const f of pages) {
  await page.goto(`${origin}/${f}`, { waitUntil: 'load' });
  const got = await page.evaluate(() => {
    const o = { kai: '', head: '' };
    const w = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const el = w.currentNode.parentElement;
      if (/^(SCRIPT|STYLE|NOSCRIPT|TITLE)$/.test(el.tagName)) continue;
      const fam = getComputedStyle(el).fontFamily;
      if (fam.startsWith('"ODS Kai"')) o.kai += w.currentNode.data;
      if (fam.startsWith('"ODS Head"')) o.head += w.currentNode.data;
    }
    for (const el of document.querySelectorAll('[data-label], [data-kind]')) o.kai += (el.dataset.label ?? '') + (el.dataset.kind ?? '');
    return o;
  });
  const first = f === 'index.html' || f === 'cases/index.html';
  for (const k of ['kai', 'head']) for (const c of new Set(got[k])) {
    if (first) base[k].add(c);
    else inner[k].set(c, (inner[k].get(c) ?? 0) + 1);
  }
}
await b.close();
server.close();
const pack = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, [...v].filter((c) => c.trim()).sort().join('')]));
writeFileSync(out, JSON.stringify({ base: pack(base), inner: Object.fromEntries(Object.entries(inner).map(([k, m]) => [k, Object.fromEntries(m)])) }));
console.log(`楷體 ${base.kai.size}／內頁 ${inner.kai.size}，黑體 ${base.head.size}／內頁 ${inner.head.size}（${pages.length} 頁）`);
