/**
 * 申請試用表單收單 Worker。
 *
 * 為什麼要有它：站台託管在 GitHub Pages，純靜態、收不了 POST。這支 Worker 只做一件事——
 * 收表單、寄信到 service@yao.care。刻意與應用（ods.yao.care）解耦：行銷站不必等應用上線就能收單，
 * 應用出事也不影響收單。
 *
 * 需要的 secret（`npx wrangler secret put <名稱>`）：
 *   BREVO_API_KEY   Brevo 的 HTTP API 金鑰（xkeysib-…）。⚠ 與 secrets.md 記的 SMTP 密碼（xsmtpsib-…）不同，
 *                   要在 Brevo 後台 SMTP & API → API Keys 另外產生一把。
 *
 * 環境變數（wrangler.jsonc 的 vars）：
 *   TO_EMAIL        收件信箱
 *   FROM_EMAIL      寄件人。必須是 Brevo 已驗證的 sender —— 2026-08-14 定案用 service@weiqi.kids
 *                   （此 Brevo 帳號唯一驗證過的身分；yao.care 未做 Brevo 網域驗證，DMARC p=reject
 *                   會讓未簽章的信被拒收）。這是寄給服務方自己的內部通知，寄件人品牌無妨；
 *                   回信對象靠 replyTo（填表人）。
 *   ALLOWED_ORIGIN  只接受這個來源；沒帶 Origin 或不符一律 403（2026-12-07 起，原本沒帶 Origin 會跳過檢查）
 *   TURNSTILE_REQUIRED  "1" 時沒有通過 Turnstile 的請求一律 403
 *
 * 其他 secret／binding：
 *   TURNSTILE_SECRET  Turnstile widget「www.ods.yao.care apply form」的 secret（CF 帳號 Lightman；
 *                     只存在 Worker secret，要換就用 API 輪替 widget secret 後重新 `wrangler secret put`）
 *   APPLY_LIMITER     Cloudflare Rate Limiting binding，以 CF-Connecting-IP 為 key，每 IP 每分鐘 3 次
 *
 * 2026-12-07 資安修補的背景：原本沒有 Turnstile、沒有限流、沒帶 Origin 就略過來源檢查，
 * 任何人用 curl 就能透過 Brevo 無限寄信。
 */

const MAX_BODY = 16 * 1024;
const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

const FIELDS = [
  { key: 'org', label: '機關全銜', required: true, max: 100 },
  { key: 'contact', label: '聯絡人', required: true, max: 60 },
  { key: 'email', label: '電子郵件', required: true, max: 120 },
  { key: 'phone', label: '聯絡電話', required: false, max: 40 },
  { key: 'scale', label: '職稱或課室', required: false, max: 40 },
  { key: 'note', label: '需求說明', required: false, max: 2000, multiline: true },
];

// 單行欄位不准有任何控制字元（含 \r \n）：org 進主旨、contact 進 replyTo 名稱，
// 換行是 header 注入的入口。多行欄位只放行 \n 與 \t。
const CONTROL_SINGLE = /[\u0000-\u001f\u007f\u2028\u2029]/;
const CONTROL_MULTI = /[\u0000-\u0008\u000b-\u001f\u007f\u2028\u2029]/;
// 只收一個位址：不准逗號、分號、空白、角括號、引號 —— 這些都能把一個欄位變成多個收件者
const EMAIL = /^[A-Za-z0-9._%+-]{1,64}@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/;

function cors(origin, allowed) {
  const headers = { 'access-control-allow-methods': 'POST, OPTIONS', 'access-control-allow-headers': 'content-type', vary: 'origin' };
  if (origin && origin === allowed) headers['access-control-allow-origin'] = origin;
  return headers;
}

function json(body, status, headers) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...headers },
  });
}

function validate(body) {
  const values = {};
  for (const f of FIELDS) {
    const rawValue = body[f.key];
    if (rawValue !== undefined && rawValue !== null && typeof rawValue !== 'string') {
      return { error: 'bad_field', field: f.key };
    }
    const v = (rawValue ?? '').trim();
    if (f.required && !v) return { error: 'missing_field', field: f.key };
    if (v.length > f.max) return { error: 'too_long', field: f.key };
    if ((f.multiline ? CONTROL_MULTI : CONTROL_SINGLE).test(v)) return { error: 'bad_field', field: f.key };
    values[f.key] = v;
  }
  if (!EMAIL.test(values.email)) return { error: 'bad_email', field: 'email' };
  if (/[<>"]/.test(values.contact)) return { error: 'bad_field', field: 'contact' };
  return { values };
}

async function verifyTurnstile(token, ip, env) {
  if (typeof token !== 'string' || !token || token.length > 2048) return false;
  if (!env.TURNSTILE_SECRET) {
    console.error('turnstile_secret_missing');
    return false;
  }
  const form = new FormData();
  form.append('secret', env.TURNSTILE_SECRET);
  form.append('response', token);
  if (ip) form.append('remoteip', ip);
  try {
    const res = await fetch(SITEVERIFY, { method: 'POST', body: form });
    const out = await res.json();
    if (!out.success) {
      console.warn('turnstile_failed', JSON.stringify(out['error-codes'] ?? []));
      return false;
    }
    const expectedHost = new URL(env.ALLOWED_ORIGIN ?? 'https://www.ods.yao.care').hostname;
    if (out.hostname && out.hostname !== expectedHost) {
      console.warn('turnstile_bad_hostname', out.hostname);
      return false;
    }
    return true;
  } catch (err) {
    console.error('turnstile_error', String(err));
    return false;
  }
}

export default {
  async fetch(request, env) {
    const allowed = env.ALLOWED_ORIGIN ?? 'https://www.ods.yao.care';
    const origin = request.headers.get('origin');
    const headers = cors(origin, allowed);

    // 沒帶 Origin（curl、伺服器腳本）或來源不符，一律拒絕 —— 這支端點只給本站的表單用
    if (origin !== allowed) return json({ error: 'bad_origin' }, 403, headers);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
    if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405, headers);

    // Origin 可以偽造，所以限流與 Turnstile 才是真正的閘門
    const ip = request.headers.get('cf-connecting-ip') ?? 'unknown';
    if (!env.APPLY_LIMITER) {
      console.error('rate_limiter_missing');
      return json({ error: 'unavailable' }, 503, headers);
    }
    const { success } = await env.APPLY_LIMITER.limit({ key: ip });
    if (!success) return json({ error: 'rate_limited' }, 429, { ...headers, 'retry-after': '60' });

    const type = request.headers.get('content-type') ?? '';
    if (!type.toLowerCase().startsWith('application/json')) return json({ error: 'bad_content_type' }, 415, headers);

    const declared = Number(request.headers.get('content-length') ?? 0);
    if (declared > MAX_BODY) return json({ error: 'too_large' }, 413, headers);
    const raw = await request.text();
    if (raw.length > MAX_BODY) return json({ error: 'too_large' }, 413, headers);

    let body;
    try {
      body = JSON.parse(raw);
    } catch {
      return json({ error: 'bad_json' }, 400, headers);
    }
    if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'bad_json' }, 400, headers);

    // 蜜罐：真人看不到這個欄位，填了就是機器人。靜默回 200，不讓對方知道被擋。
    if (body.website) return json({ ok: true }, 200, headers);

    const checked = validate(body);
    if (checked.error) return json({ error: checked.error, field: checked.field }, 400, headers);
    const { values } = checked;

    const token = body['cf-turnstile-response'];
    if (env.TURNSTILE_REQUIRED === '1' || token) {
      if (!(await verifyTurnstile(token, ip, env))) return json({ error: 'turnstile_failed' }, 403, headers);
    }

    const lines = FIELDS.map((f) => `${f.label}：${values[f.key] || '（未填）'}`);
    lines.push('', `來源：${origin}`, `時間：${new Date().toISOString()}`);

    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': env.BREVO_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({
        sender: { name: '公文 AI 申請表單', email: env.FROM_EMAIL ?? env.TO_EMAIL },
        // 收件者固定是站方信箱，填表人的位址只會進 replyTo
        to: [{ email: env.TO_EMAIL }],
        replyTo: { email: values.email, name: values.contact },
        subject: `【申請試用】${values.org}`,
        textContent: lines.join('\n'),
      }),
    });

    if (!res.ok) {
      // 不把上游錯誤細節回給瀏覽器，但要留在 Worker 日誌裡可查
      console.error('brevo_failed', res.status, await res.text());
      return json({ error: 'send_failed' }, 502, headers);
    }

    return json({ ok: true }, 200, headers);
  },
};
