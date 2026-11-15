# 2026-11-15 收錄範圍收斂到白名單（原地收斂＋補強）

**決定者**：用戶本人拍板「原地收斂＋補強」（2026-11-15）。本文件是那次一次性收斂的紀錄。

**性質**：一次性。做完就停，之後**不要再批次改動**這個站的內容或收錄範圍，等 Google 重新評估。
要改白名單（加頁或減頁）是範圍變更，先問用戶。

## 為什麼

2026-10-01～10-03 Google 把整個 host 重新評為低品質：收錄從全站幾乎歸零，多數頁沒被重爬就被剔除。
已查證不是 10 月的改動造成（期間無部署）、也不是 yao.care 網域整體的問題。推測輪廓：

- 新站兩週內上了一大批 LLM 範本頁，含離婚、遺囑、借據這類高風險法律題；
- 沒有具名作者或審稿；
- 幾乎沒有外部連結；
- 部分參考頁正文大段照抄官方文件（/writing/ 約六成照抄文書處理手冊，/travel-expense/、/receipt/、/ai-official-document/ 也在兩到四成）。

處置是縮小「請 Google 收錄」的面，只留最強、與產品最相關、獨有內容比例最高的頁；
其餘頁面照常存在、站內照常連，只是 `noindex, follow` 並移出 sitemap。網址不刪、不改。

## 挑選依據

1. 2026-09（降級前最後一個完整月）GSC 表現：曝光、點擊、點閱率。
2. 獨有內容比例：照抄官方文件比例高的頁，留下就要改寫。
3. 與產品（公文 AI：機關公文草擬與檢核）的相關度。民間書件與高風險法律題優先退出。
4. 必要頁：首頁、/templates/、/apply/、/product/ 不論表現都留。

GSC 數字的查法（不寫死在這裡，要看時重跑）：

```bash
cd /mnt/yao-care/seo-ops && node -e "
import('./lib/google.mjs').then(async g=>{
 const r=await g.gscQuery('/root/.config/yaocare/ga4-sa.json','sc-domain:yao.care',{startDate:'2026-09-01',endDate:'2026-09-30',dimensions:['page'],rowLimit:500,
  dimensionFilterGroups:[{filters:[{dimension:'page',operator:'contains',expression:'www.ods.yao.care'}]}]});
 for(const x of r.rows||[]) console.log(x.impressions, x.clicks, x.position.toFixed(1), x.keys[0]);
})" | sort -rn
```

## 保留收錄的頁（白名單）

單一真實來源是 `src/data/indexing.js` 的 `INDEXED_PATHS`；本表是當天的理由。

| 頁 | 理由 |
|---|---|
| `/` | 必要頁 |
| `/templates/` | 必要頁；9 月全站轉換最好的一頁（點閱率最高、點擊最多） |
| `/apply/` | 必要頁（機關申請入口） |
| `/product/` | 必要頁（產品說明） |
| `/about-content/` | 本次新增：說明內容怎麼產生、怎麼核對、更正管道 |
| `/cases/` | 公文範例庫樞紐，產品核心 |
| `/numbers/` | 9 月曝光最大的頁（點閱率低，但有換算工具與可下載對照表，屬獨有功能）；與核銷直接相關 |
| `/receipt/` | 9 月曝光第二、點閱率好；有可下載領據。本次把條文照錄改成逐款對照 |
| `/writing/` | 與產品最相關的參考頁，9 月有曝光。本次全面改寫成實務指南（原約六成照抄手冊） |
| `/ai-official-document/` | 與產品直接相關、9 月點閱率好。本次把參考指引十點逐字改成逐點白話 |
| `/doc-types/` | 9 月平均排名前五；文別選擇是產品流程的第一步 |
| `/checks/` | 產品自己的檢核規則，全站獨有內容比例最高的一類 |
| `/security/` | 機關採購與資安審查必看，產品信任頁 |
| `/citizens/which-route/` | 民眾端唯一保留的頁，9 月曝光與點擊都在前段 |
| `/cases/meeting-notice/` | 9 月公文範例中曝光最高 |
| `/cases/asset-disposal-sign/` | 9 月點閱率高 |
| `/cases/merit-award-sign/` | 9 月點閱率高 |
| `/cases/activity-plan-sign/` | 9 月點閱率高 |

## 退出索引（noindex, follow、不進 sitemap）

白名單以外的全部頁面，包括：

- 其餘公文範例明細頁、`/citizens/` 與其餘民眾書件、存證信函各頁；
- `/private-documents/` 入口頁（明細頁 2026-10-04 起已 noindex）、`/wills/`；
- `/travel-expense/`（照抄比例高、點閱率低）、`/usage/`、`/terms/`。

已合併的舊網址（2026-10-04）照舊是轉址頁，不受影響。

## 同一次一併做的事

- **改寫**：`/writing/`（全頁）、`/ai-official-document/`（參考指引一節）、`/receipt/`（條文整點照錄改為逐款對照＋點次）。
  條文仍由抓取腳本產生的 JSON 供應，頁面只引必要的一句。
- **新頁** `/about-content/`：哪些是 AI 起草、程式核對了什麼、依據哪些規定、目前沒做到的（沒有具名法律審稿）、更正管道 service@yao.care。從頁尾連過去。
- **作者／審稿欄位**：`src/data/editorial.js`＋`src/components/Byline.astro`，空值不顯示；
  有值時 BaseLayout 會把 JSON-LD 的 author 換成 Person、補 reviewedBy／lastReviewed。
  **目前刻意全空**：只能填用戶提供的真人資料，不得捏造。
- **守門**：`scripts/check-index-scope.mjs`（build 內）——白名單每頁都要存在、沒有 noindex，且 sitemap 與白名單完全一致。

## 之後

- 不再批次改內容。判讀等 Google 重爬；收錄查法見 CLAUDE.md「內鏈結構是這個站的收錄命脈」那節。
- seo-ops 的 `indexing-recovery` 週任務（`sites/ods.yao.care.json` 的 `decision.duties`）會每週改 `src/pages/**`、`src/data/**`，與「一次性、做完就停」衝突。
  要不要停掉是 seo-ops 設定變更，交用戶決定（本次未改）。
