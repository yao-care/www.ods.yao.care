/**
 * 作者與審稿人（2026-11-15 建好欄位，**目前刻意全部留空**）。
 *
 * 規矩：這裡只能填用戶本人提供、真實存在、同意具名的人。不得為了 E-E-A-T 捏造姓名、
 * 頭銜或證照 —— 那比沒有更糟。空值時頁面上什麼都不顯示（SiteFooter 的 Byline 與
 * BaseLayout 的 JSON-LD 都會略過），所以留空是安全的預設。
 *
 * PEOPLE 的欄位：
 *   name        姓名（必填）
 *   role        頭銜或職稱，例：「律師」「前○○市政府文書科科長」
 *   credential  可查證的資格，例：律師證書字號、所屬公會（選填）
 *   url         個人或事務所頁面（選填；有的話 JSON-LD 會帶上）
 *   sameAs      其他可查證的公開頁面網址陣列（選填）
 *
 * CREDITS：網址路徑（頭尾斜線）→ { author, reviewer, reviewedAt }，author／reviewer 填 PEOPLE 的鍵，
 * reviewedAt 填 YYYY-MM-DD（審稿實際完成的日期，不是 build 日期）。DEFAULT 套用到沒有單獨列的頁。
 */

/** @type {Record<string, {name: string, role?: string, credential?: string, url?: string, sameAs?: string[]}>} */
export const PEOPLE = {};

export const DEFAULT = { author: null, reviewer: null, reviewedAt: null };

/** @type {Record<string, {author?: string|null, reviewer?: string|null, reviewedAt?: string|null}>} */
export const CREDITS = {};

const norm = (p) => (p.endsWith('/') ? p : `${p}/`);

/** 回傳該頁的作者與審稿人（已展開成人物物件）；沒有就是 null。 */
export function creditsFor(pathname) {
  const c = { ...DEFAULT, ...(CREDITS[norm(pathname)] ?? {}) };
  const person = (key) => (key && PEOPLE[key]?.name ? PEOPLE[key] : null);
  const author = person(c.author);
  const reviewer = person(c.reviewer);
  return { author, reviewer, reviewedAt: reviewer ? c.reviewedAt || null : null };
}

/** JSON-LD 的 Person 節點。 */
export const personNode = (p) => ({
  '@type': 'Person',
  name: p.name,
  ...(p.role ? { jobTitle: p.role } : {}),
  ...(p.url ? { url: p.url } : {}),
  ...(p.sameAs?.length ? { sameAs: p.sameAs } : {}),
});
