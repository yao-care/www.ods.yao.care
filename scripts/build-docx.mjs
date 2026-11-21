/**
 * 把案例庫烘成可下載、可自行編輯的 Word 檔（build 前置步驟，輸出到 public/downloads/）。
 *
 * 版面來自官方規範原檔，見 lib/gov-format.mjs 與 fetch-gov-template.mjs 檔頭。
 * 案例內容來自 ods 應用的 export-demo --llm 產物，這裡只負責排版，不改任何一個字。
 *
 * 為什麼在 build 時產生而不是前端即時產：本站是純靜態站，公文全文本來就已經渲染進 HTML
 * （見 CaseDemo.astro 的漸進增強）。下載連結做成靜態檔，沒有 JavaScript 也能下載，
 * 也不必為了 zip 引前端相依。
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { docx, p } from './lib/docx.mjs';
import { PAGE, renderOfficial, citizenDocument, certifiedLetter, privateDocument, briefSign } from './lib/gov-format.mjs';
import { receiptForm, uppercaseSheet } from './lib/reference-docs.mjs';
import { CASES } from '../src/data/cases.js';
import { CITIZEN_EXAMPLES } from '../src/data/citizen-examples.js';
import { PRIVATE_DOCS } from '../src/data/private-docs.js';
import format from '../src/data/gov-format.json' with { type: 'json' };
import voucher from '../src/data/voucher-rule.json' with { type: 'json' };

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = join(ROOT, 'public', 'downloads');
// 八個案例的內容都是鄉公所在辦的事（本鄉、本所、里辦公處、鄉民），機關全銜就用同一類。
const AGENCY = '○○鄉公所';
const NOTE_STYLE = { fontSize: 10, lineHeight: 14 };

function write(relPath, buffer) {
  const target = join(OUT, relPath);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, buffer);
}

/** 每份檔案開頭都交代「這是範例、哪些欄位要自己填」，免得有人原封不動送出去。 */
const note = (lines) =>
  lines.map((line) => p(line, NOTE_STYLE)).join('') +
  p('　', NOTE_STYLE) +
  p('────────────────────────────────────────', NOTE_STYLE) +
  p('　', NOTE_STYLE);

const SOURCE_LINE = `版面依據：${format.source.name}（${format.source.promulgated}），數值取自該規範 ODT 原檔。`;

const CASE_NOTE = [
  '本檔為 www.ods.yao.care 的公文範例，可直接在 Word 修改後使用。',
  SOURCE_LINE,
  '機關全銜、地址、聯絡方式、發文日期與發文字號為待填欄位，請改成貴機關實際資料後再發文。',
  '內容為虛構案例，不代表法律意見。',
];

const CITIZEN_NOTE = [
  '本檔為 www.ods.yao.care 的民眾書件範例，可直接在 Word 修改後使用。',
  `版面沿用${format.source.name}的紙張、邊界、字級與縮排。`,
  '姓名、地址、電話與日期為待填欄位；內容為虛構案例，不代表法律意見。',
];

const PRIVATE_NOTE = [
  '本檔為 www.ods.yao.care 的民間書件範例，可直接在 Word 修改後使用。',
  '民間書件沒有法定強制格式；本檔只沿用政府文書格式參考規範的紙張、邊界與字級，讓下載檔看起來是一套。',
  '**機關另有制式表格時，以該機關的表格為準**——切結書、委託書多半各機關自訂，先去該機關網站看有沒有。',
  '姓名、身分證統一編號、地址、電話與日期為待填欄位；內容為虛構案例，不代表法律意見。',
  '和解書特別注意：民法第 737 條的和解會使所拋棄之權利消滅。傷勢或損害尚未確定時，',
  '請把拋棄範圍寫窄（例如「本件僅就車輛損害和解，人身損害之請求權不在本件範圍」），',
  '並考慮改由鄉鎮市區調解委員會調解（免費，調解書經法院核定有執行力）。',
];

// 便簽不引格式規範的點次：規範沒有它的樣式。手冊第 15 點第 1 款第 6 目把「箋函或便簽」列為其他公文
// （2026-11-21 對照 104 年 7 月版 PDF 更正；原本寫「手冊沒有這個文別」是錯的）。
const BRIEF_NOTE = [
  '本檔為 www.ods.yao.care 的便簽空白範本，可直接在 Word 修改後使用。',
  '《文書處理手冊》第 15 點把「箋函或便簽」列為其他公文，用在以個人或單位名義洽商或回復公務；機關裡也常把「案情簡單、不分段、以條列方式簽擬」的簽叫便簽。',
  '手冊的依據是簽的作法：簽稿併陳時如案情簡單可不分段、以條列式簽擬；一般存參或案情簡單之文件，得於原件文中空白處簽擬。',
  '檔號與保存年限的字級、行距沿用政府文書格式參考規範原檔；其餘結構取自機關實際在用的附件範例。',
  '貴機關文書單位另有便簽格式時，以那一份為準。',
];

const NOTICE_NOTE = [
  '本檔為存證信函「內文」，格式已依中華郵政「存證信函格式使用說明」設定：',
  '英數符號全形、字體大小 18、段落固定行高 34pt 靠左對齊、字元間距加寬 2.9pt。',
  '郵局用紙受「請依所提供之格式使用，變更樣式內容者，不予收寄」拘束，本站不重製用紙。',
  '請至中華郵政下載官方用紙，再把本檔內容複製貼上，文字就會落在格子內：',
  'https://www.post.gov.tw/post/internet/Download/index.jsp?ID=220301',
  '每格限書一字，一式三份；內容為虛構案例，不代表法律意見。',
];

const build = (title, notes, bodyXml) =>
  docx({ title, page: PAGE, body: note(notes) + bodyXml });

// path 是相對 public/downloads/ 的路徑，頁面自己接 BASE_URL。
// extras＝不是公文、但沿用同一套紙張的表單與對照表（領據、數字大寫對照表）。
// 刻意不併進 templates：那個陣列被 /templates/ 依文別分成三族群，領據與對照表都不是文書族群。
const manifest = { source: format.source, postalGuide: 'https://www.post.gov.tw/post/internet/Download/index.jsp?ID=220301', cases: {}, citizens: {}, private: {}, templates: [], extras: [] };

// ── 機關公文案例 ───────────────────────────────────────────────
for (const caseMeta of CASES) {
  const payload = JSON.parse(readFileSync(join(ROOT, 'src/data/scenarios', `${caseMeta.key}.json`), 'utf8'));
  const draft = payload.draft;
  const doc = {
    agency: AGENCY,
    docType: draft.doc_type,
    subject: draft.subject,
    sections: draft.sections,
    receiver: draft.fields?.receiver ?? '',
    unit: draft.unit,
    // 開會通知單的內容全在 fields（應用端自 2026-08-20 起直接產規範第八點的固定欄位）；
    // caseMeta.meeting 只留作重烘前舊資料的後備。
    fields: draft.fields ?? {},
    meeting: caseMeta.meeting,
  };
  const file = `cases/${caseMeta.slug}.docx`;
  write(file, build(caseMeta.seoTitle, CASE_NOTE, renderOfficial(doc)));
  manifest.cases[caseMeta.slug] = {
    path: file,
    filename: `${caseMeta.seoTitle}.docx`,
    docType: draft.doc_type,
  };
}

// ── 民眾書件與存證信函案例 ─────────────────────────────────────
for (const example of CITIZEN_EXAMPLES) {
  const draft = example.draft;
  const fields = draft.fields ?? {};
  const doc = {
    docType: draft.doc_type,
    subject: draft.subject,
    sections: draft.sections,
    sender: fields.sender ?? '',
    receiver: fields.receiver ?? '',
    senderAddress: fields.sender_address ?? '',
    receiverAddress: fields.receiver_address ?? '',
    deadline: fields.deadline ?? '',
  };
  const isNotice = example.family === 'notice';
  const file = `citizens/${example.slug}.docx`;
  write(file, build(
    example.seoTitle,
    isNotice ? NOTICE_NOTE : CITIZEN_NOTE,
    isNotice ? certifiedLetter(doc) : citizenDocument(doc),
  ));
  manifest.citizens[example.slug] = {
    path: file,
    filename: `${example.seoTitle.replace(/｜/g, '－')}.docx`,
    docType: draft.doc_type,
    family: example.family,
  };
}

// ── 民間書件案例 ───────────────────────────────────────────────
// 與機關案例同一個來源：內容取自 ods 應用 --llm 烘出來的真實產物，不是站上手寫的。
const PRIVATE_LABELS = {
  委託書: { senderLabel: '委託人', receiverLabel: '受託人' },
  授權書: { senderLabel: '授權人', receiverLabel: '被授權人' },
  切結書: { senderLabel: '立切結書人', receiverLabel: '此致' },
  聲明書: { senderLabel: '聲明人', receiverLabel: '此致' },
  和解書: { senderLabel: '甲方', receiverLabel: '乙方' },
  在職證明書: { senderLabel: '出具單位', receiverLabel: '受證明人' },
  服務證明書: { senderLabel: '出具單位', receiverLabel: '受證明人' },
  借據: { senderLabel: '立借據人（借用人）', receiverLabel: '貸與人' },
  本票: { senderLabel: '發票人', receiverLabel: null },
  // 股東會委託書是股東交給**公司**的（公司法第 177 條第 3 項：應於開會五日前送達公司），
  // 代理人寫在授權範圍裡，不是這張紙的相對人——所以是「此致」不是「受託人」。
  股東會委託書: { senderLabel: '委託人（股東）', receiverLabel: '此致' },
};
for (const meta of PRIVATE_DOCS) {
  // `noDownload` 的文別只出網頁、不出 Word（目前只有本票，理由寫在 private-docs.js 那一則）。
  // 跳在讀 scenario 之前：那份產物仍要留著，網頁與檢核照樣吃它。
  if (meta.noDownload) continue;
  const payload = JSON.parse(readFileSync(join(ROOT, 'src/data/scenarios', `${meta.key}.json`), 'utf8'));
  const draft = payload.draft;
  const fields = draft.fields ?? {};
  const doc = {
    docType: draft.doc_type,
    subject: draft.subject,
    sections: draft.sections,
    sender: fields.sender ?? '',
    receiver: fields.receiver ?? '',
    // 本票是固定欄位（票據法第 120 條第 1 項八款），值全在 fields 裡，
    // 不像其他民間書件放在 subject／sections。漏傳的話 Word 會印出一張空表格，
    // 而網頁是對的——這種「網頁對、Word 錯」正是 meeting.js 抽出來共用要避免的。
    fields,
    ...(PRIVATE_LABELS[draft.doc_type] ?? {}),
  };
  const file = `private/${meta.slug}.docx`;
  write(file, build(meta.seoTitle, PRIVATE_NOTE, privateDocument(doc)));
  manifest.private[meta.slug] = {
    path: file,
    filename: `${meta.seoTitle}.docx`,
    docType: draft.doc_type,
  };
}

// ── 空白範本 ───────────────────────────────────────────────────
const empty = (titles) => titles.map((title) => ({ title, items: ['', '', ''] }));
const TEMPLATES = [
  { slug: 'official-letter', docType: '函', label: '函', kind: 'official', sections: empty(['說明']),
    note: '對上級用「請鑒核」，對平行或下級用「請查照」，期望語寫在主旨句末。' },
  { slug: 'official-memo', docType: '書函', label: '書函', kind: 'official', sections: empty(['說明']),
    note: '規範第六點：書函比照函辦理，用於洽詢、答復或不需正式行文的案件。' },
  { slug: 'public-notice', docType: '公告', label: '公告', kind: 'official', sections: empty(['依據', '公告事項']),
    note: '公告沒有受文者，印信蓋於發文字號與公告內容之間右方，段名為主旨、依據、公告事項。' },
  { slug: 'meeting-notice', docType: '開會通知單', label: '開會通知單', kind: 'official', sections: [],
    note: '開會事由、時間、地點、主持人、聯絡人及電話是固定欄位，不要塞進主旨。' },
  { slug: 'internal-sign', docType: '簽', label: '簽', kind: 'official', sections: empty(['說明', '擬辦']),
    note: '簽是對內文書，段名為主旨、說明、擬辦，結尾用「簽請核示」或「簽請鑒核」。' },
  // 便簽在規範裡沒有樣式（手冊第 15 點只列名稱與用途），結構取自機關附件範例（見 gov-format.mjs 的 briefSign 檔頭）。
  { slug: 'brief-sign', docType: '便簽', label: '便簽', kind: 'brief', sections: [],
    note: '案情簡單時用的簽，不分段、直接條列，末行敬陳長官。手冊第 15 點列有「箋函或便簽」，版面規範沒有樣式，結構是各機關通用的。' },
  { slug: 'citizen-petition', docType: '陳情書', label: '陳情書', kind: 'citizen',
    sections: [{ title: '事實與理由', items: ['', ''] }, { title: '請求事項', items: [''] }, { title: '附件', items: [''] }],
    note: '民眾對機關的書件，段名為事實與理由、請求事項、附件。' },
  { slug: 'citizen-application', docType: '申請書', label: '申請書', kind: 'citizen',
    sections: [{ title: '申請事由', items: ['', ''] }, { title: '檢附文件', items: [''] }],
    note: '申請事由、依據與檢附文件分開寫，機關才不必來電補問。' },
  { slug: 'private-poa', docType: '委託書', label: '委託書', kind: 'private',
    labels: { senderLabel: '委託人', receiverLabel: '受託人' },
    sections: [{ title: '委託事由', items: [''] }, { title: '委託事項', items: ['', ''] }, { title: '委託期間', items: [''] }],
    note: '委託事項要具體到承辦看得懂能不能受理；結尾要有「如有虛偽不實，本人願負相關法律責任」。' },
  { slug: 'private-authorization', docType: '授權書', label: '授權書', kind: 'private',
    labels: { senderLabel: '授權人', receiverLabel: '被授權人' },
    sections: [{ title: '授權事由', items: [''] }, { title: '授權範圍', items: ['', ''] }, { title: '授權期間', items: [''] }],
    note: '授權範圍要寫清楚「不含什麼」，否則對方可以做的事會比你想的多。' },
  { slug: 'private-affidavit', docType: '切結書', label: '切結書', kind: 'private',
    labels: { senderLabel: '立切結書人', receiverLabel: '此致' },
    sections: [{ title: '切結事由', items: [''] }, { title: '切結事項', items: ['', ''] }],
    note: '「如有不實，願負法律責任」多數機關列為應記載字樣，缺了會被退件。機關多半有自己的制式切結書，有就用那一份。' },
  { slug: 'private-statement', docType: '聲明書', label: '聲明書', kind: 'private',
    labels: { senderLabel: '聲明人', receiverLabel: '此致' },
    sections: [{ title: '聲明事由', items: [''] }, { title: '聲明事項', items: ['', ''] }],
    note: '聲明的是自己知道的事實，不要把推測或他人的行為寫成既成事實。' },
  { slug: 'private-settlement', docType: '和解書', label: '和解書', kind: 'private',
    labels: { senderLabel: '甲方（立和解書人）', receiverLabel: '乙方（立和解書人）' },
    sections: [
      { title: '事故經過', items: ['', ''] },
      { title: '和解條件', items: ['', ''] },
      { title: '給付方式', items: [''] },
      { title: '拋棄範圍與保留事項', items: [''] },
    ],
    note: '「拋棄範圍與保留事項」不要只寫「拋棄其餘一切請求」——傷勢或損害未確定時，寫「本件僅就○○和解，其餘保留」。' },
  { slug: 'private-employment-cert', docType: '在職證明書', label: '在職證明書', kind: 'private',
    labels: { senderLabel: '出具單位', receiverLabel: '受證明人' },
    sections: [{ title: '證明事項', items: ['', ''] }, { title: '用途', items: [''] }],
    note: '寫到職日、現職職稱與部門，並明確寫「迄今仍在職中」。薪資要不要寫看用途。' },
  { slug: 'private-separation-cert', docType: '服務證明書', label: '離職證明書（服務證明書）', kind: 'private',
    labels: { senderLabel: '出具單位', receiverLabel: '受證明人' },
    sections: [{ title: '服務期間與職務', items: ['', ''] }, { title: '離職事由', items: [''] }],
    note: '離職事由要照實寫——要拿去請領失業給付時，那是就業保險法第 25 條第 4 項的法定必載事項。' },
  { slug: 'private-iou', docType: '借據', label: '借據', kind: 'private',
    labels: { senderLabel: '立借據人（借用人）', receiverLabel: '貸與人' },
    sections: [{ title: '借貸事實', items: ['', ''] }, { title: '返還期限與利息', items: [''] }],
    note: '一定要寫「業已交付並經借用人如數收訖」——消費借貸是要物契約，錢沒交付契約就不成立。利率上限週年 16%。' },
  { slug: 'certified-letter', docType: '存證信函', label: '存證信函內文', kind: 'notice',
    sections: [{ title: '事實經過', items: ['', ''] }, { title: '本人請求', items: [''] }],
    note: '格式已依中華郵政使用說明設定；用紙請至中華郵政官網下載，再把內文貼上。' },
];

for (const template of TEMPLATES) {
  const doc = {
    agency: AGENCY,
    docType: template.docType,
    subject: '',
    sections: template.sections,
    receiver: '',
    sender: '',
    senderAddress: '',
    receiverAddress: '',
    deadline: '',
  };
  const body =
    template.kind === 'official' ? renderOfficial(doc)
      : template.kind === 'brief' ? briefSign({ agency: '', items: ['', '', ''] })
        : template.kind === 'notice' ? certifiedLetter(doc)
          : template.kind === 'private' ? privateDocument({ ...doc, ...(template.labels ?? {}) })
            : citizenDocument(doc);
  const notes =
    template.kind === 'official' ? CASE_NOTE
      : template.kind === 'brief' ? BRIEF_NOTE
        : template.kind === 'notice' ? NOTICE_NOTE
          : template.kind === 'private' ? PRIVATE_NOTE
            : CITIZEN_NOTE;
  const file = `templates/${template.slug}.docx`;
  write(file, build(`${template.label}空白範本`, notes, body));
  manifest.templates.push({
    slug: template.slug,
    label: template.label,
    docType: template.docType,
    note: template.note,
    path: file,
    filename: `${template.label}空白範本.docx`,
  });
}

// ── 表單與對照表（不是公文，見 lib/reference-docs.mjs 檔頭的理由與量測） ────
const RECEIPT_NOTE = [
  '本檔為 www.ods.yao.care 的領據，可直接在 Word 修改後使用。',
  `欄位逐款對應${voucher._source.issuer}《${voucher._source.name}》（${voucher._source.edition}）第四點第一項(一)～(五)。`,
  '第(六)款「其他由各機關依其業務性質及實際需要增列之事項」由各機關自訂，本檔不預設。',
  '金額須用國字大寫（第十三點）；受領機關另有制式表格時，以該機關的表格為準。',
];
const SHEET_NOTE = [
  '本檔為 www.ods.yao.care 的數字國字大寫對照表，可直接在 Word 修改後使用。',
  `大寫規定取自${voucher._source.issuer}《${voucher._source.name}》第十三點。`,
  '換算結果由站上同一份程式產生（src/data/uppercase-number.js），網頁與本檔不會各算一套。',
];

const EXTRAS = [
  {
    slug: 'receipt-blank',
    label: '領據空白範本',
    file: 'receipt/receipt-blank.docx',
    page: 'receipt/',
    note: '五款必要記載事項都留成待填欄位，金額分大寫與阿拉伯數字兩行。',
    body: () => build('領據空白範本', RECEIPT_NOTE, receiptForm(false)),
  },
  {
    slug: 'receipt-example',
    label: '領據範例（填好的）',
    file: 'receipt/receipt-example.docx',
    page: 'receipt/',
    note: '以社區發展協會領補助款為例填好一份，照著改成自己的事由與金額。',
    body: () => build('領據範例', RECEIPT_NOTE, receiptForm(true)),
  },
  {
    slug: 'uppercase-table',
    label: '數字國字大寫對照表',
    file: 'numbers/uppercase-table.docx',
    page: 'numbers/',
    note: '0 到 9、位數、金額寫法與第十三點原文，列印出來放在手邊對照。',
    body: () => build('數字國字大寫對照表', SHEET_NOTE, uppercaseSheet(voucher)),
  },
];

for (const extra of EXTRAS) {
  write(extra.file, extra.body());
  manifest.extras.push({
    slug: extra.slug,
    label: extra.label,
    path: extra.file,
    filename: `${extra.label}.docx`,
    note: extra.note,
    page: extra.page,
  });
}

writeFileSync(join(ROOT, 'src/data/downloads.json'), `${JSON.stringify(manifest, null, 2)}\n`);

// 逐群都要列進來：原本漏了民間書件那一群，總數少報 13 檔而畫面上看不出來
// （「Word 產生完成：48 檔」實際上寫了 61 檔）。
const counts = [
  ['公文案例', Object.keys(manifest.cases).length],
  ['民眾書件', Object.keys(manifest.citizens).length],
  ['民間書件', Object.keys(manifest.private).length],
  ['空白範本', manifest.templates.length],
  ['表單與對照表', manifest.extras.length],
];
console.log(
  `Word 產生完成：${counts.reduce((n, [, c]) => n + c, 0)} 檔（${counts.map(([k, c]) => `${k} ${c}`).join('、')}）→ public/downloads/`,
);
