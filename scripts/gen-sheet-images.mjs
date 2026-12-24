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
import { RECEIPT_FIELDS, RECEIPT_PAYEE_LINES } from '../src/data/receipt.js';
import { DIGIT_TABLE, UNIT_TABLE } from '../src/data/uppercase-number.js';
import { GRID } from '../src/data/postal.js';
import { PAGE, STYLES, sheetLines, noticeSheet } from '../src/data/sheet.js';
import { TEMPLATES } from './lib/blank-templates.mjs';

const { chromium } = (await import(process.env.PLAYWRIGHT)).default;
const OUT = 'public/img/sheets';
const TMP = process.env.TMPDIR ?? '/tmp';
mkdirSync(OUT, { recursive: true });
const only = process.argv.slice(2);
const draftOf = (key) => JSON.parse(readFileSync(`src/data/scenarios/${key}.json`, 'utf8')).draft;
const field = (key) => RECEIPT_FIELDS.find((f) => f.key === key);
// 其餘文別的空白範本：段名與簽名欄照 Word 檔（blank-templates.mjs、gov-format.mjs），縮圖 id 為 blank-<slug>。
const N = ['一', '二', '三'];
const signer = (l) => [`${l}：`, '國民身分證統一編號：', '聯絡地址：', '聯絡電話：', '簽名或蓋章：', ''];
const blankLines = (t) => {
  const body = [['subject', '主旨：'], ...t.sections.flatMap((x) => [['section_head', `${x.title}：`], ...x.items.map((_, i) => ['item', `${N[i]}、`])])];
  const small = (a) => a.map((x) => ['cc_to', x]);
  if (t.kind === 'brief') return [['archive_no', '檔　　號：'], ['retention', '保存年限：'], ['agency_title', '便簽'], ['subject', '於　　　　　　　　年　　月　　日'], ['subject', ''], ...N.map((n) => ['item', `${n}、`]), ['cc_to', ''], ['cc_to', '敬陳　○長']];
  if (t.kind === 'notice') return [['agency_title', '　'], ['subject', '一、寄件人：'], ['subject', '　　詳細地址：'], ['subject', '二、收件人：'], ['subject', '　　詳細地址：'], ['subject', ''], ...body.map(([k, x]) => [k === 'item' ? 'item' : 'subject', x])];
  const { senderLabel, receiverLabel } = t.labels ?? {};
  return [['agency_title', t.docType], ...(t.kind === 'citizen' ? [['receiver', '受文機關：']] : []), ...body, ['cc_to', ''],
    ...small(t.kind === 'citizen' ? signer('陳情（申請）人')
      : receiverLabel === '此致' ? ['此致', '　', '', ...signer(senderLabel)] : [...signer(senderLabel), ...signer(receiverLabel)]),
    ['cc_to', '中華民國　　年　　月　　日']];
};
const DONE = ['official-letter', 'meeting-notice', 'citizen-petition'];
const linesHtml = (rows) => rows.map(([k, x]) => `<p style="${css(k)};min-height:15pt">${esc(x)}</p>`).join('');
// 領據與對照表不是公文，欄位與換算取自網頁與 Word 共用的那兩份資料（receipt.js、uppercase-number.js）。
const receiptLines = [
  ['agency_title', '領　　據'], ['subject', ''],
  ['subject', `受領事由：${field('reason').example}`],
  ['subject', `實收數額：${field('amount').example}`],
  ['subject', `　　　　　（阿拉伯數字 NT$ ${field('amount').arabic}）`],
  ['subject', `機關名稱：${field('agency').example}`],
  ['subject', '受領人：'],
  ['subject', `　　姓名或名稱：${field('payee').exampleName}`],
  ...RECEIPT_PAYEE_LINES.slice(1).map((l) => ['subject', l]),
  ['subject', ''], ['subject', `開立日期：${field('date').example}`],
];
const digitTable = `<p style="${'font-size:20pt;line-height:36pt;text-align:center;margin:26pt 0 10pt'}">數字國字大寫對照表</p>
  <table class="d">${[0, 1, 2, 3, 4].map((i) => `<tr>${[DIGIT_TABLE[i], DIGIT_TABLE[i + 5]].map((d) => `<th>${d.arabic}</th><td>${d.upper}</td>`).join('')}</tr>`).join('')}</table>
  <table class="d u">${UNIT_TABLE.map((u) => `<tr><th>${u.arabic}</th><td>${u.upper}</td></tr>`).join('')}</table>`;
const jobs = [
  ...LISTED_CASES.map((c) => ({ id: c.slug, title: c.seoTitle, draft: draftOf(c.key), meeting: c.meeting })),
  ...CITIZEN_EXAMPLES.map((e) => ({ id: `citizen-${e.slug}`, title: e.seoTitle, draft: e.draft })),
  ...LISTED_PRIVATE_DOCS.filter((d) => !d.noDownload).map((d) => ({ id: `private-${d.slug}`, title: d.seoTitle, draft: draftOf(d.key) })),
  { id: 'receipt', title: '領據範例', alt: '填好的領據版面', html: () => receiptLines.map(([k, t]) => `<p style="${css(k)};margin-left:0;text-indent:0;min-height:20pt">${esc(t)}</p>`).join('') },
  { id: 'uppercase-table', title: '數字國字大寫對照表', alt: '數字國字大寫對照表的版面', label: '對照表', html: () => digitTable },
  // 本票不產圖：站上刻意不給可以直接簽的本票（private-docs.js 的 noDownload）。
  // 空白範本：只有欄位、沒有內容（首頁「下載 Word」那一段用）
  { id: 'blank-letter', title: '函空白範本', blank: true, draft: { document_family: 'official', doc_type: '函', subject: '', fields: {}, sections: [{ title: '說明', items: ['', ''] }, { title: '辦法', items: ['', ''] }] } },
  { id: 'blank-meeting', title: '開會通知單空白範本', blank: true, draft: { document_family: 'official', doc_type: '開會通知單', subject: '', fields: {}, sections: [] } },
  { id: 'blank-petition', title: '陳情書空白範本', blank: true, draft: { document_family: 'citizen', doc_type: '陳情書', subject: '', fields: {}, sections: [{ title: '事實與理由', items: ['', ''] }, { title: '請求事項', items: [''] }, { title: '附件', items: [''] }] } },
  ...TEMPLATES.filter((t) => !DONE.includes(t.slug)).map((t) => ({
    id: `blank-${t.slug}`, title: `${t.label}空白範本`, blank: true,
    ...(t.kind === 'official'
      ? { draft: { document_family: 'official', doc_type: t.docType, subject: '', fields: {}, sections: t.sections.map((x) => ({ ...x, items: x.items.slice(0, 2) })) } }
      : { html: () => linesHtml(blankLines(t)) }),
  })),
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
  .d{margin-bottom:14pt}.d th,.d td{height:46pt;border-color:#1a1a1a}.d th{width:18%;border:.8pt solid #1a1a1a;font-weight:400;font-size:18pt;text-align:center}.d td{width:32%;font-size:30pt}
  .u th,.u td{height:34pt;width:50%;font-size:18pt}
</style><div id="s"></div>`);
await page.evaluate(() => document.fonts.load('16px K'));
// 只重跑指定幾份時沿用既有清單，其餘圖不動。
const list = only.length ? JSON.parse(readFileSync('src/data/sheet-images.json', 'utf8')) : {};
for (const j of jobs) {
  const html = `<div id="k">${j.label ?? (j.blank ? '空白範本' : '範例')}</div>${j.html ? j.html() : j.draft.document_family === 'notice' ? notice(j) : official(j)}`;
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
  list[j.id] = { alt: j.alt ?? (j.blank ? `${j.title}的版面` : `${j.draft.doc_type}範例整頁版面：${j.title.split(/[：｜]/)[0]}`) };
  if (over > 2) console.log(`⚠️ ${j.id} 內容超過一頁 ${over}px，縮圖只截第一頁`);
}
await b.close();
writeFileSync('src/data/sheet-images.json', `${JSON.stringify(list, null, 2)}\n`);
console.log(`公文縮圖：${jobs.length} 份`);
