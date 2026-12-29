export interface CropBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface AiCropResponse {
  ok: boolean;
  box_2d?: [number, number, number, number];
  subject?: string;
  note?: string;
  remaining?: number;
  pro?: boolean;
  error?: string;
  quotaExceeded?: boolean;
  fallback?: boolean;
  configured?: boolean;
}

const LOCAL_USAGE_KEY = 'oic_ai_crops_used_v1';
const PRO_KEY_STORAGE = 'oic_pro_key_v1';
const PAID_CREDITS_STORAGE = 'oic_paid_credits_v1';

export function getProKey(): string {
  try {
    return localStorage.getItem(PRO_KEY_STORAGE) || '';
  } catch {
    return '';
  }
}

export function setProKey(key: string): void {
  try {
    if (key.trim()) localStorage.setItem(PRO_KEY_STORAGE, key.trim());
    else {
      localStorage.removeItem(PRO_KEY_STORAGE);
      localStorage.removeItem(PAID_CREDITS_STORAGE);
    }
  } catch {
    // ignore
  }
}

export function getCachedPaidCredits(): number | null {
  try {
    const raw = localStorage.getItem(PAID_CREDITS_STORAGE);
    if (raw === null) return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : null;
  } catch {
    return null;
  }
}

export function setCachedPaidCredits(credits: number | null): void {
  try {
    if (credits === null) localStorage.removeItem(PAID_CREDITS_STORAGE);
    else localStorage.setItem(PAID_CREDITS_STORAGE, String(Math.max(0, Math.round(credits))));
  } catch {
    // ignore
  }
}

export function getFreeRemainingLocal(): number {
  if (getProKey()) {
    const cached = getCachedPaidCredits();
    return cached !== null ? cached : 500;
  }
  try {
    const today = new Date().toISOString().slice(0, 10);
    const raw = localStorage.getItem(LOCAL_USAGE_KEY);
    if (!raw) return 3;
    const parsed = JSON.parse(raw) as { date: string; used: number };
    if (parsed.date !== today) return 3;
    return Math.max(0, 3 - (parsed.used || 0));
  } catch {
    return 3;
  }
}

export function recordLocalAiUse(serverRemaining?: number): number {
  if (getProKey()) {
    if (typeof serverRemaining === 'number') {
      setCachedPaidCredits(serverRemaining);
      return serverRemaining;
    }
    const cached = getCachedPaidCredits();
    const next = cached !== null ? Math.max(0, cached - 1) : 500;
    setCachedPaidCredits(next);
    return next;
  }
  const today = new Date().toISOString().slice(0, 10);
  const currentRem = getFreeRemainingLocal();
  const nextRem = typeof serverRemaining === 'number' ? serverRemaining : Math.max(0, currentRem - 1);
  try {
    localStorage.setItem(LOCAL_USAGE_KEY, JSON.stringify({ date: today, used: Math.max(0, 3 - nextRem) }));
  } catch {
    // ignore
  }
  return nextRem;
}

export async function fetchLicenseStatus(key: string): Promise<{
  valid: boolean;
  remaining: number;
  plan?: string | null;
}> {
  if (!key.trim()) return { valid: false, remaining: 0 };
  try {
    const res = await fetch('/api/license/status', {
      headers: { 'X-Pro-Key': key.trim() },
    });
    if (!res.ok) return { valid: false, remaining: 0 };
    const data = (await res.json()) as { valid?: boolean; remaining?: number; plan?: string | null };
    if (data.valid && typeof data.remaining === 'number') {
      setCachedPaidCredits(data.remaining);
    }
    return {
      valid: Boolean(data.valid),
      remaining: Number(data.remaining) || 0,
      plan: data.plan || null,
    };
  } catch {
    return { valid: false, remaining: 0 };
  }
}

/** Downscale image locally in Canvas to <=512px JPEG (~25-35KB) before sending to Vision API */
export function createThumbnailBase64(img: HTMLImageElement, maxDim = 512): string {
  const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
  const w = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(img, 0, 0, w, h);
  return canvas.toDataURL('image/jpeg', 0.78).split(',')[1];
}

/** Convert Gemini 0-1000 [ymin, xmin, ymax, xmax] into full-res pixel CropBox respecting optional aspect ratio */
export function box2dToPixelCrop(
  box2d: [number, number, number, number],
  imgW: number,
  imgH: number,
  targetRatio: number | null,
): CropBox {
  const [ymin, xmin, ymax, xmax] = box2d;
  let x = (xmin / 1000) * imgW;
  let y = (ymin / 1000) * imgH;
  let width = ((xmax - xmin) / 1000) * imgW;
  let height = ((ymax - ymin) / 1000) * imgH;

  if (targetRatio && targetRatio > 0) {
    const cx = x + width / 2;
    const cy = y + height / 2;
    const currentRatio = width / Math.max(1, height);
    if (currentRatio > targetRatio) {
      // Expand height to match ratio (or shrink width if clamped)
      height = width / targetRatio;
      if (height > imgH) {
        height = imgH;
        width = height * targetRatio;
      }
    } else {
      width = height * targetRatio;
      if (width > imgW) {
        width = imgW;
        height = width / targetRatio;
      }
    }
    x = Math.max(0, Math.min(cx - width / 2, imgW - width));
    y = Math.max(0, Math.min(cy - height / 2, imgH - height));
  }

  return {
    x: Math.round(Math.max(0, x)),
    y: Math.round(Math.max(0, y)),
    width: Math.round(Math.max(20, Math.min(width, imgW - x))),
    height: Math.round(Math.max(20, Math.min(height, imgH - y))),
  };
}

/** Deterministic local saliency/composition fallback when live Vision API key is not configured yet */
export function computeLocalSmartCrop(
  img: HTMLImageElement,
  prompt: string,
  targetRatio: number | null,
): { box: CropBox; subject: string; note: string } {
  const imgW = img.naturalWidth || img.width;
  const imgH = img.naturalHeight || img.height;
  const lower = prompt.toLowerCase();

  // Sample 64x64 energy/contrast map to locate visual subject centroid locally
  const sw = 64;
  const sh = 64;
  const c = document.createElement('canvas');
  c.width = sw;
  c.height = sh;
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0, sw, sh);
  const data = ctx.getImageData(0, 0, sw, sh).data;

  // Estimate background color from corners
  const cornerIdx = [0, (sw - 1) * 4, (sh - 1) * sw * 4, (sh * sw - 1) * 4];
  let bgR = 0, bgG = 0, bgB = 0;
  for (const idx of cornerIdx) {
    bgR += data[idx];
    bgG += data[idx + 1];
    bgB += data[idx + 2];
  }
  bgR /= 4; bgG /= 4; bgB /= 4;

  let minX = sw, maxX = 0, minY = sh, maxY = 0;
  let weightSum = 0, cxSum = 0, cySum = 0;
  for (let py = 2; py < sh - 2; py++) {
    for (let px = 2; px < sw - 2; px++) {
      const i = (py * sw + px) * 4;
      const diff = Math.abs(data[i] - bgR) + Math.abs(data[i + 1] - bgG) + Math.abs(data[i + 2] - bgB);
      if (diff > 55) {
        const w = diff;
        weightSum += w;
        cxSum += px * w;
        cySum += py * w;
        if (px < minX) minX = px;
        if (px > maxX) maxX = px;
        if (py < minY) minY = py;
        if (py > maxY) maxY = py;
      }
    }
  }

  let ymin = 120, xmin = 120, ymax = 880, xmax = 880;
  if (weightSum > 0 && maxX > minX + 4 && maxY > minY + 4) {
    const pad = lower.includes('tight') ? 35 : 75;
    xmin = Math.max(0, Math.round((minX / sw) * 1000) - pad);
    xmax = Math.min(1000, Math.round(((maxX + 1) / sw) * 1000) + pad);
    ymin = Math.max(0, Math.round((minY / sh) * 1000) - pad);
    ymax = Math.min(1000, Math.round(((maxY + 1) / sh) * 1000) + pad);
  }

  let note = 'Detected primary high-contrast subject locally.';
  if (lower.includes('face') || lower.includes('portrait') || lower.includes('head')) {
    ymax = Math.min(ymax, Math.max(ymin + 480, 680));
    note = 'Framed upper-third portrait composition around subject.';
  } else if (lower.includes('space on left') || lower.includes('text on left')) {
    xmin = Math.max(0, xmin - 240);
    note = 'Expanded negative space on the left for text overlay.';
  } else if (lower.includes('space on right') || lower.includes('text on right')) {
    xmax = Math.min(1000, xmax + 240);
    note = 'Expanded negative space on the right for text overlay.';
  } else if (lower.includes('center')) {
    const cx = weightSum > 0 ? (cxSum / weightSum / sw) * 1000 : 500;
    const cy = weightSum > 0 ? (cySum / weightSum / sh) * 1000 : 500;
    const halfW = Math.min(420, Math.max(250, (xmax - xmin) / 2));
    const halfH = Math.min(420, Math.max(250, (ymax - ymin) / 2));
    xmin = Math.max(0, Math.round(cx - halfW));
    xmax = Math.min(1000, Math.round(cx + halfW));
    ymin = Math.max(0, Math.round(cy - halfH));
    ymax = Math.min(1000, Math.round(cy + halfH));
    note = 'Centered crop around detected visual subject.';
  }

  return {
    box: box2dToPixelCrop([ymin, xmin, ymax, xmax], imgW, imgH, targetRatio),
    subject: 'Auto-Detected Subject (Local Engine)',
    note,
  };
}

export async function requestAiCrop(
  img: HTMLImageElement,
  prompt: string,
  aspectRatioLabel: string,
  targetRatio: number | null,
): Promise<{
  box: CropBox;
  subject: string;
  note: string;
  remaining: number;
  usedLiveVision: boolean;
  quotaExceeded?: boolean;
  error?: string;
}> {
  const imgW = img.naturalWidth || img.width;
  const imgH = img.naturalHeight || img.height;
  const proKey = getProKey();

  if (!proKey && getFreeRemainingLocal() <= 0) {
    return {
      box: { x: 0, y: 0, width: imgW, height: imgH },
      subject: '',
      note: '',
      remaining: 0,
      usedLiveVision: false,
      quotaExceeded: true,
      error: 'You have used your 3 free AI prompt crops for today.',
    };
  }

  const thumbBase64 = createThumbnailBase64(img, 512);

  try {
    const res = await fetch('/api/ai-crop', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(proKey ? { 'X-Pro-Key': proKey } : {}),
      },
      body: JSON.stringify({
        imageBase64: thumbBase64,
        mimeType: 'image/jpeg',
        prompt,
        aspectRatio: aspectRatioLabel,
      }),
    });

    const data = (await res.json()) as AiCropResponse;

    if (res.status === 429 || res.status === 402 || data.quotaExceeded) {
      recordLocalAiUse(0);
      return {
        box: { x: 0, y: 0, width: imgW, height: imgH },
        subject: '',
        note: '',
        remaining: 0,
        usedLiveVision: false,
        quotaExceeded: true,
        error: data.error || 'Daily free AI crop limit reached.',
      };
    }

    if (res.ok && data.ok && data.box_2d) {
      const rem = recordLocalAiUse(data.remaining);
      return {
        box: box2dToPixelCrop(data.box_2d, imgW, imgH, targetRatio),
        subject: data.subject || 'Subject',
        note: data.note || 'AI Vision crop applied.',
        remaining: rem,
        usedLiveVision: true,
      };
    }
  } catch {
    // Fall through to local saliency engine
  }

  // Graceful local smart-saliency fallback (keeps instant UX working even if API key isn't set yet)
  const local = computeLocalSmartCrop(img, prompt, targetRatio);
  const rem = recordLocalAiUse();
  return {
    ...local,
    remaining: rem,
    usedLiveVision: false,
  };
}
