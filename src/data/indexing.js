/**
 * 收錄範圍的單一真實來源。astro.config.mjs（sitemap、轉址）與 BaseLayout（robots meta）
 * 都讀這一份，不要在別處另列清單。
 *
 * 2026-11-15 起改成「白名單」：只有 INDEXED_PATHS 裡的頁收錄並進 sitemap，其餘一律
 * `noindex, follow`、不進 sitemap，網址與站內連結照舊。挑選清單與理由見
 * docs/decisions/2026-11-15-index-scope.md（用戶拍板「原地收斂＋補強」，一次性，做完就停）。
 *
 * 前一版（2026-10-04）是黑名單：民間書件明細頁與 /wills/ 退出索引、三組相近頁合併。
 * 合併轉址（REDIRECTS）照舊保留。
 *
 * - noindex 的頁：`<meta name="googlebot" content="noindex, follow">`（2026-12-06 起只對 Google；
 *   Bing／Yahoo 照常收錄），不進 sitemap。
 *   robots.txt 絕不能擋這些路徑 —— Google 要爬得到才看得見 noindex。
 * - 合併：被併的網址在 GitHub Pages 上沒有伺服器端 301，改用 Astro `redirects` 產出的
 *   轉址頁（meta refresh 0 秒＋canonical 指向主頁＋noindex），也不進 sitemap。
 *
 * ⚠️ 新增頁面預設就是 noindex。要讓它收錄得改這份白名單，那是要用戶拍板的範圍變更，
 *    不是順手的事；重新開放的條件寫在 seo-ops playbooks/ods.yao.care.md 的 strategy 區塊。
 */
import { CASES } from './cases.js';
import { PRIVATE_DOCS } from './private-docs.js';

/** 收錄的頁（含頭尾斜線）。理由逐頁寫在 docs/decisions/2026-11-15-index-scope.md。 */
export const INDEXED_PATHS = new Set([
  '/',
  '/templates/',
  '/apply/',
  '/product/',
  '/about-content/',
  '/cases/',
  '/numbers/',
  '/receipt/',
  '/writing/',
  '/ai-official-document/',
  '/doc-types/',
  '/checks/',
  '/security/',
  '/citizens/which-route/',
  '/cases/meeting-notice/',
  '/cases/asset-disposal-sign/',
  '/cases/merit-award-sign/',
  '/cases/activity-plan-sign/',
]);

/** 被併掉的網址 → 主頁段落。 */
export const REDIRECTS = Object.fromEntries([
  ...CASES.filter((c) => c.mergedInto).map((c) => [`/cases/${c.slug}`, `/cases/${c.mergedInto}/#v-${c.slug}`]),
  ...PRIVATE_DOCS.filter((d) => d.mergedInto).map((d) => [
    `/private-documents/${d.slug}`,
    `/private-documents/${d.mergedInto}/#v-${d.slug}`,
  ]),
]);

const norm = (p) => (p.endsWith('/') ? p : `${p}/`);
export const isNoindex = (pathname) => !INDEXED_PATHS.has(norm(pathname));
/** sitemap 用：只列白名單；被轉址的網址不會在白名單裡。 */
export const inSitemap = (url) => INDEXED_PATHS.has(norm(new URL(url).pathname));
