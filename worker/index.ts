interface Env {
  ASSETS: Fetcher;
  LICENSES: KVNamespace;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  PRO_API_KEY?: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_PRICE_PRO_MONTHLY?: string;
  STRIPE_PRICE_CREDIT_PACK?: string;
  STRIPE_MANAGED_PAYMENTS?: string;
}

interface AiCropRequest {
  imageBase64: string;
  mimeType?: string;
  prompt: string;
  aspectRatio?: string;
}

interface CheckoutRequest {
  plan: 'credit_pack' | 'pro_monthly';
  returnPath?: string;
}

interface LicenseRecord {
  key: string;
  plan: 'credit_pack' | 'pro_monthly';
  creditsRemaining: number;
  monthlyResetMonth?: string;
  email?: string;
  customerId?: string;
  subscriptionId?: string;
  sessionId: string;
  active: boolean;
  createdAt: string;
}

interface StripeSession {
  id: string;
  url?: string;
  status?: string;
  payment_status?: string;
  mode?: string;
  customer?: string;
  subscription?: string;
  customer_details?: { email?: string | null };
  metadata?: Record<string, string>;
  line_items?: { data?: Array<{ price?: { id?: string } }> };
}

const FREE_DAILY_LIMIT = 3;
const CREDIT_PACK_AMOUNT = 500;
const PRO_MONTHLY_AMOUNT = 1500;
const MAX_BASE64_BYTES = 360_000;
const STRIPE_API_VERSION = '2026-04-22.dahlia';
const SITE_ORIGIN = 'https://onlineimagecropper.com';

function jsonResponse(data: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-Pro-Key',
      'X-Content-Type-Options': 'nosniff',
      ...extraHeaders,
    },
  });
}

function generateLicenseKey(plan: 'credit_pack' | 'pro_monthly'): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return `oic_${plan === 'pro_monthly' ? 'pro' : 'cr'}_${hex}`;
}

function currentMonthKey(): string {
  return new Date().toISOString().slice(0, 7); // YYYY-MM
}

async function stripeRequest(
  env: Env,
  path: string,
  options: { method?: 'GET' | 'POST'; params?: URLSearchParams } = {},
): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
  if (!env.STRIPE_SECRET_KEY) {
    return { ok: false, status: 503, data: { error: { message: 'Stripe secret key not configured.' } } };
  }

  const method = options.method || 'GET';
  const headers: Record<string, string> = {
    Authorization: `Bearer ${env.STRIPE_SECRET_KEY}`,
    'Stripe-Version': STRIPE_API_VERSION,
  };
  let body: string | undefined;
  if (method === 'POST' && options.params) {
    headers['Content-Type'] = 'application/x-www-form-urlencoded';
    body = options.params.toString();
  }

  const res = await fetch(`https://api.stripe.com${path}`, {
    method,
    headers,
    body,
  });

  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  return { ok: res.ok, status: res.status, data };
}

async function resolveLicense(env: Env, rawKey: string): Promise<{
  kind: 'none' | 'master' | 'kv';
  valid: boolean;
  record?: LicenseRecord;
  remaining: number;
  plan?: string;
}> {
  const key = rawKey.trim();
  if (!key) return { kind: 'none', valid: false, remaining: 0 };

  if (env.PRO_API_KEY && key === env.PRO_API_KEY) {
    return { kind: 'master', valid: true, remaining: 9999, plan: 'pro_master' };
  }

  const raw = await env.LICENSES.get(`license:${key}`);
  if (!raw) return { kind: 'none', valid: false, remaining: 0 };

  let record: LicenseRecord;
  try {
    record = JSON.parse(raw) as LicenseRecord;
  } catch {
    return { kind: 'none', valid: false, remaining: 0 };
  }

  if (!record.active) {
    return { kind: 'kv', valid: false, record, remaining: 0, plan: record.plan };
  }

  // Monthly subscription allowance refresh check
  if (record.plan === 'pro_monthly') {
    const thisMonth = currentMonthKey();
    if (record.monthlyResetMonth !== thisMonth && record.subscriptionId && env.STRIPE_SECRET_KEY) {
      const subRes = await stripeRequest(
        env,
        `/v1/subscriptions/${encodeURIComponent(record.subscriptionId)}`,
      );
      if (subRes.ok) {
        const subStatus = String(subRes.data.status || '');
        if (subStatus === 'active' || subStatus === 'trialing') {
          record.creditsRemaining = PRO_MONTHLY_AMOUNT;
          record.monthlyResetMonth = thisMonth;
          await env.LICENSES.put(`license:${key}`, JSON.stringify(record));
        } else if (subStatus === 'canceled' || subStatus === 'unpaid' || subStatus === 'incomplete_expired') {
          record.active = false;
          record.creditsRemaining = 0;
          await env.LICENSES.put(`license:${key}`, JSON.stringify(record));
          return { kind: 'kv', valid: false, record, remaining: 0, plan: record.plan };
        }
      }
    }
  }

  return {
    kind: 'kv',
    valid: true,
    record,
    remaining: Math.max(0, record.creditsRemaining),
    plan: record.plan,
  };
}

async function handleCreateCheckout(request: Request, env: Env): Promise<Response> {
  if (request.method === 'OPTIONS') return jsonResponse({ ok: true });
  if (request.method !== 'POST') return jsonResponse({ error: 'Method not allowed' }, 405);

  if (!env.STRIPE_SECRET_KEY) {
    return jsonResponse(
      {
        error: 'Stripe checkout is almost ready — STRIPE_SECRET_KEY is not configured on this Worker yet.',
        configured: false,
      },
      503,
    );
  }

  let body: CheckoutRequest;
  try {
    body = (await request.json()) as CheckoutRequest;
  } catch {
    return jsonResponse({ error: 'Invalid JSON payload' }, 400);
  }

  const plan = body.plan === 'pro_monthly' ? 'pro_monthly' : 'credit_pack';
  const priceId =
    plan === 'pro_monthly'
      ? env.STRIPE_PRICE_PRO_MONTHLY || 'price_1UrwlEQFf12TboEs2hHtlZhU'
      : env.STRIPE_PRICE_CREDIT_PACK || 'price_1Urwt4QFf12TboEs8AETKZ2x';

  const mode = plan === 'pro_monthly' ? 'subscription' : 'payment';
  const safePath =
    typeof body.returnPath === 'string' && body.returnPath.startsWith('/') && !body.returnPath.startsWith('//')
      ? body.returnPath.split('?')[0]
      : '/';

  const params = new URLSearchParams();
  params.set('mode', mode);
  params.set('line_items[0][price]', priceId);
  params.set('line_items[0][quantity]', '1');
  params.set('success_url', `${SITE_ORIGIN}${safePath}?checkout=success&session_id={CHECKOUT_SESSION_ID}`);
  params.set('cancel_url', `${SITE_ORIGIN}${safePath}?checkout=canceled`);
  params.set('metadata[plan]', plan);
  params.set('metadata[app]', 'onlineimagecropper');
  if (env.STRIPE_MANAGED_PAYMENTS !== 'false') {
    params.set('managed_payments[enabled]', 'true');
  }

  const stripeRes = await stripeRequest(env, '/v1/checkout/sessions', {
    method: 'POST',
    params,
  });

  if (!stripeRes.ok) {
    const errObj = stripeRes.data.error as { message?: string } | undefined;
    console.error(
      JSON.stringify({
        event: 'stripe_checkout_error',
        status: stripeRes.status,
        message: errObj?.message || 'Unknown Stripe error',
      }),
    );
    return jsonResponse(
      { error: errObj?.message || 'Could not start Stripe Checkout session.' },
      502,
    );
  }

  const session = stripeRes.data as unknown as StripeSession;
  if (!session.url) {
    return jsonResponse({ error: 'Stripe did not return a checkout URL.' }, 502);
  }

  return jsonResponse({
    ok: true,
    url: session.url,
    sessionId: session.id,
    plan,
  });
}

async function handleClaimCheckout(request: Request, env: Env): Promise<Response> {
  if (request.method === 'OPTIONS') return jsonResponse({ ok: true });
  if (request.method !== 'GET') return jsonResponse({ error: 'Method not allowed' }, 405);

  const url = new URL(request.url);
  const sessionId = (url.searchParams.get('session_id') || '').trim();
  if (!sessionId || !sessionId.startsWith('cs_') || sessionId.length > 140) {
    return jsonResponse({ error: 'Invalid checkout session_id.' }, 400);
  }

  // Idempotent check: return existing key if this session was already claimed
  const existingKey = await env.LICENSES.get(`session:${sessionId}`);
  if (existingKey) {
    const raw = await env.LICENSES.get(`license:${existingKey}`);
    if (raw) {
      const record = JSON.parse(raw) as LicenseRecord;
      return jsonResponse({
        ok: true,
        key: record.key,
        plan: record.plan,
        creditsRemaining: record.creditsRemaining,
        email: record.email || '',
        alreadyClaimed: true,
      });
    }
  }

  if (!env.STRIPE_SECRET_KEY) {
    return jsonResponse({ error: 'Stripe verification is not configured yet.', configured: false }, 503);
  }

  const stripeRes = await stripeRequest(
    env,
    `/v1/checkout/sessions/${encodeURIComponent(sessionId)}?expand[]=line_items`,
  );

  if (!stripeRes.ok) {
    const errObj = stripeRes.data.error as { message?: string } | undefined;
    return jsonResponse(
      { error: errObj?.message || 'Could not verify Stripe Checkout session.' },
      400,
    );
  }

  const session = stripeRes.data as unknown as StripeSession;
  const isPaid =
    session.status === 'complete' &&
    (session.payment_status === 'paid' || session.payment_status === 'no_payment_required');

  if (!isPaid) {
    return jsonResponse(
      { error: 'Checkout payment has not completed yet. Please wait a moment and retry.' },
      402,
    );
  }

  const proPriceId = env.STRIPE_PRICE_PRO_MONTHLY || 'price_1UrwlEQFf12TboEs2hHtlZhU';
  const linePriceId = session.line_items?.data?.[0]?.price?.id;
  const isMonthly =
    session.mode === 'subscription' ||
    session.metadata?.plan === 'pro_monthly' ||
    linePriceId === proPriceId;

  const plan: 'credit_pack' | 'pro_monthly' = isMonthly ? 'pro_monthly' : 'credit_pack';
  const credits = isMonthly ? PRO_MONTHLY_AMOUNT : CREDIT_PACK_AMOUNT;
  const licenseKey = generateLicenseKey(plan);

  const record: LicenseRecord = {
    key: licenseKey,
    plan,
    creditsRemaining: credits,
    ...(isMonthly ? { monthlyResetMonth: currentMonthKey() } : {}),
    email: session.customer_details?.email || undefined,
    customerId: typeof session.customer === 'string' ? session.customer : undefined,
    subscriptionId: typeof session.subscription === 'string' ? session.subscription : undefined,
    sessionId,
    active: true,
    createdAt: new Date().toISOString(),
  };

  await env.LICENSES.put(`license:${licenseKey}`, JSON.stringify(record));
  await env.LICENSES.put(`session:${sessionId}`, licenseKey);

  return jsonResponse({
    ok: true,
    key: licenseKey,
    plan,
    creditsRemaining: credits,
    email: record.email || '',
    alreadyClaimed: false,
  });
}

async function handleLicenseStatus(request: Request, env: Env): Promise<Response> {
  if (request.method === 'OPTIONS') return jsonResponse({ ok: true });
  const proKey = request.headers.get('X-Pro-Key')?.trim() || '';
  if (!proKey) {
    return jsonResponse({ ok: true, valid: false, remaining: 0 });
  }
  const resolved = await resolveLicense(env, proKey);
  return jsonResponse({
    ok: true,
    valid: resolved.valid,
    plan: resolved.plan || null,
    remaining: resolved.remaining,
    active: resolved.valid,
  });
}

async function checkAndIncrementQuota(ip: string): Promise<{ allowed: boolean; used: number; remaining: number }> {
  const today = new Date().toISOString().slice(0, 10);
  const cache = caches.default;
  const keyUrl = `https://quota.onlineimagecropper.internal/${today}/${encodeURIComponent(ip)}`;
  const cacheKey = new Request(keyUrl, { method: 'GET' });

  let used = 0;
  try {
    const existing = await cache.match(cacheKey);
    if (existing) {
      const parsed = (await existing.json()) as { used?: number };
      used = Number(parsed.used) || 0;
    }
  } catch {
    used = 0;
  }

  if (used >= FREE_DAILY_LIMIT) {
    return { allowed: false, used, remaining: 0 };
  }

  const nextUsed = used + 1;
  try {
    await cache.put(
      cacheKey,
      new Response(JSON.stringify({ used: nextUsed }), {
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': 'public, max-age=86400',
        },
      }),
    );
  } catch {
    // Cache API may be unavailable in local dev
  }

  return {
    allowed: true,
    used: nextUsed,
    remaining: Math.max(0, FREE_DAILY_LIMIT - nextUsed),
  };
}

async function handleAiCrop(request: Request, env: Env): Promise<Response> {
  if (request.method === 'OPTIONS') {
    return jsonResponse({ ok: true });
  }
  if (request.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  let body: AiCropRequest;
  try {
    body = (await request.json()) as AiCropRequest;
  } catch {
    return jsonResponse({ error: 'Invalid JSON payload' }, 400);
  }

  const prompt = (body.prompt || '').trim();
  const imageBase64 = (body.imageBase64 || '').replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, '');
  const mimeType = body.mimeType || 'image/jpeg';
  const aspectRatio = (body.aspectRatio || 'free').trim();

  if (!prompt || prompt.length > 240) {
    return jsonResponse({ error: 'Prompt must be between 1 and 240 characters.' }, 400);
  }
  if (!imageBase64 || imageBase64.length > MAX_BASE64_BYTES) {
    return jsonResponse({ error: 'Thumbnail image must be <= 512px (~260KB max).' }, 400);
  }

  // Check license key (master PRO_API_KEY or KV-backed paid license)
  const rawKey = request.headers.get('X-Pro-Key')?.trim() || '';
  const license = rawKey ? await resolveLicense(env, rawKey) : { kind: 'none' as const, valid: false, remaining: 0 };
  const isPaid = license.valid;

  if (rawKey && license.kind === 'kv' && license.valid && license.remaining <= 0) {
    return jsonResponse(
      {
        error: 'Your AI credit balance has reached 0. Top up 500 credits for $5 anytime.',
        quotaExceeded: true,
        remaining: 0,
      },
      402,
    );
  }

  if (!env.GEMINI_API_KEY) {
    return jsonResponse(
      {
        error: 'Live Gemini Flash vision key is not configured on this Worker yet.',
        configured: false,
        fallback: true,
      },
      503,
    );
  }

  let remaining = FREE_DAILY_LIMIT;
  if (!isPaid) {
    const ip = request.headers.get('CF-Connecting-IP') || 'local';
    const quota = await checkAndIncrementQuota(ip);
    if (!quota.allowed) {
      return jsonResponse(
        {
          error: 'You have used your 3 free AI prompt crops for today. Grab a $5 Credit Pack (500 crops) or Pro Monthly for bulk prompt cropping.',
          quotaExceeded: true,
          remaining: 0,
        },
        429,
      );
    }
    remaining = quota.remaining;
  }

  const systemInstruction = `You are a precision photo-composition and cropping engine.
Given an image and a user cropping prompt, return the optimal crop bounding box in normalized 0-1000 coordinates [ymin, xmin, ymax, xmax] where (0,0) is top-left and (1000,1000) is bottom-right.
Rules:
- Respect compositional intent: e.g. "leave space on left for text" shifts the subject toward the right and includes clean negative space on the left; "tight crop around the product" hugs the subject with ~4-6% clean margin; "focus on face & shoulders" frames head + upper torso cleanly without slicing the top of the head.
- If target aspectRatio is specified (not "free"), shape the box near that aspect ratio while keeping the key subject unclipped.
- Always ensure 0 <= ymin < ymax <= 1000 and 0 <= xmin < xmax <= 1000 with minimum box width/height of 80.`;

  const userText = `Crop prompt: "${prompt}". Target aspect ratio preference: ${aspectRatio}. Return JSON with box_2d ([ymin, xmin, ymax, xmax] integers 0-1000), subject (short 2-5 word label), and note (1 short sentence explaining the framing).`;

  const geminiModel = (env.GEMINI_MODEL || 'gemini-3.5-flash-lite').trim();
  const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(geminiModel)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;

  const geminiRes = await fetch(geminiUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: systemInstruction }] },
      contents: [
        {
          role: 'user',
          parts: [
            { inlineData: { mimeType, data: imageBase64 } },
            { text: userText },
          ],
        },
      ],
      generationConfig: {
        temperature: 0.1,
        responseMimeType: 'application/json',
        responseSchema: {
          type: 'OBJECT',
          properties: {
            box_2d: {
              type: 'ARRAY',
              items: { type: 'INTEGER' },
              minItems: 4,
              maxItems: 4,
            },
            subject: { type: 'STRING' },
            note: { type: 'STRING' },
          },
          required: ['box_2d', 'subject', 'note'],
        },
      },
    }),
  });

  if (!geminiRes.ok) {
    const errText = await geminiRes.text().catch(() => '');
    console.error(JSON.stringify({ event: 'gemini_error', status: geminiRes.status, detail: errText.slice(0, 300) }));
    return jsonResponse({ error: 'Vision model temporarily unavailable. Please try again.', fallback: true }, 502);
  }

  const geminiData = (await geminiRes.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };

  const rawText = geminiData.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    return jsonResponse({ error: 'Vision model returned empty response.', fallback: true }, 502);
  }

  let parsed: { box_2d: number[]; subject: string; note: string };
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return jsonResponse({ error: 'Could not parse bounding box coordinates.', fallback: true }, 502);
  }

  const [ymin, xmin, ymax, xmax] = parsed.box_2d.map((n) => Math.max(0, Math.min(1000, Math.round(Number(n) || 0))));
  if (ymax - ymin < 40 || xmax - xmin < 40) {
    return jsonResponse({ error: 'Detected crop area was too small; try a broader prompt.', fallback: true }, 422);
  }

  // Deduct 1 credit from KV-backed license on successful Vision response
  if (license.kind === 'kv' && license.record) {
    const nextCredits = Math.max(0, license.record.creditsRemaining - 1);
    license.record.creditsRemaining = nextCredits;
    await env.LICENSES.put(`license:${license.record.key}`, JSON.stringify(license.record));
    remaining = nextCredits;
  } else if (license.kind === 'master') {
    remaining = 9999;
  }

  return jsonResponse({
    ok: true,
    box_2d: [ymin, xmin, ymax, xmax],
    subject: parsed.subject || 'Subject',
    note: parsed.note || 'Framed according to your prompt.',
    remaining,
    pro: isPaid,
    plan: license.plan || 'free',
  });
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // 301 consolidate duplicate domain photocroptool.com -> onlineimagecropper.com
    if (url.hostname === 'photocroptool.com' || url.hostname === 'www.photocroptool.com') {
      const target = `https://onlineimagecropper.com${url.pathname}${url.search}`;
      return Response.redirect(target, 301);
    }

    // API endpoints
    if (url.pathname === '/api/health') {
      return jsonResponse({
        ok: true,
        service: 'onlineimagecropper',
        aiConfigured: Boolean(env.GEMINI_API_KEY),
        stripeConfigured: Boolean(env.STRIPE_SECRET_KEY),
        managedPaymentsEnabled: env.STRIPE_MANAGED_PAYMENTS !== 'false',
        freeDailyLimit: FREE_DAILY_LIMIT,
      });
    }

    if (url.pathname === '/api/checkout') {
      return handleCreateCheckout(request, env);
    }

    if (url.pathname === '/api/claim-checkout') {
      return handleClaimCheckout(request, env);
    }

    if (url.pathname === '/api/license/status') {
      return handleLicenseStatus(request, env);
    }

    if (url.pathname === '/api/ai-crop') {
      return handleAiCrop(request, env);
    }

    // Serve static assets from dist/
    const assetRes = await env.ASSETS.fetch(request);
    const headers = new Headers(assetRes.headers);
    headers.set('X-Content-Type-Options', 'nosniff');
    headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
    headers.set('X-Frame-Options', 'SAMEORIGIN');

    if (url.pathname === '/llms.txt' || url.pathname === '/sitemap.xml') {
      headers.set('Access-Control-Allow-Origin', '*');
    }

    return new Response(assetRes.body, {
      status: assetRes.status,
      statusText: assetRes.statusText,
      headers,
    });
  },
};
