/**
 * 把一份範例草稿排成「公文版面」的欄位序列 —— 首頁主視覺（HTML）與範例庫縮圖
 * （scripts/gen-sheet-images.mjs）共用的單一來源。
 *
 * 欄位與先後照 src/data/gov-format.json 的 blocks[*].order（政府文書格式參考規範量出來的），
 * 與下載的 Word（scripts/lib/gov-format.mjs）同一個順序；字級、行距、縮排也取同一份 styles。
 * 內容全部取自站上既有範例，這裡不寫任何新句子。發文日期、字號、檔號一律留白或以○代替。
 *
 * 畫面上的人名與虛構縣市改以○代替（maskNames）：縮圖會單獨流傳，不留看起來像真人的全名。
 */
import format from './gov-format.json' with { type: 'json' };
import { meetingFields } from './meeting.js';

export const AGENCY = '○○鄉公所';
export const PAGE = format.page;
export const STYLES = format.styles;

const CN = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
const NAMES = ['陳美玲', '陳志宏', '林美玲', '張美玲', '陳建豪', '陳文彬', '林建良', '黃志偉', '何俊男', '王小明',
  '吳文彬', '李淑芬', '劉春美', '許文龍', '周雅婷', '鄭凱文', '蔡佩君君', '蔡佩君', '王雅雯', '李冠廷', '李承恩', '林淑芬', '林志明'];

/** 範例裡的虛構姓名只留姓氏，虛構縣市、村名、公司名與文號數字改○。 */
export function maskNames(text = '') {
  let out = String(text);
  for (const n of NAMES) out = out.replaceAll(n, `${n[0]}○○`);
  out = out.replaceAll('安和設計工作室', '○○工作室').replaceAll('晴天數位有限公司', '○○有限公司')
    .replaceAll('德昌實業股份有限公司', '○○股份有限公司').replaceAll('安和生活有限公司', '○○有限公司');
  return out.replaceAll('安和市', '○○市').replaceAll('三盛村', '○○村')
    .replace(/字第(\d+)號/g, (_, d) => `字第${'○'.repeat(d.length)}號`);
}

const line = (s, label, text = '', extra = {}) => ({ s, label, text: maskNames(text), ...extra });
const sectionLines = (title, items, head = 'section_head') => [
  line(head, `${title}：`),
  ...items.map((t, i) => line('item', `${CN[i]}、`, t)),
];

/** 函、書函、公告、簽、開會通知單。 */
function official(draft, meeting) {
  const type = draft.doc_type;
  const block = Object.values(format.blocks).find((b) => b.docTypes.includes(type)) ?? format.blocks.letter;
  const f = draft.fields ?? {};
  const sections = draft.sections ?? [];
  const field = (label) => {
    const row = meetingFields(draft, meeting ?? {}).find((r) => r.label === label);
    return row?.items ? row.items.join('') : (row?.value ?? '');
  };
  const map = {
    archive_no: () => [line('archive_no', '檔　　號：')],
    retention: () => [line('retention', '保存年限：')],
    agency_title: () => [line('agency_title', '', `${AGENCY}　${type}`)],
    sign_title: () => [line('sign_title', '', `簽　　於${AGENCY}`)],
    agency_address: () => [line('agency_address', '地址：')],
    contact: () => [line('contact', '聯絡方式：')],
    receiver: () => [line('receiver', '受文者：', f.receiver ?? '')],
    issue_date: () => [line('issue_date', '發文日期：', '中華民國　　年　　月　　日')],
    issue_no: () => [line('issue_no', '發文字號：', '○○字第○○○○○○○○○○號')],
    speed: () => [line('speed', '速別：', '普通件')],
    classification: () => [line('classification', '密等及解密條件或保密期限：')],
    attachment: () => [line('attachment', '附件：')],
    seal: () => [line('seal', '', '（印信位置）')],
    subject: () => [line('subject', '主旨：', draft.subject)],
    sections: () => sections.flatMap((s) => sectionLines(s.title, s.items)),
    basis: () => (sections[0] ? sectionLines('依據', sections[0].items, 'basis_head') : []),
    items: () => {
      const rest = sections.slice(1).flatMap((s) => s.items);
      return rest.length ? sectionLines('公告事項', rest, 'items_head') : [];
    },
    meeting_topic: () => [line('meeting_topic', '開會事由：', field('開會事由'))],
    meeting_time: () => [line('meeting_time', '開會時間：', field('開會時間'))],
    meeting_place: () => [line('meeting_place', '開會地點：', field('開會地點'))],
    meeting_chair: () => [line('meeting_chair', '主持人：', field('主持人'))],
    meeting_contact: () => [line('meeting_contact', '聯絡人及電話：', field('聯絡人及電話'))],
    attendees: () => [line('attendees', '出席者：', field('出席者'))],
    observers: () => [line('observers', '列席者：', field('列席者'))],
    remarks: () => [line('remarks', '備註：', field('備註'))],
    copy_to: () => [line('copy_to', '正本：', f.receiver ?? '')],
    cc_to: () => [line('cc_to', '副本：')],
    stamp: () => [line('stamp', '', '（條戳）')],
    signature: () => [line('signature', '', type === '簽' ? '職　○　○　○　　謹簽' : '（首長職銜）　○　○　○')],
  };
  return block.order.flatMap((k) => map[k]?.() ?? []);
}

/** 民眾書件與民間書件：沒有檔號、字號與印信。 */
function personal(draft) {
  const f = draft.fields ?? {};
  const citizen = draft.document_family === 'citizen';
  return [
    line('agency_title', '', draft.doc_type),
    ...(citizen ? [line('receiver', '受文機關：', f.receiver)] : []),
    line('subject', '主旨：', draft.subject),
    ...(draft.sections ?? []).flatMap((s) => sectionLines(s.title, s.items)),
    line('cc_to', citizen ? '陳情（申請）人：' : '立書人：', f.sender, { gap: true }),
    line('cc_to', '簽名或蓋章：'),
    line('cc_to', '', '中華民國　　年　　月　　日'),
  ];
}

export const toFullWidth = (t) =>
  String(t).replace(/[ -~]/g, (c) => (c === ' ' ? '　' : String.fromCharCode(c.charCodeAt(0) + 0xfee0)));

/** 存證信函：郵局用紙每格一字，所以只給逐段的全形文字，格線由版面畫。 */
export function noticeSheet(draft) {
  const f = draft.fields ?? {};
  const paragraphs = [
    `主旨：${draft.subject}`,
    ...(draft.sections ?? []).flatMap((s) => [`${s.title}：`, ...s.items.map((t, i) => `${CN[i]}、${t}`)]),
  ].map((t) => toFullWidth(maskNames(t)));
  return { sender: maskNames(f.sender), receiver: maskNames(f.receiver), paragraphs };
}

export function sheetLines(draft, meeting) {
  return draft.document_family === 'official' || !draft.document_family ? official(draft, meeting) : personal(draft);
}

/** 空白範本縮圖的 id（scripts/gen-sheet-images.mjs）；t 是 downloads.json 的 templates 項目。 */
const BLANK_ALIAS = { 'official-letter': 'blank-letter', 'meeting-notice': 'blank-meeting', 'citizen-petition': 'blank-petition' };
export const blankSheetId = (t) => BLANK_ALIAS[t.slug] ?? `blank-${t.slug}`;
