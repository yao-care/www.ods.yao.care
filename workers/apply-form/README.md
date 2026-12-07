# ods-apply-form

申請試用表單的收單端點。GitHub Pages 是純靜態、收不了 POST，這支 Worker 負責收表單並寄到 `service@yao.care`。

與應用（`ods.yao.care`）刻意解耦：行銷站不必等應用上線就能收單。

## 部署

這台主機的 Cloudflare 授權**存在**（wrangler OAuth token 在 `~/.config/.wrangler/`；
現況用 `npx wrangler whoami` 查，不要相信文件——2026-08-14 前的版本誤寫成沒有授權）。部署：

```bash
cd workers/apply-form
npx wrangler secret put BREVO_API_KEY   # 貼上 Brevo 的 HTTP API 金鑰
npx wrangler deploy
```

部署後把 `workers.dev` 或自訂網域的網址填進 `src/pages/apply/index.astro` 的 `ENDPOINT`。

## BREVO_API_KEY 從哪來

⚠ **不是** `/root/.claude/secrets.md` 記的那個 SMTP 密碼（`xsmtpsib-…`）。
Brevo 的 HTTP API 用另一種金鑰（`xkeysib-…`），要到 Brevo 後台
SMTP & API → API Keys 另外產生一把。Worker 不能直接講 SMTP，所以走 HTTP API。

## 行為

- 只接受 `POST`；`Origin` 必須是 `ALLOWED_ORIGIN`，**沒帶 Origin 也是 403**（2026-12-07 起）
- 限流：`ratelimits` binding `APPLY_LIMITER`，以 `CF-Connecting-IP` 為 key，每分鐘 3 次，超過回 429。
  ⚠ Cloudflare 原生限流是各機房各自計數、最終一致，實測連發時會放行超過 3 次，只能當輔助；真正的閘門是 Turnstile
- Turnstile：widget「www.ods.yao.care apply form」（CF 帳號 Lightman），site key 寫在 `src/pages/apply/index.astro`，
  secret 只在 Worker secret `TURNSTILE_SECRET`。`TURNSTILE_REQUIRED=1` 時沒帶或沒通過的請求一律 403。
  本機 wrangler OAuth 有 `challenge-widgets.write`，可用 API 管理 widget／輪替 secret
- 只收 `application/json`，body 上限 16 KB
- 蜜罐欄位 `website`：真人看不到，填了就靜默回 200（不告訴機器人被擋）
- 必填 `org`、`contact`、`email`；各欄有長度上限；單行欄位不准有控制字元（擋換行注入）；
  `email` 只收單一位址（逗號、分號、空白、角括號都拒絕）；收件者固定 `TO_EMAIL`，填表人位址只進 `replyTo`
- 寄出時 `replyTo` 設成填表人，回信直接回得到
