/**
 * 產生範例的「整頁公文」縮圖：public/img/sheets/<slug>.webp（900 寬）與 <slug>-s.webp（420 寬），
 * 清單寫到 src/data/sheet-images.json。版面尺寸用 gov-format.json 的 pt 值，內容用站上既有範例。
 *
 * 與分享圖同一套路：本機產、產物進版控，CI 不跑（CI 沒有瀏覽器）。範例重烘後要重跑：
 *   PLAYWRIGHT=/mnt/yao-care/seo-ops/node_modules/playwright/index.js \
 *   KAI_TTF=<全字庫正楷體 TW-Kai.ttf> node scripts/gen-sheet-images.mjs [slug …]
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { LISTED_CASES } from '../src/data/cases.js';
import { CITIZEN_EXAMPLES } from '../src/data/citizen-examples.js';
import { LISTED_PRIVATE_DOCS } from '../src/data/private-docs.js';
import { GRID } from '../src/data/postal.js';
import { PAGE, STYLES, sheetLines, noticeSheet } from '../src/data/sheet.js';

const { chromium } = (await import(process.env.PLAYWRIGHT)).default;
const OUT = 'public/img/sheets';
const TMP = process.env.TMPDIR ?? '/tmp';
mkdirSync(OUT, { recursive: true });
const only = process.argv.slice(2);
const draftOf = (key) => JSON.parse(readFileSync(`src/data/scenarios/${key}.json`, 'utf8')).draft;
const CITIZEN = ['certified-letter', 'certified-letter-debt', 'petition-noise', 'subsidy-application'];
const PRIVATE = ['power-of-attorney-vehicle', 'affidavit-lost-document', 'separation-certificate', 'loan-iou'];
const jobs = [
  ...LISTED_CASES.map((c) => ({ id: c.slug, title: c.seoTitle, draft: draftOf(c.key), meeting: c.meeting })),
  ...CITIZEN_EXAMPLES.filter((e) => CITIZEN.includes(e.slug)).map((e) => ({ id: `citizen-${e.slug}`, title: e.seoTitle, draft: e.draft })),
  ...LISTED_PRIVATE_DOCS.filter((d) => PRIVATE.includes(d.slug)).map((d) => ({ id: `private-${d.slug}`, title: d.seoTitle, draft: draftOf(d.key) })),
  // 空白範本：只有欄位、沒有內容（首頁「下載 Word」那一段用）
  { id: 'blank-letter', title: '函空白範本', blank: true, draft: { document_family: 'official', doc_type: '函', subject: '', fields: {}, sections: [{ title: '說明', items: ['', ''] }, { title: '辦法', items: ['', ''] }] } },
  { id: 'blank-meeting', title: '開會通知單空白範本', blank: true, draft: { document_family: 'official', doc_type: '開會通知單', subject: '', fields: {}, sections: [] } },
  { id: 'blank-petition', title: '陳情書空白範本', blank: true, draft: { document_family: 'citizen', doc_type: '陳情書', subject: '', fields: {}, sections: [{ title: '事實與理由', items: ['', ''] }, { title: '請求事項', items: [''] }, { title: '附件', items: [''] }] } },
].filter((j) => !only.length || only.includes(j.id));

const esc = (t) => String(t ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;');
const css = (s) => {
  const v = STYLES[s] ?? {};
  // 檔號、保存年限依規範第四點置右上；其餘縮排照原檔。
  const right = s === 'archive_no' || s === 'retention';
  return [
    `font-size:${v.fontSize}pt`, `line-height:${Math.max(v.lineHeight ?? 15, v.fontSize * 1.25)}pt`,
    right ? 'margin-left:330pt' : `margin-left:${v.marginLeft ?? 0}pt`,
    s === 'seal' ? 'text-indent:0;margin-left:300pt;padding:34pt 0' : `text-indent:${right ? 0 : v.textIndent ?? 0}pt`,
    `margin-top:${v.marginTop ?? 0}pt`, v.align ? `text-align:${v.align}` : '', v.bold ? 'font-weight:700' : '',
  ].join(';');
};
const official = (j) => sheetLines(j.draft, j.meeting)
  .map((l) => `<p style="${css(l.s)}${l.gap ? ';margin-top:26pt' : ''}">${esc(l.label)}${esc(l.text)}</p>`).join('');
const notice = (j) => {
  const rows = [];
  const meta = noticeSheet(j.draft);
  for (const text of meta.paragraphs) {
    const ch = [...text];
    for (let i = 0; i < ch.length; i += GRID.columns) rows.push(ch.slice(i, i + GRID.columns));
  }
  // 一頁 20 格 × 10 行，縮圖只排第一頁。
  const page = Array.from({ length: GRID.rows }, (_, r) => rows[r] ?? []);
  return `<p style="font-size:22pt;text-align:center;line-height:40pt;letter-spacing:6pt">存證信函</p>
    <p style="font-size:12pt;line-height:22pt">寄件人　姓名：${esc(meta.sender)}</p><p style="font-size:12pt;line-height:22pt">　　　　詳細地址：</p>
    <p style="font-size:12pt;line-height:22pt">收件人　姓名：${esc(meta.receiver)}</p><p style="font-size:12pt;line-height:22pt;margin-bottom:12pt">　　　　詳細地址：</p>
    <table>${page.map((r) => `<tr>${Array.from({ length: GRID.columns }, (_, i) => `<td>${esc(r[i] ?? '')}</td>`).join('')}</tr>`).join('')}</table>`;
};

const b = await chromium.launch();
const page = await b.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 900 / 794 });
const font = readFileSync(process.env.KAI_TTF).toString('base64');
await page.setContent(`<style>@font-face{font-family:K;src:url(data:font/ttf;base64,${font})}
  *{box-sizing:border-box}body{margin:0;background:#fff;font-family:K;color:#1a1a1a}
  p{margin:0;text-align:justify;line-break:strict;white-space:pre-wrap}
  #s{width:595.3pt;height:841.89pt;padding:${PAGE.marginTopPt}pt ${PAGE.marginRightPt}pt ${PAGE.marginBottomPt}pt ${PAGE.marginLeftPt}pt;overflow:hidden;position:relative}
  #k{position:absolute;left:44pt;top:36pt;border:1.6pt solid #9e4a2c;color:#9e4a2c;font-size:15pt;line-height:1;padding:5pt 7pt;letter-spacing:3pt}
  table{border-collapse:collapse;width:100%}td{border:.8pt solid #b9705f;height:36pt;width:5%;padding:0;text-align:center;font-size:16pt;line-height:1}
</style><div id="s"></div>`);
await page.evaluate(() => document.fonts.load('16px K'));
const list = {};
for (const j of jobs) {
  const html = `<div id="k">${j.blank ? '空白範本' : '範例'}</div>${j.draft.document_family === 'notice' ? notice(j) : official(j)}`;
  const over = await page.evaluate((h) => { const s = document.getElementById('s'); s.innerHTML = h; return s.scrollHeight - s.clientHeight; }, html);
  await page.evaluate(() => document.fonts.ready);
  const png = join(TMP, `${j.id}.png`);
  await page.locator('#s').screenshot({ path: png });
  execFileSync('python3', ['-I', '-c', `
import sys
from PIL import Image
im=Image.open(sys.argv[1]).convert('RGB')
im.save(sys.argv[2]+'.webp',quality=72,method=6)
im.resize((420,round(im.height*420/im.width)),Image.LANCZOS).save(sys.argv[2]+'-s.webp',quality=74,method=6)`, png, join(OUT, j.id)]);
  list[j.id] = { alt: j.blank ? `${j.title}的版面` : `${j.draft.doc_type}範例整頁版面：${j.title.split(/[：｜]/)[0]}` };
  if (over > 2) console.log(`⚠️ ${j.id} 內容超過一頁 ${over}px，縮圖只截第一頁`);
}
await b.close();
if (!only.length) writeFileSync('src/data/sheet-images.json', `${JSON.stringify(list, null, 2)}\n`);
console.log(`公文縮圖：${jobs.length} 份`);
