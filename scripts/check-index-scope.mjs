// 收錄白名單的建置後守門（2026-11-15）。
//
// src/data/indexing.js 從黑名單改成白名單之後，打錯一個路徑不會有任何畫面異常：
// 那一頁會安靜地變成 noindex、從 sitemap 消失。這支在 build 之後比對 dist：
//   1. 白名單裡每個路徑在 dist 都有頁，且沒有 noindex
//   2. sitemap 的網址集合與白名單完全相等
// 用法：node scripts/check-index-scope.mjs [dist 目錄，預設 dist]
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { INDEXED_PATHS } from '../src/data/indexing.js';

const dist = process.argv[2] || 'dist';
const errs = [];

for (const p of INDEXED_PATHS) {
  const f = join(dist, p.replace(/^\/+/, ''), 'index.html');
  if (!existsSync(f)) { errs.push(`白名單路徑在 dist 找不到頁面：${p}`); continue; }
  const html = readFileSync(f, 'utf8');
  const metas = html.match(/<meta[^>]+name=["']?(?:robots|googlebot)["']?[^>]*>/gi) || [];
  if (metas.some((m) => /noindex/i.test(m))) errs.push(`白名單頁卻帶 noindex：${p}`);
}

const locs = new Set();
for (const f of readdirSync(dist).filter((n) => /^sitemap-\d+\.xml$/.test(n))) {
  const xml = readFileSync(join(dist, f), 'utf8');
  for (const m of xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)) locs.add(new URL(m[1]).pathname);
}
for (const p of locs) if (!INDEXED_PATHS.has(p)) errs.push(`sitemap 有白名單外的網址：${p}`);
for (const p of INDEXED_PATHS) if (!locs.has(p)) errs.push(`白名單頁不在 sitemap：${p}`);

if (errs.length) {
  console.error(`[index-scope] ✗ ${errs.length} 個問題\n` + errs.map((e) => `  ${e}`).join('\n'));
  process.exit(1);
}
console.log(`[index-scope] ✓ 白名單 ${INDEXED_PATHS.size} 頁皆存在、無 noindex，且與 sitemap 一致`);
