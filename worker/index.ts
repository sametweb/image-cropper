interface Env {
  ASSETS: Fetcher;
  GEMINI_API_KEY?: string;
  PRO_API_KEY?: string;
}

interface AiCropRequest {
  imageBase64: string;
  mimeType?: string;
  prompt: string;
  aspectRatio?: string;
}

const FREE_DAILY_LIMIT = 3;
const MAX_BASE64_BYTES = 360_000; // ~260KB binary thumbnail ceiling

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

  // Check optional Pro key bypass vs free 3/day quota
  const proKey = request.headers.get('X-Pro-Key')?.trim();
  const isPro = Boolean(env.PRO_API_KEY && proKey && proKey === env.PRO_API_KEY);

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
  if (!isPro) {
    const ip = request.headers.get('CF-Connecting-IP') || 'local';
    const quota = await checkAndIncrementQuota(ip);
    if (!quota.allowed) {
      return jsonResponse(
        {
          error: 'You have used your 3 free AI prompt crops for today. Upgrade to Pro or grab a credit pack for unlimited bulk prompt cropping.',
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

  const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;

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

  return jsonResponse({
    ok: true,
    box_2d: [ymin, xmin, ymax, xmax],
    subject: parsed.subject || 'Subject',
    note: parsed.note || 'Framed according to your prompt.',
    remaining: isPro ? 9999 : remaining,
    pro: isPro,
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
        freeDailyLimit: FREE_DAILY_LIMIT,
      });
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
