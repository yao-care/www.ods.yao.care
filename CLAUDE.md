# www.ods.yao.care

公文 AI 訂閱服務的行銷站（Astro → GitHub Pages）。應用本體在 `/mnt/yao-care/ods.yao.care`（private repo），
本站與它**完全分離**：純靜態、不呼叫應用的 API。

**站的主體是公文案例庫**，不是產品簡報 —— 承辦開案時搜的是「補助核銷 公文 範例」，不是「公文 AI」。
產品介紹是配角。

## 開工前先建立正確的網站模型

處理網域、註冊、使用流程、GA4、SEO、AEO 或 GEO 前，先讀本檔的「網域架構與客群」及應用 repo `/mnt/yao-care/ods.yao.care/CLAUDE.md` 同名章節。以程式碼、測試與部署設定為準，不從 hostname 自行推測流程。

- `www.ods.yao.care` 是本 repo 的公文案例庫、純靜態 Guest 體驗與行銷站；案例全文和檢核結果預先渲染進 HTML。
- `ods.yao.care` 是 apex；目前部署定義為 301 導向 `www.ods.yao.care`。
- `app.ods.yao.care` 是小型受補助單位、一般民眾與個人／企業共用的應用入口，可自助建立工作區。
- 機關使用專屬 `<機關>.ods.yao.care`，由服務方建立租戶和邀請；行銷站的 `/apply/` 是這條申請路徑。
- Guest 體驗中會改變資料的動作導向 `/apply/` 或 `app.ods.yao.care`；不要把它描述成一般登入後產品流程。

## 里程碑（帶日期的歷史；**現況一律用下面的指令查，不要信本表**）

| 事件（日期） | 內容 |
|---|---|
| 2026-08-14 | 骨架、設計 token、守門腳本、案例頁全數建好；repo＋GitHub Pages＋deploy workflow 上線（用戶完成） |
| 2026-08-14 | 申請表單 Worker 全通：`ods-apply-form.lightman-chang.workers.dev`（CF 帳號 Lightman，用戶拍板）、`BREVO_API_KEY` 已設（副本 secrets.md § SMTP）、以 Brevo `delivered` 事件驗證、apply 頁 `ENDPOINT` 已接上 |
| 2026-08-16 | 品牌色與表單接線 push 上線 |
| 2026-08-17 | apex 改由主機 NPM 轉址（見下段） |

2026-08-26：第三波關鍵字（見 `docs/keyword-validation/2026-08-26-market-vocabulary.md`）——
新增 `/ai-official-document/`、案例庫 8 → 23、`/writing/` 補稿面欄位與核擬流程兩節。
頁數與收錄現況一律用下面的指令查。

2026-08-17：Phase 4–5（Slack、GA4/GSC、seo-ops 納管）已接通。共用 GA4 Property 242590219、GSC `sc-domain:yao.care`、Bing sitemap／IndexNow 與既有 SEO Slack 報表；正式狀態查 `grep ods /etc/cron.d/seo-ops`、`gh run list` 與 `seo-data/`。www.yao.care → ODS → 申請／自助註冊是立即運作的導流漏斗，2–4 週只作轉換比較，不是導流前置等待。

現況查法：`gh repo view yao-care/www.ods.yao.care`、`gh run list`、
`curl -s -o /dev/null -w '%{http_code}' https://www.ods.yao.care/`、
頁數看 `pnpm build` 輸出、Worker 投遞看 Brevo `/v3/smtp/statistics/events`。

DNS 已就緒（用戶設定）：www CNAME 到 `yao-care.github.io`；apex `ods.yao.care` 於
2026-08-17 改 A/AAAA 指主機、由 NPM redirection host（自簽 LE 憑證）301 到 www——
GitHub 不為「巢狀 www」的上層網域簽憑證，掛 GitHub 時 https apex 恆憑證警告。
`*.ods.yao.care` 亦 A/AAAA 指向主機（那是應用，不是本站）。

## 技術棧與規範

Astro 6 + @astrojs/sitemap，pnpm，無框架、無外部 CDN。

**設計規範五條**（`pnpm check:design` 自動擋）：
1. 禁 px 字級，一律 `var(--text-*)`，最小 18px
2. 顏色只准寫在 `src/styles/variables.css`（oklch＋hex fallback）
3. 禁 `!important`
4. 禁外部 CDN
5. `src/` 下只准 `styles/{variables,global}.css` 兩支 css，元件樣式寫 scoped `<style>`

語意色 `--color-{pass,critical,warn,info}` 與應用端 `ods.yao.care/public/css/tokens.css` **同值**，
兩邊視覺一致，勿各自改。

品牌色已定案（2026-08-14，用戶授權代決）：主色「墨青」`oklch(0.38 0.09 250)`／`#154470`
—— 與應用端 tokens.css 整套冷藍軸（色相 250）同軸；強調色「朱磚」`oklch(0.58 0.13 40)`／`#b95c3a`
—— 色相 40 與語意色 critical(25)、warn(80) 保持距離，不會被誤讀成檢核狀態。

## 去 AI 味的守門掃的是 `dist`，不是原始碼（2026-08-27 的教訓）

`scripts/check-content.mjs` 是跨站共用的去 AI 味引擎，但它**只掃 `src/**/*.md(x)`** ——
而本站文案全在 `.astro`、`src/data/*.js`、`src/data/*.json` 裡，**一個 .md 都沒有**。
也就是說它從上線起掃了 0 個檔，每次 build 都印「內容守門：無變動的 .md/.mdx 內容檔」，
看起來全綠，其實**一句話都沒檢查過**。

⚠️ 這與同日抓到的 index-ping 是同一個病：那支回報「成功 30／失敗 0」卻不含新頁。
**綠燈不等於檢查過——要驗的是它到底掃了什麼。**

修法是加 `pnpm check:copy`（`scripts/check-copy.mjs`，在 `astro build` **之後**跑），
掃 `dist/**/*.html` 的可見文字。為什麼掃產物不掃 `.astro`：文案散在三種檔案裡，
掃原始碼會漏（實測 `citizen-examples.js` 的 `watchOut` 就有一句命中），
而 dist 正是使用者看到的字。規則抽到 `scripts/lib/ai-tone.mjs` 由兩支共用，避免各寫一份而漂移。

判定沿用兩級制：ERROR（near-zero 誤判的強指紋）單一命中即擋；
WARN 分詞彙／句式／結構／語氣四層，**同一頁跨 ≥3 層**才升級為 ERROR。

`check:copy` 另外擋一件與 AI 腔無關的事（2026-08-28 加）：**Markdown 記號漏到畫面上**。
`src/data/*.js` 的 `watchOut`／`lead` 與頁面 frontmatter 的常數都是**純字串**，
不會被當 markdown 算繪，在那裡寫 `**強調**` 就會原樣出現在使用者眼前。
同一次動作就寫出三處（`/wills/` 與 `/private-documents/divorce-agreement/`）。
要強調用 `<strong>`；產物裡不可能有正當的成對星號，所以判 ERROR。

首次全站盤點只有 5 處 ERROR，都已改（`值得注意的是` 刪掉；四處「不是X，而是Y」
改寫成「是Y，不是X」——同義而且更像人話）。
**軟訊號只有破折號一項但有 147 次**：那已經是本站的行文習慣，不擋 build，但心裡有數。

## 一律正體字（`pnpm check:zh-hant` 自動擋）

**Unicode 沒有「繁體中文區間」**——繁簡同住 CJK 統一漢字 U+4E00–U+9FFF（「該」U+8A72 與它的
簡化形 U+8BE5 都在區間內），所以「檢查碼點在不在繁體區」做不到。能用程式做的只有逐字比對
一份簡體專用碼點集合：`src/data/simplified-chars.json`（3730 字，要 commit），
由 `scripts/gen-simplified-set.py` 從 OpenCC 字典與 Unicode Unihan 推導。

集合刻意**放行**兩類字，收進來會在合法公文上狂誤報：

- **雙身分字 99 個**：`后里面台志表出合回同借几云谷千只…` 本身是正體字，只是同時也是別字的
  簡化形。實測本站公文案例語料出現 **250+ 次**（合 88、出 35、面 26、回 20、里 15、同 12、
  借 9、志 8、表 4＝符合／提出／書面／回覆／里長／同時／借款／陳志宏／代表），
  同一份語料裡純簡體字 **0 次**。
- **異體選字與台灣標準字**：`群羣／秘祕／峰峯／床牀／灶竈`——台標與舊字形之爭，不是簡繁。

應用端 `ods.yao.care` 的 24 條檢核裡那條 `no_simplified`（critical）用的是**同一份集合**
（`src/lib/simplified-chars.json`）。原本它是 81 字的手寫清單，漏掉「這、與、錄、門、頁、測、
試、樣、獨、經、額、補、東、車、馬、鳥、龍、飛、歲、眾、開、時、麼、來」等常見字的簡化形，
也誤收了「據」的異體（`拮据` 在正體中合法）。兩邊集合要同步，改一邊記得改另一邊。

## 案例資料從哪來（不要手改）

`src/data/scenarios/*.json` 與 `knowledge.json` 是 **ods 應用產出的**，不是手寫的：

```bash
cd /mnt/yao-care/ods.yao.care
ODS_DATA_DIR=/tmp/…/demo-llm node --env-file-if-exists=.env scripts/export-demo.js --llm /tmp/…/out
cp -r /tmp/…/out/scenarios /tmp/…/out/scenarios.json /tmp/…/out/knowledge.json /mnt/yao-care/www.ods.yao.care/src/data/
```

**一律用 `--llm`**：不加的話拿到的是規則引擎（降級路徑）產物，等於用產品最差的路徑做廣告。
產品改版後重跑重烘，兩邊才不會漂移。JSON 結構刻意與 `/guest/scenarios` API 一致，
日後要改成打即時 API，前端不用改解析。

同一次 `--llm` 也會產出 `ods.yao.care/src/lib/demo-drafts.json`，那是**線上 Guest 體驗**
播種用的成品 —— 兩邊因此吃同一份，訪客從行銷站點進應用不會看到品質落差。
重烘後要一起處理：應用端 commit `demo-drafts.json` 並 `seed-demo.js --force` ＋ `pm2 restart ods`，
本站 copy `scenarios/`、`scenarios.json`、`knowledge.json`。

兩道守門盯著這件事：
- 本站 `pnpm check:scenarios`（在 build 內）驗 engine 必須是 `llm`、檢核不得有未通過、
  開會通知單不得有主旨或段落。
- 應用端 `npm test` 的「烘好的展示成品與現行檢核規則一致」會把每一篇重跑 `validateDraft`
  跟烘好的結果比對 —— 改了檢核規則卻沒重烘，那裡會 fail。

`src/data/cases.js` 是本站自己的欄位（slug、搜尋用標題、分類、常踩的點），與上面互補。

開會通知單自 2026-08-20 起由應用端直接產規範第八點的固定欄位（`draft.fields` 的
`meeting_topic`／`meeting_time`／`meeting_place`／`meeting_chair`／`meeting_contact`／
`attendees`／`observers`／`remarks`），`subject` 為空字串、`sections` 為空陣列 ——
**它不是三段式，沒有主旨也沒有說明／辦法**。網頁與 Word 共用 `src/data/meeting.js` 重排；
`cases.js` 的 `meeting` 只留作重烘前舊資料的後備。

檢核條目數依族群與文別而定：函／簽／書函 24 條，公告 23 條，開會通知單 22 條；
民間書件則每個文別各不相同（`/checks/` 那頁逐文別列出來，數字取實際產物）。
**不要在文件或頁面寫死任何一個數字**——本檔第一鐵則就是現況數字不入文件。查法：

```bash
python3 -c "import json,glob;m={}
for f in glob.glob('src/data/scenarios/*.json'):
    d=json.load(open(f));m.setdefault(d['draft']['doc_type'],set()).add(len(d['checks']))
print('\n'.join(f'{k}: {sorted(v)}' for k in sorted(m) for v in [m[k]]))"
```

開會通知單不套主旨類 6 條與段落類 5 條，改查那組固定欄位；**公告不套「主旨期望語」那一條**
（2026-08-26 修正）—— 手冊對公告只要求主旨「扼要敘述公告之目的及要求」，沒有要求期望語，
附錄 6 的兩則公告作法舉例主旨也都沒有（「主旨：公告民國00年出生的役男應辦理身家調查。」），
套下去等於連手冊自己的範例都會被判不合格。頁面上不要再寫死「24 條」，用 `payload.checks.length`；
CaseDemo 的進度文字也走 `data-check-count`，不寫死。`/checks/` 與 `/cases/` 的標題、
說明與 FAQ 也一律 import `scenarios/grant_report.json` 與 `scenarios/meeting.json` 取 `checks.length`。

## 體驗器的設計（`src/components/CaseDemo.astro`）

- **漸進增強**：伺服器端就把公文全文與逐條檢核渲染進 HTML，沒有 JS 時整頁照樣可讀 ——
  這是本站能被搜到的關鍵，**不要改成 JS 注入**
- JS 載入後才收合成互動流程：填事由 → 產生草稿（分段進度）→ 結果 → 動作列
- 凡會改變狀態的動作（改事由、改文別、編輯、儲存、簽核）一律攔截，跳 gate 對話框導向
  申請頁或 `app.ods.yao.care` 自助註冊
- **下載 Word 不攔截**：範例本身是固定內容，下載不是狀態改變，而且「公文格式 word 範本下載」
  正是承辦會搜的字串。被攔的是「匯出你自己改過的稿件」，那條路本來就先被編輯 gate 擋住了

## 內鏈結構是這個站的收錄命脈（2026-08-19 的教訓）

民眾端 10 頁上線後只有 2 頁被 Google 爬，8 頁停在 Discovered／unknown，`referringUrls` 全 0；
同期機關端 9 頁全部 indexed。差別只在內鏈：機關端有首頁直連＋文別頁直連＋案例互連三條路，
民眾端只有 `/citizens/` 一個入口。**新增任何一批頁面時，同一回合就要補上這三條路**，
只靠 sitemap 不會被爬。

**這條規矩自 2026-08-26 起有守門**：`pnpm check:inlinks`（在 `astro build` 之後跑）掃 `dist`，
判準是**內文**（不含導覽列與頁尾）至少 2 條、加上導覽列或頁尾合計至少 3 條 ——
導覽列每頁都有，不能拿它充數。當天一口氣新增 30 頁之後就抓到
`/private-documents/loan-iou/` 只有 2 條，真因是明細頁的「其他分類」用 `slice(0, 2)`
取前兩則，分類一多就永遠只連得到排在前面的那兩個。**這種漂移不會有任何畫面異常。**

**收錄與內鏈的現況一律用這支查**（全站逐頁，`referringUrls` 為 0 就是「Google 眼中沒人連它」，
那才是卡 Discovered 的原因；單頁把 sitemap 那行換成該網址即可）：

```bash
node -e "
import('/root/seo-ops/lib/google.mjs').then(async g=>{
  const SA='/root/.config/yaocare/ga4-sa.json', SITE='sc-domain:yao.care';
  const xml=await (await fetch('https://www.ods.yao.care/sitemap-0.xml')).text();
  for (const u of [...xml.matchAll(/<loc>([^<]+)/g)].map(m=>m[1])) {
    const r=await g.inspectUrl(SA,SITE,u);
    console.log([r.coverageState,(r.lastCrawlTime||'-').slice(0,10),
      'ref='+(r.referringUrls||[]).length, u].join(' | '));
  }})"
```

⚠️ 這支一頁約 3–4 秒（URL Inspection API 有速率限制），全站跑要幾分鐘，別放在前景等。

`/templates/` 是為「公文格式 word」「公文範本下載」這類高意圖字開的落地頁，
同時也是全站每一頁都連得到的 Word 下載入口（導覽列「格式與用語」群組內）。
2026-10-04 起填好的公文範例改成「依交辦的事」分群（`src/pages/templates/index.astro` 的 `TASK_GROUPS`），
頁首另有開會通知單與函兩份直達下載。**新增公文案例時要把 slug 歸進某一群，否則 build 直接丟錯**（刻意不設「其他」）。

**站外那一條也算內鏈**：`www.yao.care/ai/ods/` 是 ODS 在 yao.care 的產品落地頁，
2026-08-20 實查時它當天就被重爬過，是本站最快的被發現管道；那頁同日補上民眾書件與參考內容的
產品段落（此前只描述機關側）—— **改的是 `/mnt/yao-care/www.yao.care`，兩邊要一起維持**。
seo-ops 有一條「不為了 SEO 從自家站連自家站」的紅線，2026-08-20 用戶澄清過**判準是動機與內容，不是有沒有跨網域**：官網產品頁把自家產品講完＝產品說明，照做；為了灌連結而建的互推連結牆＝禁。所以那頁只寫 ODS 實際提供什麼。（判準原文見 `.claude/ops/seo-ops.md` 的互連那節）
現況查法（那頁現在連過來幾條、有沒有被重爬）：

```bash
curl -s https://www.yao.care/ai/ods/ | grep -o 'href="https://www\.ods\.yao\.care[^"]*"' | sort | uniq -c
node -e "import('/root/seo-ops/lib/google.mjs').then(async g=>{
  const r=await g.inspectUrl('/root/.config/yaocare/ga4-sa.json','sc-domain:yao.care','https://www.yao.care/ai/ods/');
  console.log(r.coverageState, r.lastCrawlTime);})"
```

## 長頁一定要有錨點（2026-08-20 的教訓）

上線後逐頁查已上線的 HTML，長參考頁的 `id=` 屬性數量**全部是 0** ——
沒有錨點就沒有段落深連結，Google 的「跳至相關部分」也沒有落點可指；
像 pinned query「公文數字寫法」對應的是 `/writing/` 裡的一節，在此之前連不進去。

**判準不是清單，是頁型**：只要一頁有多個 `<h2>` 章節、是拿來「查」的參考頁（不是列表頁、不是案例明細），
就該有錨點與「本頁章節」。哪些頁現在有、有幾個，一律查：

```bash
# 已 build 的產物（開發時用這個，最快）。注意不能用 `grep -c`——Astro 壓過的 HTML
# 一頁擠成一行，grep -c 數的是行數，每頁都會印 1；也不能用 dist/**/ ——
# 預設沒開 globstar，只吃得到一層，兩層深的 /citizens/<slug>/ 會被漏掉。
find dist -name index.html | while read f; do
  n=$(grep -o ' id="' "$f" | wc -l); [ "$n" -gt 0 ] && echo "$n ${f#dist}"; done | sort -rn
# 線上實況（同樣的計數方式，逐頁抓）
for u in $(curl -s https://www.ods.yao.care/sitemap-0.xml | grep -o '<loc>[^<]*' | sed 's/<loc>//'); do
  echo "$(curl -s "$u" | grep -o ' id=\"' | wc -l) $u"; done | sort -rn
```

作法：頁面 frontmatter 宣告一份章節物件當**單一真實來源**，`<h2>` 的 `id` 與文字都從那份取，
`src/components/PageToc.astro` 吃同一份陣列產出「本頁章節」：

```astro
const S = { numbers: { id: 'numbers', label: '六、數字怎麼寫' }, … };
<PageToc items={Object.values(S)} />
<h2 id={S.numbers.id}>{S.numbers.label}</h2>
```

漂移由 `pnpm check:anchors`（在 `astro build` **之後**跑，掃 `dist/**/*.html`）守門：
同頁 `href="#x"` 找不到 `id="x"` 就擋 build。導覽列是 sticky，錨點落點靠 `global.css`
的 `:target { scroll-margin-top }`，改導覽列高度記得一起改。

## sitemap 的 `lastmod` 是易碎品，別零星 commit（2026-08-20 的教訓）

`scripts/lib/lastmod.mjs` 取的是「該頁自己的檔案，與**逐段列出**的相依資料（`SECTION_DATA`）
的 git commit 時間**取最大值**」。原本還有一份 GLOBAL（`src/layouts`、`src/components`、
`src/styles`、`src/site.config.js`），動到任何一個就把全站 `lastmod` 一起推新 ——
2026-08-22（commit 541946f）已移除，因為線上實測 31 個網址**全部**同一個日期。

現在動到版面不會再拉動全站，但**同一份資料被多頁吃到時仍會一起跳**（例如重烘案例資料，
所有案例頁一起動）。如果連續幾天每天推一點小修，這個欄位一樣會退化成 build 時間，
等於天天對 Google 宣稱「全站都改了」，幾次之後它就不信這個欄位 ——
而這個欄位正是上線初期唯一能催重爬的訊號（沒有它的那幾天，Google 每天下載 sitemap，
逐頁查 URL Inspection 卻停在同一個爬取時間）。

`src/data/downloads.json`（build-docx 產的全站下載清單）不再整份算進各區段：
2026-10-04 只改借據一筆檔名，sitemap 就有 53 頁 lastmod 跳到同一刻。現在由
`DOWNLOAD_VIEW` 逐頁投影（自己的檔＋同文別空白範本＋出處），沿 git 歷史找投影最後一次變動的 commit；
只有 `/templates/` 列全部檔案、仍吃整份。新增會讀 downloads.json 的頁面型別時，要在那裡補投影。

**規矩：內容或版面要改就攢起來一次推，不要為了「順手」分成好幾個 commit。**
查現在全站是不是同一個時間（全部相同＝最近一次動到全域檔）：

```bash
curl -s https://www.ods.yao.care/sitemap-0.xml | grep -o '<lastmod>[^<]*' | sort | uniq -c
git -C /mnt/yao-care/www.ods.yao.care log -1 --format=%cI -- src/layouts src/components src/styles src/site.config.js
```

## CTA 一律用乾淨網址，入口位置用 `data-cta`（2026-08-20 的教訓）

`SERVICE_LINKS`（`src/site.config.js`）產出的是**屬性物件**，用展開而不是取 href：

```astro
<a {...SERVICE_LINKS.agencyApply('header_apply')}>機關申請試用</a>
```

原本它會在網址後面掛 `?utm_source=ods.yao.care&utm_medium=owned&...`，兩個代價都實測到了：

- **收錄**：GSC 對 `/apply/` 唯一已知的 referringUrl 就是那個帶參數版本，乾淨路徑一條純內鏈都沒有，
  狀態長期卡在 `Discovered - currently not indexed`。
- **歸因**：`SITE.linkerDomains` 已經把 `yao.care`／`www.ods.yao.care`／`app.ods.yao.care` 串成同一個
  GA4 資源（三站共用 `G-W7ZNBYKJHJ`），cross-domain linker 本來就保留原始來源；`utm_medium=owned`
  反而會覆寫 `session_source`／`medium`，把 google／organic 洗成 owned，
  讓「台灣自然搜尋訪客」這個北極星指標系統性低估。

入口位置改由 `data-cta` 屬性帶，`Analytics.astro` 的 `cta_click` 讀它送成 `link_content`
（`utm_content` 留作 fallback，站外帶參數進來的一樣量得到）。**`www.yao.care` 那側連過來的連結
同樣不掛 UTM**（`src/pages/ai/ods.astro`、`src/products.config.ts` 的 `cta.content`），
兩邊要一起維持，只改一邊等於沒改。

Word 下載另有 `file_download` 事件（file_name／file_extension／link_url／link_text）——
同站 `/downloads/**` 的點擊原本會被 `cta_click` 的判斷整個略過，一筆都沒送，
而「公文格式 word」正是站上意圖最高的一組字。

## 站徽與分享圖是產生的（不要手改，也不要在 build 時產）

`public/favicon.{ico,svg}`、`public/apple-touch-icon.png`、`public/og/*.png` 與清單
`src/data/og.json` 全部由 `pnpm gen:brand`（`scripts/gen-brand-images.py`）產生，**產物要 commit**。

```bash
pnpm build       # 先有 dist/，標題才有得取
pnpm gen:brand   # 產站徽與每頁 1200×630 分享圖 + src/data/og.json
pnpm build       # 再跑一次，讓 check-og 對帳
```

為什麼不在 build 時產：這站的 Word 產生器刻意零 npm 相依，CI 上也就沒有 Pillow 與中文字型；
為了幾張幾乎不變的圖讓 GitHub Actions 每次 `apt install fonts-noto-cjk` 不划算。
改走 `gov-format.json`／`simplified-chars.json` 同一套路 —— 本機產、產物進版控、漂移由守門擋。

**兩個 Discover 硬條件缺一不可**（2026-08-20 查到站上兩個都沒有）：圖寬 ≥1200px，
且頁面要有 `max-image-preview:large`。只給圖不開 meta，只會拿到縮圖版位，等於白做。

- 分享圖與 favicon 的 meta、`<link rel="icon">` 全部集中在 `BaseLayout.astro`，不要在單頁重複。
- **單頁 JSON-LD 一律走 `schemas` prop**，不要自己在 slot 裡塞 `<script type="application/ld+json">`。
  BaseLayout 會用 `withImage()` 統一把 `image` 補進 Article／CollectionPage／ContactPage；
  繞過它的頁面就拿不到（`cases/`、`cases/[slug]`、`citizens/[slug]`、`templates/` 原本都是這樣漏掉的）。
- 品牌色不寫死在腳本裡，`gen-brand-images.py` 從 `src/styles/variables.css` 的 hex fallback 讀。
- 字型路徑也不寫死，用 `fc-match` 問系統要。

`pnpm check:og`（在 `astro build` **之後**跑）拿實際 `<title>` 對帳 `src/data/og.json`：
**改了頁面標題卻沒重跑 `gen:brand`，分享出去的卡片還是舊標題，畫面上完全看不出來** —— 所以用 build 擋。
一併驗 `og:image` 指到的檔案存在、頁面有 `max-image-preview:large`。

`src/pages/404.astro` 會產成 `dist/404.html`，GitHub Pages 直接吃。它借用首頁那張圖、
不進 sitemap，也在 `src/data/llms.js` 的路由對帳裡排除 —— 404 不是內容。

## 選字先量需求，不要憑「我覺得承辦會搜什麼」（2026-08-26 的教訓）

前三波關鍵字判定靠的是 SERP 觀察（每字實搜一次，看前排是誰）。那判斷得了意圖，
**判斷不了量**——三份文件都留著同一句「這些字的實際搜尋量沒有數據」。

第四波把量測補上，結果是：釘著的 20 個字**只有 4 個有量**，而量最大的一群
（數字大寫 7,829／國字大寫 1,048／大寫數字 936）根本不在清單裡，站上一頁都沒有；
同期 GSC 逐字比對，這些有量的字**本網域一次曝光都沒有**。判定過程見
`docs/keyword-validation/2026-08-26-demand.md`。

**往後選字的順序固定成四步**：

```bash
# 1) 先量。單字頭部詞判 0 就不要做
node /root/seo-ops/bin/keyword-demand.mjs --file <候選字.json>
node /root/seo-ops/bin/keyword-demand.mjs --site ods.yao.care   # 量現有釘選字
# 2) 有量的字再實搜一次，看 SERP 前排是不是搶得到的（前三波的方法）
#    ⚠️ 這一步吃 WebSearch，而 WebSearch 有 session 上限
#    （CLAUDE_CODE_MAX_WEB_SEARCHES_PER_SESSION，預設 200）。2026-08-26 就用罄過一次，
#    害 /receipt/ 與 /numbers/ 在沒有專屬 SERP 觀察的情況下上線（隔日補做，判定都成立）。
#    **用 curl 抓 Bing 結果頁代替是行不通的**，回來的是機器人防護頁，內容與查詢完全無關。
#    量用完就換 session，不要跳過這一步。
# 3) grep -r 自家 repo，確認站上用的是不是同一個詞（簽 vs 簽呈、請撥 vs 請款）
# 4) 上線後用 GSC 實際 query 回頭校正
```

⚠️ **判讀邊界**：這是 Bing 的量，只能看相對大小與「是不是 0」。有量 ≠ 打得贏，第 2 步不能省。

組合字的 0 該不該信，**2026-08-27 量清楚了**（原本一律寫「多字組合的 0 不可靠」，那太寬）：

- **中文＋英數（word／excel／pdf／英文詞）的組合：API 一律回 0，完全不可信。**
  鐵證：`word` 本身 exact 63,864、`履歷表` 2,628，但「履歷表 word」回 0 ——
  那是台灣最常搜的組合之一，不可能真的是 0。「切結書 word」「委託書 word」「報價單 word」同樣全 0。
- **中文＋中文的組合：API 切得出來，主詞有量而組合是 0，那個 0 就是實訊。**
  切結書範例 399、委託書範例 763、借據範本 858（比主詞借據 435 還大）、收據範本 647、
  和解書範例 341、履歷範本 831、報價單範本 550 —— 都量得到。
- **主詞本身就 0 的**，組合的 0 當然也是實訊（補助核銷 0、公文速別 0、核稿 0、公文大腦 0）。
- `契約範本` broad 305／exact 0 —— **broad 與 exact 會分歧，兩欄都要看。**

由此得到兩條命名結論（見 `docs/keyword-validation/2026-08-27-combo-zero-resolved.md`）：
**「存證信函怎麼寫」是實訊 0**（主詞 2,058），問句型在這個領域沒有量，
站上「怎麼寫」系列靠的是主詞，**不要再為問句型另開頁**；
**「公文範本」0 而「公文格式」300**，市場的詞是「格式」，`/templates/` 標題裡那兩個字不能拿掉。
民間書件則相反 —— 「範本／範例」後綴是主要搜法。

**2026-09-27 走完第 4 步，判定與逐頁證據全部在
`docs/keyword-validation/2026-09-27-gsc-wording-correction.md`** —— 動這個站的內容或 SEO 之前先讀那一份。
四件會被重犯的事：

- **用字**：19 頁的標題少了市場在搜的那個詞（本票**範本**排 24 而標題寫「範例」、
  「無收入聲明書範本」9 曝 0 點而標題只寫「聲明書範例」、「物品**損壞**」對站上的「毀損」、
  「內部簽呈範例」11 曝落在標題寫「活動計畫報核簽呈範例」的那頁…）。已改：
  民間書件那批一律改成**範本**，公文那批**不動「範例」兩個字**（公文範本 0），只補機關實際在說的詞。
  **不要把民間書件的「範本」改回「範例」**，那是有量的字。
- **真正的瓶頸不是名次，是高曝光的頁上沒有東西可下載**：`/numbers/` 佔全站 65% 曝光但點閱率 0.22%，
  而 `/templates/` 用 4.3% 的曝光拿下 30% 的點擊（14.47%）。因此 `/receipt/` 與 `/numbers/`
  各補了可下載的檔（見下面 Word 那節的 `extras`）。**改善這個站先想「這一頁有沒有檔」，不要先想名次。**
- **不為 62 個 .docx 各開一個下載落地頁**（公文單一文別主詞只有 21、民間那批會跟既有頁互搶），
  也**不為便簽或公司行號開新頁**（量測見那份第五節）。要提這幾件事之前先讀那一節。
- **定義型查詢排前五卻 0 點擊不是缺口**（文別 46 曝排 4.2、領據 意思 37 曝排 3.9、
  九中文大寫排 1.0…合計約 110 曝光全部 0 點擊）—— Google 在 SERP 就把答案給完了。
  不要為它們調標題，也不要拿它當內容不足的證據。同時寫在 seo-ops 的 playbook strategy 區塊。

⚠️ **那一份另外記了兩條方法論**，兩條都是當天踩到才寫下來的：
**頭部字量很大不等於同一個意圖**（「便簽」Bing exact 4,755 是本站量到最大的字，
但 SERP 前排全是便利貼與筆記 App，公文意圖只活在「便簽範例」這類組合字上而那些 Bing 量不到）——
所以**選字第 2 步的實搜不能省**；以及**冷卻期保護的是「會改變處置的量測」，不是每一次改動**。

**法規名稱這類字有一條額外的判準**（2026-08-26 用「國內出差旅費報支要點」對照出來的）：
先看它在不在**全國法規資料庫**（`law.moj.gov.tw`）。在的（行政程序法、政府採購法、
公務人員請假規則…）表示有一個「條文最全、連結最多」的對手佔著第一名，我們去重製條文打不贏；
**行政規則不進那個資料庫**，前排就會散成各機關各自上傳的 PDF，那才有得搶。
再加兩個條件才動手：對手是不是 PDF（沒錨點、沒結構化資料、手機難讀），
以及這個字接不接得上站上已有的頁。三個都成立才做。

`/numbers/` 的換算（`src/data/uppercase-number.js`）伺服器端與瀏覽器端吃同一份，
由 `pnpm check:numbers` 守 26 個邊界案例——**算錯不會有任何畫面異常**，
使用者會拿著錯的字串去寫核銷憑證。新增換算規則時同一回合把案例加進那支。

## 官方條文一律抓取產生，不手抄（`gov-terms.json`／`ai-guidance.json`）

站上引用的官方規則有兩份資料，都是腳本解析官方 PDF 產生、產物要 commit：

| 檔案 | 腳本 | 來源 | 內容 |
|---|---|---|---|
| `src/data/gov-terms.json` | `scripts/fetch-gov-terms.py` | 行政院《文書處理手冊》 | 稱謂與期望語、擬稿注意事項、函與簽的撰擬要領、數字原則、用印，以及 `workflow`（文書處理五步驟、稿面 9 個欄位、陳核／核稿／會稿／閱稿／判行共 24 條） |
| `src/data/ai-guidance.json` | `scripts/fetch-ai-guidance.py` | 行政院《使用生成式 AI 參考指引》 | 十點逐字 |
| `src/data/voucher-rule.json` | `scripts/fetch-voucher-rule.py` | 主計總處《政府支出憑證處理要點》 | 第四點（收據應記載事項）、第五點（統一發票）、第十三點（總數大寫）逐字 |
| `src/data/travel-rule.json` | `scripts/fetch-travel-rule.py` | 行政院《國內出差旅費報支要點》 | 第一、二、三、四、五、九、十一、十三、十五、十六點逐字，以及**附表一的數額與四則備註**（住宿費平日／假日上限、雜費上限、交通費艙等說明）|
| `src/data/laws.json` | `scripts/fetch-laws.py` | 全國法規資料庫（HTML，非 PDF） | 民法 15 條（離婚、遺囑、特留分）、戶籍法第 34 條、人工智慧基本法 6 條。一支通吃，要哪幾條寫進 `WANTED` 就好 |

**機關用 AI 寫公文的規範現在有兩層**（2026-08-28 補上母法那層）：
《人工智慧基本法》**2026-01-14 公布施行**（第 20 條自公布之日起施行），
第 19 條「政府使用人工智慧執行業務或提供服務，應進行風險評估，規劃風險因應措施；
政府應依使用人工智慧之業務性質，訂定使用規範或內控管理機制」——
主詞是**政府**不是承辦，也不是廠商，所以那是機關要訂的東西。
第 2 條中央主管機關是**國家科學及技術委員會**（數位發展部 2025-12-24 新聞稿講的
「於 114 年接手推動法案立法作業」是立法過程，不是主管機關，兩者不衝突但只有條文能引）。
第 18 條另定政府應於施行後二年內（→ 2028-01-14）完成法規檢討，所以這批規範還會再動。
`/ai-official-document/` 與 `/security/` 各有一節，條文走 `laws.json`。

**不要在頁面裡手寫條文。** 網路流傳的整理多半轉錄自舊版或經過濃縮 ——
參考指引第四點那句「但封閉式地端部署之生成式 AI 模型…得依文書或資訊機密等級分級使用」
特別常被吃掉，而那個但書正是機關導入與承辦自己上網用之間的分野。

### ⚠️ 法規資料庫會給你「已公布但尚未施行」的條文（2026-08-28 的教訓）

`law.moj.gov.tw` 的 `LawSingle` 與 `LawAll` 顯示的是**最新公布**的條文，不是**現行有效**的條文。
頁首只有一行「※本法規部分或全部條文尚未生效」，**不會標示是哪一條**；而民法還有一條長年
未定施行日的第 166-1 條，所以那行警語平常就在，看到也不會警覺。

實際差點寫錯：抓民法第 1223 條（特留分）拿回來的是四款版本（配偶排第一、沒有兄弟姊妹），
查沿革才發現那是 **2026-08-17 公布、自公布六個月後施行**（→ 2027-02-17）的新版，
現行有效的仍是五款（含兄弟姊妹三分之一）。**逐字照抄擋不住這種錯，抄回來的每個字都是真的。**

`fetch-laws.py` 因此固定三步：`LawSingle` 取現在顯示的條文 → `LawHistory` 找出「延後施行且
施行日未到」的條號 → 那幾條改從 `LawOldVer` 取現行有效版本，兩版都寫進 JSON
（`pendingAmendment`）。`/wills/` 的特留分那節就是這樣同時呈現兩版的。

⚠️ 沿革那一欄被 `<td>` 切成多行（「…第 11500076161 號」與「令修正公布第 1223 條條文；並自公布
六個月後施行」分屬兩行），**逐行比對會兩邊都對不上而安靜地漏標** —— 要先把空白壓平再切段。
另外連續請求會被丟回很短的頁面（抓到第 8 條左右開始），那不是版面改了是擋速率，腳本已加重試與間隔。

兩支腳本的共同坑：
- **`pdftotext` 要挑模式**。手冊用 `-layout`（表格才對得齊）；參考指引必須用 `-raw` ——
  它第一點被排版切成視覺兩欄，`-layout` 會把「（以下簡稱各機關）使用生成式 AI」抽到標號之前，
  逐字照抄就少了一截。
- **PDF 頁眉用 CJK 相容漢字**（如「理」是 U+F9E4 而不是 U+7406），不先 `unicodedata.normalize('NFC')`
  字面比對會失敗，頁眉會混進條文裡。兩支都已正規化。
- 手冊本文各點用**國字**標號 `(一)(二)`，點內子項才用全形阿拉伯數字 `(１)(２)` ——
  `fetch-gov-terms.py` 因此有 `bracketed()` 與 `cjk_bracketed()` 兩支，別用錯。
- **出差旅費報支要點的三條路都不通，第四條才行**（2026-08-26）：主計總處法規頁
  `law.dgbas.gov.tw` 一律 403；主計總處自己的檔案伺服器 `ws.dgbas.gov.tw` 有同一份 PDF，
  但**TLS 憑證鏈是壞的** —— 葉憑證由 TWCA Secure SSL CA 簽發，伺服器卻送 ePKI Root 與
  政府伺服器數位憑證管理中心 G1 兩張不相干的憑證，缺了真正的中介憑證，curl 恆
  `unable to get local issuer certificate`（用 `-k` 繞過等於不驗身分，不做）；
  法務部所屬機關那份抓得到但**是 109 年舊版**，住宿費與自用車單價都不一樣。
  最後固定抓臺北市政府主計處彙編本裡的同版中央要點（TLS 正常、含附表一），並驗證版本字串。
- **那份彙編本每頁有頁眉與頁碼夾在條文中間**，要剔除；但**頁碼只能在頁眉的下一行剔除** ——
  見到純數字行就丟的話，附表一的雜費上限「400」自己就是一整行純數字，會被安靜吃掉（實測踩過）。
  另外 `-layout` 在這份文件幫不上忙：同一點的**續行**與**下一項**縮排一模一樣（都兩格），
  分不出項次，改用「前一行以。結尾就是分項」，解析後逐項驗證。
- **支出憑證處理要點沒有可抓的官方原始下載點**：主計總處法規頁對本主機回 403，
  而抓得到的公務機關鏡像**版本會錯**（彰化地檢署那份是 98 年版的第十七點，
  沒有 109 年新增的「佐證資料」但書）。腳本固定抓一份 .gov.tw 的 109-03-24 彙編本，
  並在解析時**驗證版本字串**，抓到別的版本就中止，不會安靜地產出舊條文。
- 那份彙編本每一點後面跟著〔立法理由〕，而**立法理由自己也用「一、二、三、」編號** ——
  照點次去正則比對會把立法理由的「五、」當成第五點（實測踩過）。正確作法是拿
  〔立法理由〕當分隔，見 `points_of()`。

## `llms.txt`／`llms-full.txt` 是產生的（不要手改）

兩支由 `src/pages/llms.txt.js`、`src/pages/llms-full.txt.js` 於 build 時從 `src/data/llms.js` 產生，
案例與民眾書件的清單直接取自 `cases.js`／`citizen-examples.js`／`scenarios/*.json`，
條目數也取實際筆數，不寫死。

它們原本是 `public/` 下的手寫檔：站長到 31 頁時只列了 7 個網址，整批民眾端、範本下載、
公文用語與公文怎麼寫全部不在裡面，而 seo-ops 的 GEO 檢查只驗「檔案存不存在」，抓不到這種漂移。
現在 `assertCoversAllRoutes()` 會拿 `src/pages` 的實際路由表對帳，**新增頁面沒登記進
`src/data/llms.js` 的 `FIXED_PAGES` 就擋 build**。案例與民眾書件走資料展開，不必登記。

`FIXED_PAGES` 標了 `hub: true` 的是內容主幹，首頁的 `ItemList` 結構化資料用同一份，站台結構不抄第二次。

## 民間書件是第三個文書族群（`private`，2026-08-26 開的）

`/private-documents/` 底下的委託書、授權書、切結書、聲明書**不是**民眾書件的一種。
應用端有三個文書族群，段名、必填欄位與檢核清單都不一樣：

| 族群 | 是什麼 | 站上位置 |
|---|---|---|
| `citizen` | 民眾**對機關**：申請書、陳情書、申訴書、說明書 | `/citizens/` |
| `notice` | 存證信函 | `/citizens/certified-letter*` |
| `private` | **民間書件**：立書人自己出具、載明事實並自承法律責任 | `/private-documents/` |

**段名是從官方制式範本反推的，不是想出來的**：臺南市地政「切結書（範本）」與公平會
「切結書（範例1）」都是「事由＋切結事項＋『如有不實…願負法律責任』＋此致機關」；
臺中市北區公所「代辦委託書」是「因有事無法親自前來辦理＋委託事項＋
『如有虛偽不實及任何紛爭，本人願負相關法律責任』＋兩造簽章」。

這個族群有兩條**別的族群沒有**的檢核（都在應用端 `src/lib/validator.js`）：

- `liability_clause`（critical）：切結書與委託書要有「如有不實…願負法律責任」的文句。
  **這句話的作用要講準**（2026-08-26 查證後修正過一次）：不實陳述的責任不是這句話創設的
  —— 那來自刑法第 214 條與行政程序法第 119 條第 2 款；沒寫並不代表文件無效。
  但它在許多作用法規裡是**法定應記載字樣**（土地登記規則第 97 條把「如有不實，出賣人願負法律責任」
  直接寫進條文，第 119 條第 4 項的繼承系統表同理），缺了會被退件。
  **這條擋的是「會被退件」，不是「法律上不成立」——站上文案不要再寫成後者。**
  第一次烘就抓到模型在切結書寫了、在委託書沒寫 —— 指示因此從系統提示詞的通則改成
  **綁定文別與段落**的逐則指示（`LIABILITY_SECTION`）。
- `special_authority`（warn）：民法第 534 條的六類行為（不動產出賣或設定負擔、
  不動產租賃逾二年、贈與、和解、起訴、提付仲裁）須有**特別之授權**；
  行政程序法第 24 條另規定「申請之撤回」亦同。事項落在這幾類卻只寫概括委任，對方可以不認。

這幾條**只在適用的文別上才列出來**（`checksFor()` 依 check 物件的 `docTypes` 過濾），
不是在 `run()` 裡回傳恆真 —— 比照公告與開會通知單的作法。理由同上：
「不適用」與「適用且通過」對使用者是兩件事，展示頁的條目數也應該照實反映。
所以每個文別的條目數都不一樣，**不要背也不要寫死**（上面那段有查法）。
⚠️ 這裡原本列著「委託書 22、授權書 21、切結書 21…」那一串，2026-08-27 已經過期兩處
（切結書因 `land_priority_wording` 變 22、新增的本票 18 與股東會委託書 24 不在範圍內）——
**這正是第一鐵則要禁的東西：寫死的現況數字不會有人發現它過期。**

⚠️ **有給 `fields.attachments` 的文別，`sectionTitlesByDocType` 一定要含「附件」**：
`drafting.js` 的 `applyLocalFields()` 會依 attachments 自動補那一段，
但段名檢核不認的話會當場被擋下（借據實測踩過）。

**借據也在這個族群，但本票刻意不做**（2026-08-26）：借據沒有法定格式，它是消費借貸的證明，
民法第 474 條的消費借貸是**要物契約**——錢沒有實際交付契約就不成立，
所以有 `loan_delivery`（critical）要求載明交付；`interest_cap`（warn）對應民法第 205 條的
週年 16% 上限。**本票不產出**：那是有價證券，票據法第 123 條讓執票人可以聲請法院裁定後
直接強制執行、不必先打官司，第 11 條第 2 項又讓善意執票人取得已具備應記載事項的票據時
發票人不得主張無效（空白本票的大坑）。

⚠️ **這條 🅤 在 2026-08-27 被一個 session 自己反轉過，2026-09-27 用戶確認後改回來**：
08-27 的 commit 097beb0 補了 `promissory_note` 情境與站台欄位，於是
`/private-documents/promissory-note/` 這一頁與一份**填好的記名本票 .docx** 都上線了，
而 CLAUDE.md 這一段還寫著「不產出」。commit 訊息裡的理由是那個 session 自己判斷
「寫成記名且有到期日比較安全」，**沒有用戶原話**（doctrine R9：授權只認本人原話）。
現在的作法是**頁面留著、Word 檔不給**：八款必要記載事項與空白本票的風險照樣講，
但不發出一份只差簽名的執行名義。宣告在 `src/data/private-docs.js` 那一則的
`noDownload: true`，`scripts/build-docx.mjs` 據此跳過不產檔，
`[slug].astro` 據此改印「為什麼不給」。要寫借貸關係的證明一律指向借據那一頁。
判準與「不重製中華郵政存證信函用紙」同一條：**產出的形式錯了，比不產出更糟**。

**離婚協議書是這一區量最大的一則，但它的風險在「以為簽完就辦好了」**（2026-08-28 加）：
民法第 1050 條的兩願離婚有**三個要件，缺一不可** —— 書面、二人以上證人之簽名、
**向戶政機關為離婚之登記**。只簽協議書而沒去登記，婚姻關係仍然存續；而且戶籍法第 34 條本文
要求兩願離婚的登記以**雙方當事人**為申請人，簽完到登記之間對方反悔就得走法院。
所以「登記與證人」獨立成一段、兩條檢核都是 critical，不藏在附註裡。
另外兩條：`divorce_child_arrangement`（critical，提到子女才觸發，民法第 1055 條第 1 項）、
`divorce_support_not_waivable`（warn）—— 民法第 1116-2 條明文扶養義務不因離婚受影響，
協議寫「他方不得再請求扶養費」拘束的只有父母之間，**未成年子女本人的請求權不受影響**，
寫成一次結清會誤導當事人。`divorce_property_remainder`（warn）對應第 1030-1 條。

**遺囑刻意不產出，另開 `/wills/` 一頁講清楚**（2026-08-28）：民法第 1190 條要的是
**自書遺囑全文**，打字列印、範本填空、請人代寫都不符合要件 —— 產一份排版整齊的 Word 給人
列印簽名，那份東西不會因為簽了名就變成自書遺囑。與不重製中華郵政存證信函用紙、
不自製公開發行公司股東會委託書同一個判準：**產出的形式錯了，比不產出更糟。**
那頁同時列五種遺囑方式的見證人人數（代筆遺囑是**三人**以上，比公證與密封都多）、
第 1198 條的見證人資格限制，以及特留分的**現行版本與 2027-02-17 起的新版**（見上面那節的坑）。

**在職證明書與服務證明書（離職證明）也在這個族群**（2026-08-26 加）：
勞動基準法第 19 條只寫「勞動契約終止時，勞工如請求發給服務證明書，雇主或其代理人不得拒絕」，
**沒有規定內容**——施行細則全文也查不到「服務證明」四個字。
唯一有法定必載清單的是拿去請領失業給付的用途：就業保險法第 25 條第 4 項
「應載明申請人姓名、投保單位名稱及離職原因」，所以有 `separation_reason`（critical）這條。
資遣、關廠、歇業、解散、破產宣告等屬非自願離職（同法第 11 條第 3 項），
**寫成「個人因素」會讓勞工請領不到失業給付** —— 這是這一區第二個「寫錯會害人」的地方。
⚠️ **市場用字是「非自願離職證明書」**（Bing exact 1,805，2026-08-28 量到）——
那不是另一種文件，是離職原因屬非自願時的這一份。此前站上一個字都沒有，標題已補。
勞保局書表下載專區有官方範本，頁面要指過去（有機關表格就用那一份，本區判準）。

**和解書是這一區風險最高的一種，另有兩條檢核**：

- `settlement_scope`（critical）：和解書必須有「拋棄範圍與保留事項」段，而且不能只寫
  「拋棄其餘一切請求」——要出現「僅就／限於／不包括／保留／除…外」這類界定字樣。
  依據：民法第 737 條（和解使當事人所拋棄之權利消滅）＋兩則實務對照 ——
  **臺灣新竹地方法院 110 年度簡上字第 111 號**：一份 3,000 元的和解書因為
  「並無其他損害賠償請求權保留之陳述或記載」，關掉了事後 1,253 萬元的請求；
  反面的**臺灣高等法院 108 年度上字第 904 號**則是因為和解書載明「僅就系爭機車損害」，
  人身損害才不在拋棄射程內。差別就在這一段有沒有寫、寫了什麼。
- `settlement_insurance`（warn）：內容涉及車禍時，應載明強制汽車責任保險給付是否含在和解金內。
  強制汽車責任保險法第 7 條、第 34 條第 1 項第 2 款：受害人可直接以書面通知保險人請求，
  不需加害人同意也不需先和解 —— 先簽和解等於把本來拿得到的錢當籌碼送掉。

`/private-documents/settlement-*` 兩頁上方有紅框警語（判決、強制險、保險人參與、
金保法第 24 條第 2 項的評議中心、刑法第 276 條過失致死非告訴乃論），
並勸使用者走鄉鎮市區調解委員會。**這幾段不要為了版面精簡刪掉。**

⚠️ **引用裁判前先驗當事人，不要只驗案號**（2026-08-27 的教訓，台灣端查出來的）：
**地方法院案號會跨院重複。** 用「105年度訴字第1513號」全文檢索確實中一筆臺灣高等法院判決，
但那是**士林地院**同案號的上訴審，案由「返還共有物」、當事人一個都對不上 ——
**逐字核對擋不住這種錯**，抄回來的每個字都是真的，錯在它不是這件事。
另一條：**「FJUD 查無」≠「沒有上訴審」**（可能未繳費被駁回、撤回上訴、和解、或裁判未公開），
查無就寫查無。**一審判決而上訴結果不明的，不要引用** —— 二審若翻掉，站上就是在教錯的事。
本主機取不到 FJUD 全文（查詢端點 `Connection reset`），要查走 `docs/TODO-FOR-TAIWAN.md` 的台灣端工單。

⚠️ **這一區的內容有法律後果，寫錯會害到使用者。** 已經踩過一次：原本寫「監理機關多半有
自己的制式委託書」，但道路交通安全規則第 16 條真正要求的是「代辦人身分證＋車主有效駕駛執照
或健保卡或護照」，一張委託書辦不成。**動這一區的文案前先查法條原文**，不要憑印象。

**切結書不是公文**：公文程式條例第 2 條的公文類別（令、呈、咨、函、公告、其他公文）裡沒有它，
行政院《文書處理手冊》全文也沒有「切結」二字 —— **沒有任何中央機關對切結書訂有通案格式**。
真正在管內容的是個別作用法規。由此得出這一區該不該下場的判準：
**該情境沒有機關表格 → 可以生成；有機關表格 → 那份表格的用字往往是法規逐字規定的，
自己生成等於讓案件被駁回。** 政府採購（工程會全國統一版）、地政（切結文字寫進條文）、
移工聘僱（勞動部五語官方版、聘僱許可必備）這三類一律指向機關，不要自己寫。

另外兩件已查證、寫在頁面上的硬事實：
- 「委託書」與「授權書」在台灣法制上是同一件事的不同叫法（公證法叫授權書、行政程序法叫委任書、
  土地登記規則與公司法叫委託書），官方表格自己也混用。
- **公開發行公司的股東會委託書不能自製**：用紙以公司印發者為限，否則代理表決權不予計算
  （公開發行公司出席股東會使用委託書規則第 2、22 條）。

## 三種客群（與應用端的網域架構對應）

- 機關 → 專屬子網域，**由服務方開通**，站上走 `/apply/` 申請表
- 小型受補助單位（社區發展協會、學校家長會、農會…）→ 共用 `app.ods.yao.care` **自助註冊**
- 一般民眾／個人或企業 → 共用 `app.ods.yao.care` **自助建立個人工作區**，撰寫民眾對機關書件或存證信函

## 公文正式格式的 Word 從哪來（不要手抄規範）

案例與空白範本的 Word 檔（`public/downloads/**.docx`）是 build 時產生的，版面數值**不是手打的**：

```bash
pnpm fetch:gov-template   # 只在規範改版時跑：抓官方原檔 → src/data/gov-format.json（要 commit）
pnpm build:docx           # 每次 build 自動跑：json + 案例資料 → public/downloads/*.docx
```

- `scripts/fetch-gov-template.mjs` 下載國發會檔案管理局的「政府文書格式參考規範(105年4月)」**ODT
  原始檔**（ODT 是 zip＋XML，量得到真值；同頁的 PDF／DOC 只能看），逐一解出令／函／公告／
  開會通知單／簽各欄位的字級、行距、縮排、段距與頁面邊界，寫成 `src/data/gov-format.json`。
  條文與範例檔打架時以條文為準（腳本會印出修正了哪幾項）。
- **本主機 IPv6 到 `archives.gov.tw` 不通**，腳本已固定 `curl -4`。
- `scripts/lib/docx.mjs` 是自幹的最小 OOXML 產生器（zip 也是自己寫的），**不引任何 npm 相依** ——
  CI 不必裝 LibreOffice，靜態站也不必為了 zip 引前端函式庫。
- **存證信函不重製郵局用紙**：中華郵政明文「請依所提供之格式使用，變更樣式內容者，不予收寄」。
  站上只產「內文」，並照其〈使用說明〉設定英數全形、字體 18、固定行高 34pt 靠左、字元間距 2.9pt，
  使用者貼進官方用紙就會落在格子內；用紙本身給官方連結。
- `public/downloads/` 是產物，已 gitignore；`src/data/downloads.json`（下載清單）要 commit，
  頁面靠它產生連結。
- **`downloads.json` 有五群**：`cases`／`citizens`／`private`／`templates`（依文別分三族群的空白範本）
  與 **`extras`**（2026-09-27 加：不是公文、只沿用同一套紙張與字級的表單與對照表 ——
  領據空白、領據範例、數字國字大寫對照表）。`extras` **刻意不併進 `templates`**：
  `/templates/` 把那個陣列依文別分成機關／民眾／民間三區，領據與對照表都不屬於任何一區。
  產生器在 `scripts/lib/reference-docs.mjs`，**也刻意不塞進 `gov-format.mjs`** ——
  領據的通案規定在《政府支出憑證處理要點》第四點、對照表根本不是一種文書，
  混進去會讓下一個人以為它們的版面也有規範的出處。
- **領據的欄位定義在 `src/data/receipt.js`，網頁與 Word 吃同一份**（同 `meeting.js`／`note.js`
  的作法）；對照表的換算值走 `src/data/uppercase-number.js`（有 `pnpm check:numbers` 守邊界案例）。
  **不要在腳本裡另抄一份**，那種漂移不會有畫面異常。
- ⚠️ **便簽在手冊裡有名稱、在規範裡沒有樣式**（2026-11-21 對照 104 年 7 月版 PDF 更正：
  原本這裡寫「手冊全文查無便簽」是錯的）。手冊第 15 點第 1 款第 6 目(7)「箋函或便簽：以個人或單位名義
  於洽商或回復公務時使用」，第 45 點第 4 款也允許內部單位以書函或便簽洽辦。機關裡另把「案情簡單、
  不分段、以條列方式簽擬」的簽叫便簽，那種寫法的依據是簽的作法（簽稿併陳可條列式簽擬）。
  結構取自臺北市政府法規查詢系統「附件四、便簽格式」實檔，產生器是 `gov-format.mjs` 的 `briefSign()`。
  **頁面與檔案內的說明一律不得寫成「依規範第某點」** —— 沒有那一點。
  另外 `/templates/` 的 `OFFICIAL_TYPES` 要含「便簽」，少了它會掉進「民眾書件空白範本」那一區。
- 新增一群可下載的檔時，`scripts/lib/lastmod.mjs` 的 `SECTION_DATA` 要把該頁那一段補上
  `downloads.json` 與資料來源（`receipt`／`numbers` 兩段就是 2026-09-27 補的）——
  否則換了檔卻沒有任何訊號告訴 Google 那一頁動過。

## 無障礙：這站已經過的兩關（2026-08-20）

- **跳過導覽**：導覽列有 25 個連結（查法 `curl -s https://www.ods.yao.care/ | grep -o '<a ' | wc -l` 之類，
  或直接數 `<header>` 內的 `<a>`）。沒有 skip link 的話，純鍵盤與螢幕閱讀器使用者每進一頁都要
  tab 過那一整排才碰得到內文。`BaseLayout` 的 `.skip-link` 指向 `#main`，
  **每一頁的 `<main>` 都要有 `id="main"`** —— 這件事由 `pnpm check:anchors` 自動守門（它驗所有同頁錨點都有落點）。
  樣式用 `left: -9999px` 移出畫面而不是 `display:none`，後者鍵盤聚焦不到，等於沒做。
- **色彩對比**：`pnpm check:contrast` 讀 `variables.css` 的 hex fallback，算 15 組實際成對出現的
  前景／背景，未達 WCAG AA 內文 4.5:1 就擋 build。**新增會成對出現的顏色時，同一回合把它加進那支的 `PAIRS`。**
  改顏色時 hex 與 oklch 兩份要一起改（同一個顏色的兩種寫法，守門只讀得到 hex 那份）。

- **動態內容的播報與焦點**（2026-08-26 補）：`CaseDemo` 的「產生草稿」原本只有視覺變化 ——
  分段進度是直接改 `textContent`、結果出來只 `scrollIntoView`，
  **螢幕閱讀器與純鍵盤使用者從頭到尾不知道發生了什麼事**。現在：
  進度區是 `role="status" aria-live="polite"`（進度條 `aria-hidden`，免得逐格報數字）、
  步驟列的當下那一步標 `aria-current="step"`（走到哪不能只靠顏色）、
  草稿產好時焦點移到結果標題（`[data-result-heading] tabindex="-1"`）。
  ⚠️ **live region 的內容在 `hidden` 容器裡不會被播報**，所以 JS 的順序必須是「先 unhide 再改字」，
  改那段時不要把順序調換。

沒做的：**螢幕閱讀器實測**（VoiceOver／NVDA 實際聽一遍，本主機沒有）。要做機關採購的無障礙檢核前先補。

## 追蹤事件怎麼實測（不污染 GA4、不寄出假申請）

`file_download`／`cta_click`／`generate_lead` 這幾支自訂事件，**一個 JS 錯誤就會全部靜默死掉，
帳面上完全看不出來**（GA4 只會顯示「這個事件沒有資料」，跟「還沒有人點」長得一模一樣）。
2026-08-20 用無頭瀏覽器實測過一次，四支都正常、無 JS 錯誤。要重測：

本站刻意不裝 playwright（零 npm 相依），借別的 repo 的：**把探針放進那個 repo 再執行**，
不能只 `cd` 過去跑外部路徑的檔（ESM 的套件解析看的是檔案本身的位置，不是 cwd）。

⚠️ **playwright 在 `/root/seo-ops/node_modules`，不在 `www.yao.care`**（2026-08-26 實查；
`www.yao.care/package.json` 的相依裡沒有它，`scripts/ga-event-probe.mjs` 那支現在跑不動）。
瀏覽器在 `/root/.cache/ms-playwright`。探針放 `/root/seo-ops/` 底下、跑完刪掉。
本機測 `dist` 用 `python3 -m http.server 8899 --bind 127.0.0.1`，
**用完一定 kill 並 `ss -lntp | grep 8899` 確認**（主機紅線：自己起的背景 server 一定要收）。

```js
// 兩個攔截缺一不可，否則會把假資料灌進正式 Property、或真的寄出一封申請信
await ctx.route('**://*.google-analytics.com/**', async (r) => { record(r.request()); await r.abort(); });
await ctx.route('**://ods-apply-form.lightman-chang.workers.dev/**',
  (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
```

參考現成的：`/mnt/yao-care/www.yao.care/scripts/ga-event-probe.mjs`（那支沒有攔截，會真的送出，別直接對 ODS 用）。

## 常用指令

```bash
pnpm dev              # 開發（起了就要記得 kill，主機紅線）
pnpm build            # 守門一長串，實際內容以 package.json 的 scripts.build 為準（別在這裡抄第二份，會過期）
pnpm check:contrast   # 只跑色彩對比守門（不需要 dist）
pnpm check:anchors    # 只跑錨點守門（要先有 dist/）
pnpm check:og         # 只跑分享圖守門（要先有 dist/）
pnpm check:inlinks    # 只跑內鏈守門（要先有 dist/）
pnpm check:copy       # 只跑去 AI 味文案守門（要先有 dist/）
pnpm check:numbers    # 只跑國字大寫換算守門（不需要 dist）
pnpm gen:brand        # 重產站徽與分享圖（改標題或改品牌色後，需 python3 pillow + noto CJK）
pnpm check:design
pnpm check:content:all
pnpm check:zh-hant    # 只跑簡體字守門
pnpm build:docx       # 只重烘 Word（改案例資料或版面後）
pnpm fetch:gov-template  # 規範改版才跑（會連外網，需 IPv4）
pnpm gen:gov-terms       # 文書處理手冊改版才跑（會連外網，需 pdftotext）
pnpm gen:ai-guidance     # 生成式 AI 參考指引改版才跑（會連外網，需 pdftotext）
pnpm gen:voucher-rule    # 政府支出憑證處理要點改版才跑（會連外網，需 pdftotext）
pnpm gen:travel-rule     # 國內出差旅費報支要點改版才跑（會連外網，需 pdftotext）
pnpm gen:laws            # 民法／戶籍法／人工智慧基本法條文（會連外網；自動避開尚未施行的條文）
pnpm gen:simplified-set  # 重產簡體字集合（只在來源資料改版時，需 python3 opencc）
```

## 待辦（接手時從這裡開始）

> **2026-08-26 收工的完整交接在 `docs/HANDOVER-2026-08-26.md`** ——
> 沒做完的、卡在哪、以及**刻意不做而且不要再重新分析一次的**（含各字的量與理由），
> 都在那份。下面這幾條是長期性的。

1.–4. ~~repo／Pages／deploy workflow／Worker~~：**都已完成**（見上方里程碑表；
   現況一律指令查）。維運備忘：Cloudflare 授權在 `~/.config/.wrangler/`（`whoami` 可查）、
   CF 帳號寫死在 `wrangler.jsonc` 的 `account_id`；輪替 Brevo 金鑰：
   `cd workers/apply-form && npx wrangler secret put BREVO_API_KEY`（HTTP API 金鑰
   `xkeysib-…`，與 SMTP 密碼不同種，副本在 secrets.md § SMTP）
5. ~~Phase 4–5：Slack 頻道、GA4/GSC 授權、seo-ops 納管~~：**已接通**（2026-08-17，見里程碑）。
   備忘：**每站要自己的 GCP 專案與 SA，絕不可複製別站金鑰**；本站目前沿用共用 SA。
   ⚠️ **但本站不是可以單獨隔離的租戶**：`gscSiteUrl` 是 `sc-domain:yao.care`、
   `ga4PropertyId` 是 yao.care 的 `242590219`，靠 `gscPageFilter`／`ga4HostFilter` 切數字 ——
   本站沒有自己的 GSC 與 GA4 資源，給它一把新 SA 不會縮小爆炸半徑。
   🅤 **2026-08-26 用戶拍板：不為本站另開 GSC／GA4 資源**，隔離綁在 `yao.care` 一起做，
   **不要再提案**。`identity-audit --site ods.yao.care` 那個
   「✗ GSC 看不到 www.ods.yao.care」是判準的假警報，不是權限缺口
6. ~~民間書件（委託書、授權書、切結書、聲明書、和解書）~~：**已全部上線**
   （2026-08-26，`private` 族群，8 則範例，見上面那節）。
   下一輪的候選見 `docs/keyword-validation/2026-08-26-demand.md` 第五之二節。
   **領據**（`/receipt/`）與**職場證明**（在職證明、離職證明書）都已做。
   **借據**也已做（本票**只出網頁、不出 Word**，見上面那節的 🅤 與反轉紀錄）。
   剩下沒做的：租賃契約（內政部已有制式範本與應記載事項，重做價值低）、
   同意書（312，語意太泛看不出意圖）
6b. ~~**國內出差旅費報支要點**（1,034）~~：**已上線** `/travel-expense/`（2026-08-26 晚）。
   交接文件第二節卡在「找不到可抓的來源」，四條路試完只有臺北市政府主計處彙編本可用，
   見上面「官方條文一律抓取產生」那節的坑。它與第五節那批「有量但不做」的法規字的差別
   （不在全國法規資料庫、對手全是 PDF、接得上站上既有的三頁）寫在
   `docs/keyword-validation/2026-08-26-demand.md` 第七節
7. ~~**站外連結只有 `www.yao.care/ai/ods/` 一條**~~ 🅤 **用戶拍板不做（2026-08-20 指示、
   2026-08-26 再次確認），不要再提案**。逐頁 URL Inspection 顯示 Google 對每頁認得的
   `referringUrls` 是 0～2 —— 這是曝光低的真實因素之一，而且不是內容能解的，
   但站外訊號那一組（媒體投稿、awesome list、社群回答）用戶明示先不走，
   等用戶主動說要走。判準原文在 seo-ops 的 `sites/ods.yao.care.json` `_status`。
8. ~~「公告」的主旨該不該強制期望語~~：**已處理**（2026-08-26，用戶拍板）。
   判準不是「實務上常怎麼寫」，是手冊本身——「十九、(三)」只要求公告主旨扼要敘述
   公告之目的及要求，附錄 6 的兩則官方範例主旨也都沒有期望語。應用端已把
   `subject_expectation` 從公告的檢核裡移除（公告 23 條），`/checks/` 有專節說明。
   **這類「規則對某文別適不適用」的問題，去翻手冊的分段要領與附錄 6 的作法舉例，
   不要憑印象**

## 每頁獨有內容（2026-10-03 起）

收錄從 66/66 掉到 28/66（Crawled - currently not indexed），技術面排除後判定為頁面高度模板化。
因此：(1) 逐條檢核清單、下載版面說明、同族群導言這些頁間重複區塊縮成摘要＋連到單一頁
（`/checks/`、`/templates/`；本票與開會通知單的檢核照舊全列，那是該頁獨有）；
兩則和解書共用的判決段只留在車禍那則、借據的本票八款改連本票那則。
(2) 新增一頁一檔的獨有內容：`src/data/unique/<網址路徑>.json`（首頁 `home.json`），
由 `src/components/UniqueContent.astro` 渲染，欄位空就不出現；FAQ 會併進該頁 FAQPage。
欄位規格、字數、出處格式（法條只收全國法規資料庫 LawSingle）、判決字號必附司法院連結、AI 腔與簡體字
都由 `node scripts/check-unique.mjs [檔]` 單檔驗（已串進 build）；加 `--online` 會實際打開每條連結、
核對條號與 quote 逐字。sitemap `lastmod` 會吃該頁自己的 unique 檔。
示範頁：`src/data/unique/cases/noise-petition-reply.json`。

**2026-10-04 複查：不是模板頁的問題，是全站被降級。** 逐頁 URL Inspection 66/66 全部
Crawled - currently not indexed（首頁、/apply/、/security/ 這些沒有模板的頁也一樣），
canonical 與宣告一致、robots／抓取全正常；GSC 每日曝光 09-28～30 每天 360–740，
10-01 掉到 26、10-03 剩 1，期間（09-27～10-02）站上沒有任何部署，與 Google 9 月 spam update（09-24 起）重疊。
頁間相似度實測（8 字 shingle Jaccard，main 內文）最高 0.30，沒有近似頁。
66 頁有 39 頁最後爬取還停在 8 月，10-03 補的獨有內容當時一頁都還沒被重爬。
所以獨有內容是必要但不夠的處置，**不要再用「再補一批內容」回應這個訊號**，判讀等 Google 重爬與 update 結束。

**2026-10-04 用戶拍板縮收錄範圍**（GSC 人工判決處罰、安全性問題皆「未偵測到任何問題」，判定為演算法降級）。
單一來源是 `src/data/indexing.js`，`astro.config.mjs`（sitemap filter、redirects）與 `BaseLayout`（robots meta）都讀它：
- **noindex**：民間書件明細頁全部＋`/wills/`，`noindex, follow`、不進 sitemap，頁面與站內連結照舊；
  入口頁 `/private-documents/` 保留收錄。robots.txt 不能擋這些路徑，否則 Google 看不到 noindex。
- **合併**：資料上標 `mergedInto`（`cases.js`／`private-docs.js`），被併的不產頁，內容由
  `src/components/MergedVariant.astro` 在主頁 `#v-<slug>` 段落呈現（全文、獨有內容、問答併進 FAQPage、Word 檔）。
  列表與內鏈一律用 `LISTED_CASES`／`LISTED_PRIVATE_DOCS`；`/templates/` 是全站 Word 入口，照樣列被併那份、連到主頁段落。
  GitHub Pages 沒有伺服器端 301，舊網址用 Astro `redirects` 產的轉址頁（meta refresh 0 秒＋canonical＋noindex）；
  `check:inlinks`／`check:og` 會跳過這種轉址頁。
- 重新開放的條件寫在 seo-ops `playbooks/ods.yao.care.md` 的 strategy 區塊。

**2026-11-15 用戶拍板「原地收斂＋補強」：收錄改成白名單**（決定紀錄與逐頁理由：`docs/decisions/2026-11-15-index-scope.md`）。
- `src/data/indexing.js` 的 `INDEXED_PATHS` 是唯一收錄清單，**不在清單上的頁一律 `noindex, follow`、不進 sitemap**
  （上面 10-04 那條「民間書件明細＋/wills/」的黑名單已被這份白名單涵蓋）。**新增頁面預設就是 noindex**；
  要加進白名單是範圍變更，先問用戶。`pnpm check:index-scope`（build 內）擋白名單打錯字、帶 noindex 或與 sitemap 不一致。
  現在收錄哪些頁：`curl -s https://www.ods.yao.care/sitemap-0.xml | grep -o '<loc>[^<]*'`。
- **一次性收斂，做完就停：之後不要再批次改這個站的內容或收錄範圍**，等 Google 重新評估。
- **2026-12-06 起白名單外的頁只對 Google noindex**（`<meta name="googlebot" content="noindex, follow">`，`robots` 只留 `max-image-preview:large`；404 頁仍是 `robots` noindex）。
  收錄範圍對 Google 不變；改的原因是 10 月後本站搜尋進站幾乎全是 Bing／Yahoo，`robots` noindex 連它們一起擋。
  要比對某一頁現在對誰 noindex：`curl -s <網址> | grep -o '<meta name="\(robots\|googlebot\)"[^>]*>'`。
- `/writing/`、`/ai-official-document/` 的參考指引一節、`/receipt/` 的條文段已改寫成實務說明＋點次，
  **不要再把 `gov-terms.json`／`ai-guidance.json`／`voucher-rule.json` 的條文整份灌回頁面**（照抄比例過高是被降級的推測原因之一）。
  上面「官方條文一律抓取產生」那節仍成立：要引原文就從 JSON 取，只是只引必要的那一句。
- `/about-content/`（這些內容怎麼產生）從頁尾連入，寫的是實情：AI 起草、程式核對了什麼、**目前沒有具名法律審稿**。
  有真人審稿之前，那一節不要改寫成有。
- 作者／審稿人資料在 `src/data/editorial.js`（`Byline.astro` 顯示、BaseLayout 補 JSON-LD），**空值不顯示，目前刻意全空**。
  只能填用戶提供、真實存在、同意具名的人；**不得捏造姓名、頭銜或證照**。

## 2026-12 改版（全站）

- 全站同一套語彙：墨青桌面攤一張公文、2px 墨線表單、楷體寫條文與欄名、朱磚當批改的筆、直角。首頁與 `/cases/` 是 scoped 版面；
  其他頁的 `<main>` 掛 `class="in"`，共用樣式（`.band`／`.in-form`／`.in-files`／`.in-rail`…）在 `global.css`。
- 說明頁走 `ArticlePage`：`sheets`（頁首攤開的公文，`sheet-images.json` 的 id）、`<PageToc slot="toc">`、滿版橫帶放 `slot="after"`。
  頁首元件是 `PageTop`。`UniqueContent` 的每一段都是滿版橫帶，不能放進 `.prose`。
- `Typeset.astro` 在輸出後處理內文：三欄以上的表格手機改成逐列直排（要維持表格就加 `class="keep"`）、h2 依標點切段換行。只加標籤與屬性，不動文字。
- 自架字型是**子集**（`scripts/gen-fonts.py`）：主檔收首頁與 `/cases/` 的字；內頁多出來的字切成 `ods-{kai,head}-<n>.woff2`，
  `@font-face` 由腳本寫進 `global.css` 的標記區。改標題、公文或條文後，build 完重跑（沒重跑不會缺字，只是新字落回系統字型）：
  `PLAYWRIGHT=… node scripts/collect-font-chars.mjs dist <字表.json>` → `python3 scripts/gen-fonts.py <TW-Kai.ttf> <NotoSansCJKtc-Black.otf> --inner <字表.json>`。
- 公文縮圖 `public/img/sheets/` 與清單 `src/data/sheet-images.json` 由 `scripts/gen-sheet-images.mjs` 產生、要 commit（可只給幾個 id 重跑）。
  **重烘案例資料、新增案例或改空白範本後要重跑**：缺圖會擋 build，內容過期不會有任何警告。
  圖上的虛構姓名要遮成○：新範例出現新姓名時加進 `src/data/sheet.js` 的 `NAMES`。**本票不產圖**（同「不給 Word 檔」的理由）。
  空白範本的段名在 `scripts/lib/blank-templates.mjs`，Word 與縮圖共用。
- 照片與字型的來源、授權：`docs/design-2026-12-credits.json`。
