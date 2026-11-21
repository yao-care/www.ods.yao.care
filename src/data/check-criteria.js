/**
 * /checks/ 每條檢核「怎麼判」的白話說明（2026-11-21）。
 *
 * 為什麼有這份：/checks/ 原本只列條目名稱與等級，讀的人看不出「主旨長度」是多長、
 * 「金額格式」要的是什麼寫法。判準是應用端寫死在程式裡的，本站拿不到，
 * 只能照 `/mnt/yao-care/ods.yao.care/src/lib/validator.js` 與 `document-profiles.js`
 * 的實作逐條轉寫 —— **改了應用端的判準，這裡要一起改**。
 * 頁面只顯示產物（scenarios/*.json）裡實際存在的 id，條目被拿掉時這裡多出來的不會出現。
 */
export const CHECK_CRITERIA = {
  subject_present: '主旨欄空白。',
  subject_single_paragraph: '主旨裡有換行，或以「一、」這類序號起頭分項。',
  subject_length: '主旨超過 120 字。',
  subject_expectation:
    '主旨裡找不到「請」或「希」接查照、鑒核、核示、備查、照辦、辦理見復這類期望語。中間可以夾受文者或期限，'
    + '例如「請於114年5月30日前查照辦理」算有。',
  subject_period: '主旨最後一個字不是句號。',
  subject_no_section_name: '主旨以「說明」「辦法」「擬辦」這幾個段名開頭。',
  doc_type_valid: '文別不是函、簽、書函、公告、開會通知單其中之一。',
  classification_valid: '密等不是普通、密、機密、極機密其中之一。',
  section_titles_valid:
    '段名不是這個文別該用的。簽只有說明、擬辦；公告是依據、公告事項、說明；'
    + '函與書函可用說明、辦法、建議、請求、擬辦、核示事項等。簽寫了「辦法」就會擋。',
  section_not_empty: '有段名，底下卻沒有內容。',
  section_item_period: '說明或辦法的某一項，最後不是句號。',
  section_item_count: '同一段分項超過 20 項。項目這麼多，通常該改成附件。',
  section_item_length: '單一分項超過 300 字。',
  no_mask_token: '稿裡還留著去識別化的代稱，例如「A君」「【電話B】」，代表還原沒有成功。',
  no_placeholder: '稿裡還有「待填」「待補」「TODO」「XXX」這類沒填完的記號。',
  no_raw_id_number: '出現身分證字號的格式（一個英文字母接 9 位數字）。',
  no_raw_mobile: '出現 09 開頭的 10 位手機號碼。',
  roc_year: '出現「2025年」這種西元年份。',
  currency_format:
    '阿拉伯數字直接接「元」、前面沒有「新臺幣」，例如「486,320元」。'
    + '「新臺幣486,320元整」與國字大寫都不會被標記；支出憑證的總數另依規定用大寫。',
  no_colloquial: '出現「我們」「你們」「咱們」「的話」「然後就」「超級」「蠻」「OK」。',
  no_simplified: '逐字比對簡體專用字集合，命中一個字就擋，例如把三的大寫打成簡化字形。',
  fullwidth_punctuation: '中文句子裡用了半形的逗號、分號、冒號、問號或驚嘆號。後面緊接英數字的不算，例如「14:30」。',
  receiver_required: '函、書函、開會通知單沒有填受文者。簽與公告不必填。',
  no_extra_blank: '連續 3 個以上空白，或連續空了兩行以上。',
};
