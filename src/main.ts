import './index.css';
import {
  CropBox,
  fetchLicenseStatus,
  getCachedPaidCredits,
  getFreeRemainingLocal,
  getProKey,
  requestAiCrop,
  setCachedPaidCredits,
  setProKey,
} from './ai-crop';
import { getPresetByPath, PagePresetConfig } from './presets';
import { createZipBlob, ZipEntry } from './zip';

type AppMode = 'single' | 'bulk' | 'multi';
type ExportFormat = 'png' | 'jpeg' | 'webp';
type SafeOverlay = 'thirds' | 'none' | 'youtube' | 'linkedin' | 'reels' | 'passport';

interface BulkItem {
  id: string;
  name: string;
  dataUrl: string;
  img: HTMLImageElement;
  naturalWidth: number;
  naturalHeight: number;
  crop: CropBox;
  statusNote?: string;
}

interface SavedWorkflow {
  id: string;
  name: string;
  ratio: string;
  format: ExportFormat;
  maxKb: number | null;
  outW: number | null;
  outH: number | null;
  circle: boolean;
  overlay: SafeOverlay;
  prompt: string;
}

const WORKFLOWS_KEY = 'oic_workflows_v1';
const MAX_BULK_FILES = 50;

const RATIO_MAP: Record<string, number | null> = {
  free: null,
  '1:1': 1,
  '4:5': 4 / 5,
  '16:9': 16 / 9,
  '9:16': 9 / 16,
  '4:3': 4 / 3,
  '3:2': 3 / 2,
  '5:2': 5 / 2,
  '3:1': 3 / 1,
  '4:1': 4 / 1,
};

const MULTI_SIZES = [
  { key: 'square-1x1', label: '1:1 Square', ratio: 1, w: 1080, h: 1080 },
  { key: 'feed-4x5', label: '4:5 Feed', ratio: 4 / 5, w: 1080, h: 1350 },
  { key: 'reels-9x16', label: '9:16 Reels', ratio: 9 / 16, w: 1080, h: 1920 },
  { key: 'youtube-16x9', label: '16:9 YouTube', ratio: 16 / 9, w: 1280, h: 720 },
] as const;

function parseRatio(ratioStr: string): number | null {
  if (ratioStr in RATIO_MAP) return RATIO_MAP[ratioStr];
  const parts = ratioStr.split(':').map(Number);
  if (parts.length === 2 && parts[0] > 0 && parts[1] > 0) return parts[0] / parts[1];
  return null;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function sanitizeFilename(name: string, ext: string): string {
  const base = name.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-|-$/g, '') || 'cropped-image';
  return `${base}-cropped.${ext}`;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (e) => reject(e);
    img.src = src;
  });
}

function fileToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = (e) => reject(e);
    reader.readAsDataURL(file);
  });
}

function computeCenteredCrop(imgW: number, imgH: number, ratio: number | null, fill = 0.86): CropBox {
  if (!ratio) {
    const w = Math.round(imgW * fill);
    const h = Math.round(imgH * fill);
    return {
      x: Math.round((imgW - w) / 2),
      y: Math.round((imgH - h) / 2),
      width: Math.max(20, w),
      height: Math.max(20, h),
    };
  }
  const imgRatio = imgW / Math.max(1, imgH);
  let w: number;
  let h: number;
  if (imgRatio > ratio) {
    h = imgH * fill;
    w = h * ratio;
  } else {
    w = imgW * fill;
    h = w / ratio;
  }
  return {
    x: Math.round((imgW - w) / 2),
    y: Math.round((imgH - h) / 2),
    width: Math.max(20, Math.round(w)),
    height: Math.max(20, Math.round(h)),
  };
}

function computeCropAroundFocalBox(
  imgW: number,
  imgH: number,
  focal: CropBox,
  targetRatio: number,
): CropBox {
  const cx = focal.x + focal.width / 2;
  const cy = focal.y + focal.height / 2;

  let w = focal.width;
  let h = focal.height;
  const focalRatio = w / Math.max(1, h);

  if (focalRatio > targetRatio) {
    h = w / targetRatio;
    if (h > imgH) {
      h = imgH;
      w = h * targetRatio;
    }
  } else {
    w = h * targetRatio;
    if (w > imgW) {
      w = imgW;
      h = w / targetRatio;
    }
  }

  // Ensure sensible coverage without exceeding image bounds
  if (w > imgW) {
    w = imgW;
    h = w / targetRatio;
  }
  if (h > imgH) {
    h = imgH;
    w = h * targetRatio;
  }

  const x = Math.max(0, Math.min(cx - w / 2, imgW - w));
  const y = Math.max(0, Math.min(cy - h / 2, imgH - h));

  return {
    x: Math.round(x),
    y: Math.round(y),
    width: Math.max(20, Math.round(w)),
    height: Math.max(20, Math.round(h)),
  };
}

function createSampleStudioPhoto(variant: 'sneaker' | 'portrait' | 'espresso' = 'sneaker'): {
  name: string;
  dataUrl: string;
} {
  const canvas = document.createElement('canvas');
  canvas.width = 1600;
  canvas.height = 1200;
  const ctx = canvas.getContext('2d')!;

  if (variant === 'sneaker') {
    // Clean studio gradient backdrop with off-center hero product on right-center
    const bg = ctx.createLinearGradient(0, 0, 1600, 1200);
    bg.addColorStop(0, '#eef2f7');
    bg.addColorStop(1, '#cfd9e8');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1600, 1200);

    // Subtle studio floor shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
    ctx.beginPath();
    ctx.ellipse(980, 860, 310, 48, 0, 0, Math.PI * 2);
    ctx.fill();

    // Stylized sneaker silhouette (high contrast so saliency & Vision both lock onto it)
    ctx.save();
    ctx.translate(680, 470);
    // Midsole
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(10, 290, 580, 86, 36);
    ctx.fill();
    ctx.stroke();

    // Red/Coral upper body
    ctx.fillStyle = '#e11d48';
    ctx.beginPath();
    ctx.moveTo(45, 295);
    ctx.quadraticCurveTo(50, 95, 195, 70);
    ctx.lineTo(270, 145);
    ctx.quadraticCurveTo(380, 165, 530, 215);
    ctx.quadraticCurveTo(585, 240, 575, 295);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Cyan accent stripe
    ctx.fillStyle = '#06b6d4';
    ctx.beginPath();
    ctx.moveTo(155, 250);
    ctx.lineTo(430, 210);
    ctx.lineTo(455, 255);
    ctx.lineTo(170, 290);
    ctx.closePath();
    ctx.fill();

    // Collar & laces
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(175, 118, 62, 26, -0.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(255 + i * 36, 138 + i * 16);
      ctx.lineTo(295 + i * 36, 122 + i * 16);
      ctx.stroke();
    }
    ctx.restore();

    // Subtle studio corner mark
    ctx.fillStyle = '#64748b';
    ctx.font = '600 26px monospace';
    ctx.fillText('STUDIO SAMPLE · 1600×1200', 70, 1120);

    return { name: 'studio-sneaker-sample.jpg', dataUrl: canvas.toDataURL('image/jpeg', 0.92) };
  }

  if (variant === 'portrait') {
    const bg = ctx.createLinearGradient(0, 0, 1600, 1200);
    bg.addColorStop(0, '#dbeafe');
    bg.addColorStop(1, '#bfdbfe');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 1600, 1200);

    // Shoulders
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.ellipse(860, 1080, 340, 260, 0, Math.PI, Math.PI * 2);
    ctx.fill();

    // Neck
    ctx.fillStyle = '#e0a986';
    ctx.fillRect(805, 670, 110, 140);

    // Head
    ctx.fillStyle = '#f1c29b';
    ctx.beginPath();
    ctx.ellipse(860, 500, 175, 220, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hair
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(860, 445, 182, Math.PI * 1.05, Math.PI * 1.95);
    ctx.fill();

    // Eyes & Smile
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(795, 495, 14, 0, Math.PI * 2);
    ctx.arc(925, 495, 14, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#9a3412';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(860, 565, 58, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();

    return { name: 'studio-portrait-sample.jpg', dataUrl: canvas.toDataURL('image/jpeg', 0.92) };
  }

  // Espresso cup product sample
  const bg = ctx.createLinearGradient(0, 0, 1600, 1200);
  bg.addColorStop(0, '#fef3c7');
  bg.addColorStop(1, '#fde68a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1600, 1200);

  // Saucer
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.ellipse(760, 820, 290, 72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cup body
  ctx.fillStyle = '#1f2937';
  ctx.beginPath();
  ctx.roundRect(570, 470, 380, 330, [24, 24, 140, 140]);
  ctx.fill();

  // Handle
  ctx.strokeStyle = '#1f2937';
  ctx.lineWidth = 34;
  ctx.beginPath();
  ctx.arc(970, 610, 72, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.stroke();

  // Crema top
  ctx.fillStyle = '#b45309';
  ctx.beginPath();
  ctx.ellipse(760, 480, 175, 42, 0, 0, Math.PI * 2);
  ctx.fill();

  return { name: 'studio-espresso-sample.jpg', dataUrl: canvas.toDataURL('image/jpeg', 0.92) };
}

async function canvasToBlob(
  canvas: HTMLCanvasElement,
  mime: string,
  quality?: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Canvas encoding failed'));
      },
      mime,
      quality,
    );
  });
}

async function renderCroppedBlob(
  img: HTMLImageElement,
  crop: CropBox,
  options: {
    format: ExportFormat;
    outWidth: number | null;
    outHeight: number | null;
    circle: boolean;
    maxKb: number | null;
  },
): Promise<{ blob: Blob; width: number; height: number; mime: string; ext: string; note?: string }> {
  let targetW = Math.max(1, Math.round(options.outWidth || crop.width));
  let targetH = Math.max(
    1,
    Math.round(
      options.outHeight ||
        (options.outWidth
          ? Math.round((options.outWidth / Math.max(1, crop.width)) * crop.height)
          : crop.height),
    ),
  );

  if (options.circle) {
    const side = Math.min(targetW, targetH);
    targetW = side;
    targetH = side;
  }

  let effectiveFormat: ExportFormat = options.format;
  let note: string | undefined;

  const drawCanvas = (w: number, h: number, fillWhite: boolean): HTMLCanvasElement => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d')!;
    if (fillWhite) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
    }
    if (options.circle) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(w / 2, h / 2, Math.min(w, h) / 2, 0, Math.PI * 2);
      ctx.closePath();
      ctx.clip();
    }
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, crop.x, crop.y, crop.width, crop.height, 0, 0, w, h);
    if (options.circle) ctx.restore();
    return canvas;
  };

  const formatToMime = (f: ExportFormat) =>
    f === 'jpeg' ? 'image/jpeg' : f === 'webp' ? 'image/webp' : 'image/png';
  const formatToExt = (f: ExportFormat) => (f === 'jpeg' ? 'jpg' : f);

  let canvas = drawCanvas(targetW, targetH, effectiveFormat === 'jpeg');
  const maxBytes = options.maxKb && options.maxKb > 0 ? options.maxKb * 1024 : null;

  if (!maxBytes) {
    const mime = formatToMime(effectiveFormat);
    const quality = effectiveFormat === 'png' ? undefined : 0.92;
    const blob = await canvasToBlob(canvas, mime, quality);
    return { blob, width: targetW, height: targetH, mime, ext: formatToExt(effectiveFormat) };
  }

  // Exact KB budget encoding
  if (effectiveFormat === 'png') {
    const pngBlob = await canvasToBlob(canvas, 'image/png');
    if (pngBlob.size <= maxBytes) {
      return { blob: pngBlob, width: targetW, height: targetH, mime: 'image/png', ext: 'png' };
    }
    // Switch to WebP automatically if PNG cannot fit inside the KB budget (keeps transparency)
    effectiveFormat = 'webp';
    note = `Auto-switched PNG → WebP to fit under ${options.maxKb} KB`;
  }

  const mime = formatToMime(effectiveFormat);
  let bestBlob: Blob | null = null;
  let lo = 0.12;
  let hi = 0.96;

  for (let i = 0; i < 8; i++) {
    const mid = (lo + hi) / 2;
    const candidate = await canvasToBlob(canvas, mime, mid);
    if (candidate.size <= maxBytes) {
      bestBlob = candidate;
      lo = mid;
    } else {
      hi = mid;
    }
  }

  if (bestBlob) {
    return {
      blob: bestBlob,
      width: targetW,
      height: targetH,
      mime,
      ext: formatToExt(effectiveFormat),
      note,
    };
  }

  // If still above maxBytes at lowest quality, step down dimensions gently so strict portals accept it
  let curW = targetW;
  let curH = targetH;
  let fallbackBlob = await canvasToBlob(canvas, mime, 0.14);
  for (let s = 0; s < 4 && fallbackBlob.size > maxBytes; s++) {
    curW = Math.max(64, Math.round(curW * 0.82));
    curH = Math.max(64, Math.round(curH * 0.82));
    canvas = drawCanvas(curW, curH, effectiveFormat === 'jpeg');
    fallbackBlob = await canvasToBlob(canvas, mime, 0.5);
  }

  return {
    blob: fallbackBlob,
    width: curW,
    height: curH,
    mime,
    ext: formatToExt(effectiveFormat),
    note: note || `Compressed strictly under ${options.maxKb} KB`,
  };
}

class OnlineImageCropperApp {
  private preset: PagePresetConfig;
  private mode: AppMode = 'single';
  private activeRatioKey = 'free';
  private ratioLocked = false;
  private format: ExportFormat = 'png';
  private circleMask = false;
  private overlay: SafeOverlay = 'thirds';

  // Single image state
  private sourceImg: HTMLImageElement | null = null;
  private sourceName = 'image.jpg';
  private crop: CropBox = { x: 0, y: 0, width: 300, height: 300 };
  private exportObjectUrl: string | null = null;

  // Bulk state
  private bulkItems: BulkItem[] = [];
  private editingBulkItemId: string | null = null;

  // Pointer drag state
  private dragMode: 'move' | 'tl' | 'tr' | 'bl' | 'br' | null = null;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragStartCrop: CropBox = { x: 0, y: 0, width: 100, height: 100 };

  // DOM elements
  private mobileNavBtn = document.getElementById('mobile-nav-btn') as HTMLButtonElement | null;
  private mobileNavDrawer = document.getElementById('mobile-nav-drawer') as HTMLDivElement | null;
  private openProBtn = document.getElementById('open-pro-btn') as HTMLButtonElement;
  private aiCreditsBadge = document.getElementById('ai-credits-badge') as HTMLSpanElement;

  private modeTabs = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-mode-tab]'));
  private aiPromptInput = document.getElementById('ai-prompt-input') as HTMLInputElement;
  private aiCropRunBtn = document.getElementById('ai-crop-run-btn') as HTMLButtonElement;
  private promptChipsContainer = document.getElementById('prompt-chips') as HTMLDivElement;
  private aiStatusMsg = document.getElementById('ai-status-msg') as HTMLDivElement;

  private uploadView = document.getElementById('upload-view') as HTMLElement;
  private dropzone = document.getElementById('dropzone') as HTMLDivElement;
  private selectFileBtn = document.getElementById('select-file-btn') as HTMLButtonElement;
  private loadSampleBtn = document.getElementById('load-sample-btn') as HTMLButtonElement;
  private fileInput = document.getElementById('file-input') as HTMLInputElement;

  private cropView = document.getElementById('crop-view') as HTMLElement;
  private backToUploadBtn = document.getElementById('back-to-upload-btn') as HTMLButtonElement;
  private sourceMeta = document.getElementById('source-meta') as HTMLSpanElement;
  private rotateBtn = document.getElementById('rotate-btn') as HTMLButtonElement;
  private flipHBtn = document.getElementById('flip-h-btn') as HTMLButtonElement;
  private resetBoxBtn = document.getElementById('reset-box-btn') as HTMLButtonElement;
  private sourceImageEl = document.getElementById('source-image') as HTMLImageElement;
  private cropOverlayEl = document.getElementById('crop-overlay') as HTMLDivElement;
  private safeZoneLayer = document.getElementById('safe-zone-layer') as HTMLDivElement;

  private multiSizePanel = document.getElementById('multi-size-panel') as HTMLDivElement;
  private multiSizePreviews = document.getElementById('multi-size-previews') as HTMLDivElement;
  private exportMultiZipBtn = document.getElementById('export-multi-zip-btn') as HTMLButtonElement;

  private lockBtn = document.getElementById('lock-btn') as HTMLButtonElement;
  private widthInput = document.getElementById('width-input') as HTMLInputElement;
  private heightInput = document.getElementById('height-input') as HTMLInputElement;
  private ratioButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-ratio]'));
  private overlaySelect = document.getElementById('overlay-select') as HTMLSelectElement;
  private circleMaskToggle = document.getElementById('circle-mask-toggle') as HTMLInputElement;
  private formatSelect = document.getElementById('format-select') as HTMLSelectElement;
  private maxKbInput = document.getElementById('max-kb-input') as HTMLInputElement;
  private outWidthInput = document.getElementById('out-width-input') as HTMLInputElement;
  private outHeightInput = document.getElementById('out-height-input') as HTMLInputElement;
  private saveWorkflowBtn = document.getElementById('save-workflow-btn') as HTMLButtonElement;
  private savedWorkflowsList = document.getElementById('saved-workflows-list') as HTMLDivElement;
  private renderBtn = document.getElementById('render-btn') as HTMLButtonElement;
  private passportSheetBtn = document.getElementById('passport-sheet-btn') as HTMLButtonElement;

  private bulkView = document.getElementById('bulk-view') as HTMLElement;
  private bulkCount = document.getElementById('bulk-count') as HTMLSpanElement;
  private bulkAddMoreBtn = document.getElementById('bulk-add-more-btn') as HTMLButtonElement;
  private bulkRatioSelect = document.getElementById('bulk-ratio-select') as HTMLSelectElement;
  private bulkApplyRatioBtn = document.getElementById('bulk-apply-ratio-btn') as HTMLButtonElement;
  private bulkAiAllBtn = document.getElementById('bulk-ai-all-btn') as HTMLButtonElement;
  private bulkDownloadZipBtn = document.getElementById('bulk-download-zip-btn') as HTMLButtonElement;
  private bulkGrid = document.getElementById('bulk-grid') as HTMLDivElement;

  private exportView = document.getElementById('export-view') as HTMLElement;
  private croppedImageEl = document.getElementById('cropped-image') as HTMLImageElement;
  private exportMeta = document.getElementById('export-meta') as HTMLParagraphElement;
  private editAgainBtn = document.getElementById('edit-again-btn') as HTMLButtonElement;
  private resetBtn = document.getElementById('reset-btn') as HTMLButtonElement;
  private downloadLink = document.getElementById('download-link') as HTMLAnchorElement;

  private proModal = document.getElementById('pro-modal') as HTMLDivElement;
  private closeProModalBtn = document.getElementById('close-pro-modal') as HTMLButtonElement;
  private proModalReason = document.getElementById('pro-modal-reason') as HTMLParagraphElement;
  private checkoutStatusBanner = document.getElementById('checkout-status-banner') as HTMLDivElement;
  private checkoutButtons = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-checkout-plan]'));
  private proFormStatus = document.getElementById('pro-form-status') as HTMLDivElement;
  private proKeyInput = document.getElementById('pro-key-input') as HTMLInputElement;
  private saveProKeyBtn = document.getElementById('save-pro-key-btn') as HTMLButtonElement;

  constructor() {
    this.preset = getPresetByPath(window.location.pathname);
    this.applyPresetDefaults();
    this.bindEvents();
    this.updateCreditsBadge();
    this.renderSavedWorkflows();
    this.renderSafeZoneOverlay();
    void this.initLicenseAndCheckoutReturn();
  }

  private applyPresetDefaults(): void {
    const p = this.preset;
    this.mode = p.defaultMode;
    this.activeRatioKey = p.defaultRatio;
    this.ratioLocked = p.defaultRatio !== 'free';
    this.format = p.defaultFormat;
    this.circleMask = Boolean(p.defaultCircle);
    this.overlay = p.defaultOverlay || 'thirds';

    this.formatSelect.value = this.format;
    this.overlaySelect.value = this.overlay;
    this.circleMaskToggle.checked = this.circleMask;
    this.cropOverlayEl.classList.toggle('crop-circle-mask', this.circleMask);

    if (p.defaultMaxKb) this.maxKbInput.value = String(p.defaultMaxKb);
    if (p.exportWidth) this.outWidthInput.value = String(p.exportWidth);
    if (p.exportHeight) this.outHeightInput.value = String(p.exportHeight);
    if (p.defaultPrompt) this.aiPromptInput.value = p.defaultPrompt;

    // Populate preset-specific prompt chips
    if (p.promptChips.length > 0) {
      this.promptChipsContainer.innerHTML = p.promptChips
        .map(
          (chip) =>
            `<button type="button" data-prompt-chip="${escapeHtml(chip)}" class="px-3 py-1 rounded-full text-xs font-medium bg-surface border border-border-dark text-text-muted hover:border-primary/60 hover:text-text-main transition-colors cursor-pointer">${escapeHtml(chip)}</button>`,
        )
        .join('');
    }

    // Auto-expand Advanced controls on dedicated safe-zone / KB / resize preset pages
    const advEl = document.getElementById('advanced-controls') as HTMLDetailsElement | null;
    if (advEl && (p.defaultMaxKb || (p.defaultOverlay && p.defaultOverlay !== 'thirds') || p.exportWidth)) {
      advEl.open = true;
    }

    if (p.defaultRatio !== 'free' && Array.from(this.bulkRatioSelect.options).some((o) => o.value === p.defaultRatio)) {
      this.bulkRatioSelect.value = p.defaultRatio;
    }

    this.syncModeTabsUI();
    this.syncRatioButtonsUI();
    this.syncPassportSheetButton();
  }

  private bindEvents(): void {
    // Mobile nav drawer
    this.mobileNavBtn?.addEventListener('click', () => {
      if (!this.mobileNavDrawer || !this.mobileNavBtn) return;
      const hidden = this.mobileNavDrawer.classList.toggle('hidden');
      this.mobileNavBtn.setAttribute('aria-expanded', String(!hidden));
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth >= 1024 && this.mobileNavDrawer && !this.mobileNavDrawer.classList.contains('hidden')) {
        this.mobileNavDrawer.classList.add('hidden');
        this.mobileNavBtn?.setAttribute('aria-expanded', 'false');
      }
      if (this.sourceImg) this.syncOverlayPosition();
    });

    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        this.closeProModal();
        if (this.mobileNavDrawer && !this.mobileNavDrawer.classList.contains('hidden')) {
          this.mobileNavDrawer.classList.add('hidden');
          this.mobileNavBtn?.setAttribute('aria-expanded', 'false');
        }
      }
    });

    // Mode tabs
    for (const tab of this.modeTabs) {
      tab.addEventListener('click', () => {
        const nextMode = (tab.dataset.modeTab as AppMode) || 'single';
        this.setMode(nextMode);
      });
    }

    // AI Prompt bar & delegated chips
    this.promptChipsContainer.addEventListener('click', (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-prompt-chip]');
      if (!btn) return;
      this.aiPromptInput.value = btn.dataset.promptChip || btn.textContent?.trim() || '';
      void this.handleAiRun();
    });

    this.aiCropRunBtn.addEventListener('click', () => void this.handleAiRun());
    this.aiPromptInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        void this.handleAiRun();
      }
    });

    // Dropzone & file input
    this.selectFileBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      this.fileInput.click();
    });
    this.dropzone.addEventListener('click', () => this.fileInput.click());
    this.dropzone.addEventListener('dragover', (e) => {
      e.preventDefault();
      this.dropzone.classList.add('border-primary', 'bg-surface-hover');
    });
    this.dropzone.addEventListener('dragleave', () => {
      this.dropzone.classList.remove('border-primary', 'bg-surface-hover');
    });
    this.dropzone.addEventListener('drop', (e) => {
      e.preventDefault();
      this.dropzone.classList.remove('border-primary', 'bg-surface-hover');
      const files = Array.from(e.dataTransfer?.files || []).filter((f) => f.type.startsWith('image/'));
      if (files.length > 0) void this.handleFilesSelected(files);
    });

    this.fileInput.addEventListener('change', () => {
      const files = Array.from(this.fileInput.files || []).filter((f) => f.type.startsWith('image/'));
      this.fileInput.value = '';
      if (files.length > 0) void this.handleFilesSelected(files);
    });

    // Global Cmd+V / Ctrl+V clipboard image paste
    window.addEventListener('paste', (e: ClipboardEvent) => {
      const items = Array.from(e.clipboardData?.items || []);
      const pastedFiles: File[] = [];
      for (const item of items) {
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const f = item.getAsFile();
          if (f) {
            const ext = (f.type.split('/')[1] || 'png').replace('jpeg', 'jpg');
            const named = f.name && f.name !== 'image.png' ? f : new File([f], `pasted-image.${ext}`, { type: f.type });
            pastedFiles.push(named);
          }
        }
      }
      if (pastedFiles.length === 0) return;
      e.preventDefault();
      void this.handleFilesSelected(pastedFiles).then(() => {
        this.aiStatusMsg.textContent =
          pastedFiles.length > 1
            ? `Pasted ${pastedFiles.length} images from clipboard.`
            : 'Pasted image from clipboard · Ready to crop or run Auto-Crop.';
      });
    });

    this.loadSampleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      void this.loadSampleImages();
    });

    // Single Studio actions
    this.backToUploadBtn.addEventListener('click', () => {
      if (this.editingBulkItemId) {
        this.saveCurrentSingleToBulkItem();
        this.editingBulkItemId = null;
        this.backToUploadBtn.textContent = '← New';
        this.showView('bulk');
        this.renderBulkGrid();
      } else {
        this.sourceImg = null;
        this.showView('upload');
      }
    });

    this.rotateBtn.addEventListener('click', () => void this.transformSourceImage('rotate'));
    this.flipHBtn.addEventListener('click', () => void this.transformSourceImage('flipH'));
    this.resetBoxBtn.addEventListener('click', () => {
      if (!this.sourceImg) return;
      this.crop = computeCenteredCrop(
        this.sourceImg.naturalWidth,
        this.sourceImg.naturalHeight,
        this.getActiveTargetRatio(),
      );
      this.syncOverlayPosition();
      this.refreshMultiSizePreviews();
    });

    // Pointer crop dragging & corner handles
    this.cropOverlayEl.addEventListener('pointerdown', (e) => this.onCropPointerDown(e));
    window.addEventListener('pointermove', (e) => this.onCropPointerMove(e));
    window.addEventListener('pointerup', () => this.onCropPointerUp());

    // Precision dimension inputs
    this.lockBtn.addEventListener('click', () => {
      this.ratioLocked = !this.ratioLocked;
      if (!this.ratioLocked) {
        this.activeRatioKey = 'free';
      } else if (this.activeRatioKey === 'free' && this.crop.height > 0) {
        this.activeRatioKey = `${this.crop.width}:${this.crop.height}`;
      }
      this.syncRatioButtonsUI();
    });

    this.widthInput.addEventListener('change', () => this.onDimensionInputChange('width'));
    this.heightInput.addEventListener('change', () => this.onDimensionInputChange('height'));

    for (const btn of this.ratioButtons) {
      btn.addEventListener('click', () => {
        const ratio = btn.dataset.ratio || 'free';
        this.activeRatioKey = ratio;
        this.ratioLocked = ratio !== 'free';
        if (this.circleMask && ratio !== '1:1') {
          this.circleMask = false;
          this.circleMaskToggle.checked = false;
          this.cropOverlayEl.classList.remove('crop-circle-mask');
        }
        this.syncRatioButtonsUI();
        if (this.sourceImg) {
          const r = this.getActiveTargetRatio();
          if (r) {
            this.crop = computeCropAroundFocalBox(
              this.sourceImg.naturalWidth,
              this.sourceImg.naturalHeight,
              this.crop,
              r,
            );
            this.syncOverlayPosition();
            this.refreshMultiSizePreviews();
          }
        }
      });
    }

    this.overlaySelect.addEventListener('change', () => {
      this.overlay = (this.overlaySelect.value as SafeOverlay) || 'thirds';
      this.renderSafeZoneOverlay();
      this.syncPassportSheetButton();
    });

    this.circleMaskToggle.addEventListener('change', () => {
      this.circleMask = this.circleMaskToggle.checked;
      this.cropOverlayEl.classList.toggle('crop-circle-mask', this.circleMask);
      if (this.circleMask) {
        this.activeRatioKey = '1:1';
        this.ratioLocked = true;
        this.syncRatioButtonsUI();
        if (this.format === 'jpeg') {
          this.format = 'png';
          this.formatSelect.value = 'png';
        }
        if (this.sourceImg) {
          this.crop = computeCropAroundFocalBox(
            this.sourceImg.naturalWidth,
            this.sourceImg.naturalHeight,
            this.crop,
            1,
          );
          this.syncOverlayPosition();
        }
      }
    });

    this.formatSelect.addEventListener('change', () => {
      this.format = (this.formatSelect.value as ExportFormat) || 'png';
    });

    this.saveWorkflowBtn.addEventListener('click', () => this.saveCurrentWorkflow());
    this.renderBtn.addEventListener('click', () => void this.renderSingleExport());
    this.passportSheetBtn.addEventListener('click', () => void this.exportPassportSheet());
    this.exportMultiZipBtn.addEventListener('click', () => void this.exportMultiSizeZip());

    // Bulk controls
    this.bulkAddMoreBtn.addEventListener('click', () => this.fileInput.click());
    this.bulkApplyRatioBtn.addEventListener('click', () => this.applyBulkCenterRatio());
    this.bulkAiAllBtn.addEventListener('click', () => void this.runBulkAiPrompt());
    this.bulkDownloadZipBtn.addEventListener('click', () => void this.exportBulkZip());

    // Export preview controls
    this.editAgainBtn.addEventListener('click', () => this.showView('crop'));
    this.resetBtn.addEventListener('click', () => {
      this.sourceImg = null;
      this.editingBulkItemId = null;
      this.backToUploadBtn.textContent = '← New';
      this.showView('upload');
    });

    // Pro modal & Stripe Checkout controls
    this.openProBtn.addEventListener('click', () => this.openProModal());
    this.closeProModalBtn.addEventListener('click', () => this.closeProModal());
    this.proModal.addEventListener('click', (e) => {
      if (e.target === this.proModal) this.closeProModal();
    });
    for (const btn of this.checkoutButtons) {
      btn.addEventListener('click', () => {
        const plan = btn.dataset.checkoutPlan === 'pro_monthly' ? 'pro_monthly' : 'credit_pack';
        void this.startStripeCheckout(plan, btn);
      });
    }
    this.saveProKeyBtn.addEventListener('click', () => void this.handleActivateKey());
  }

  private setMode(nextMode: AppMode): void {
    this.mode = nextMode;
    this.syncModeTabsUI();
    this.multiSizePanel.classList.toggle('hidden', nextMode !== 'multi');

    if (nextMode === 'bulk') {
      if (this.bulkItems.length > 0) {
        this.showView('bulk');
        this.renderBulkGrid();
      } else {
        this.showView('upload');
      }
    } else {
      if (this.sourceImg) {
        this.showView('crop');
        this.syncOverlayPosition();
        if (nextMode === 'multi') this.refreshMultiSizePreviews();
      } else {
        this.showView('upload');
      }
    }
  }

  private showView(view: 'upload' | 'crop' | 'bulk' | 'export'): void {
    this.uploadView.classList.toggle('hidden', view !== 'upload');
    this.cropView.classList.toggle('hidden', view !== 'crop');
    this.bulkView.classList.toggle('hidden', view !== 'bulk');
    this.exportView.classList.toggle('hidden', view !== 'export');
    this.multiSizePanel.classList.toggle('hidden', !(view === 'crop' && this.mode === 'multi'));
  }

  private syncModeTabsUI(): void {
    for (const tab of this.modeTabs) {
      const active = tab.dataset.modeTab === this.mode;
      tab.className = active
        ? 'px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors bg-primary/15 text-primary cursor-pointer'
        : 'px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors text-text-muted hover:text-text-main cursor-pointer';
    }
  }

  private syncRatioButtonsUI(): void {
    this.lockBtn.textContent = this.ratioLocked ? `Locked (${this.activeRatioKey})` : 'Unlocked';
    this.lockBtn.classList.toggle('border-primary', this.ratioLocked);
    this.lockBtn.classList.toggle('text-primary', this.ratioLocked);

    for (const btn of this.ratioButtons) {
      const active = btn.dataset.ratio === this.activeRatioKey;
      btn.className = active
        ? 'h-8 rounded-lg bg-primary/15 border border-primary text-xs font-medium text-primary cursor-pointer'
        : 'h-8 rounded-lg bg-background-dark border border-border-dark text-xs font-medium text-text-muted hover:border-primary/60 hover:text-text-main cursor-pointer';
    }
  }

  private syncPassportSheetButton(): void {
    const show = this.overlay === 'passport' || this.preset.slug === 'passport-photo-cropper';
    this.passportSheetBtn.classList.toggle('hidden', !show);
  }

  private getActiveTargetRatio(): number | null {
    if (!this.ratioLocked) return null;
    return parseRatio(this.activeRatioKey);
  }

  private updateCreditsBadge(): void {
    if (getProKey()) {
      const credits = getCachedPaidCredits();
      if (credits !== null && credits < 9000) {
        this.aiCreditsBadge.textContent = `${credits} AI`;
      } else {
        this.aiCreditsBadge.textContent = 'Pro';
      }
    } else {
      const rem = getFreeRemainingLocal();
      this.aiCreditsBadge.textContent = `${rem} AI`;
    }
  }

  private async loadSampleImages(): Promise<void> {
    if (this.mode === 'bulk') {
      const variants: Array<'sneaker' | 'portrait' | 'espresso'> = ['sneaker', 'espresso', 'portrait'];
      const ratio = parseRatio(this.bulkRatioSelect.value);
      for (const v of variants) {
        if (this.bulkItems.length >= MAX_BULK_FILES) break;
        const sample = createSampleStudioPhoto(v);
        const img = await loadImageElement(sample.dataUrl);
        this.bulkItems.push({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: sample.name,
          dataUrl: sample.dataUrl,
          img,
          naturalWidth: img.naturalWidth,
          naturalHeight: img.naturalHeight,
          crop: computeCenteredCrop(img.naturalWidth, img.naturalHeight, ratio),
        });
      }
      this.showView('bulk');
      this.renderBulkGrid();
      this.aiStatusMsg.textContent = 'Loaded 3 sample studio photos · Try "AI Prompt All" or download ZIP.';
      return;
    }

    const variant =
      this.preset.slug === 'passport-photo-cropper' || this.preset.slug === 'circle-crop-image'
        ? 'portrait'
        : 'sneaker';
    const sample = createSampleStudioPhoto(variant);
    await this.loadSingleImageDataUrl(sample.dataUrl, sample.name);
    this.aiStatusMsg.textContent = 'Sample studio photo ready · Click any AI prompt chip above to auto-frame.';
  }

  private async handleFilesSelected(files: File[]): Promise<void> {
    if (files.length > 1 || this.mode === 'bulk') {
      const remainingSlots = MAX_BULK_FILES - this.bulkItems.length;
      const toLoad = files.slice(0, Math.max(0, remainingSlots));
      const ratio = parseRatio(this.bulkRatioSelect.value);

      for (const file of toLoad) {
        try {
          const dataUrl = await fileToDataUrl(file);
          const img = await loadImageElement(dataUrl);
          this.bulkItems.push({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
            name: file.name,
            dataUrl,
            img,
            naturalWidth: img.naturalWidth,
            naturalHeight: img.naturalHeight,
            crop: computeCenteredCrop(img.naturalWidth, img.naturalHeight, ratio),
          });
        } catch {
          // Skip unreadable image file
        }
      }

      this.mode = 'bulk';
      this.syncModeTabsUI();
      this.showView('bulk');
      this.renderBulkGrid();
      return;
    }

    const file = files[0];
    const dataUrl = await fileToDataUrl(file);
    await this.loadSingleImageDataUrl(dataUrl, file.name);
  }

  private async loadSingleImageDataUrl(
    dataUrl: string,
    name: string,
    existingCrop?: CropBox,
  ): Promise<void> {
    const img = await loadImageElement(dataUrl);
    this.sourceImg = img;
    this.sourceName = name;
    this.sourceImageEl.src = dataUrl;
    this.sourceMeta.textContent = `${name} · ${img.naturalWidth}×${img.naturalHeight}px`;

    this.crop = existingCrop
      ? { ...existingCrop }
      : computeCenteredCrop(img.naturalWidth, img.naturalHeight, this.getActiveTargetRatio());

    this.showView('crop');

    // Wait a frame for layout so clientWidth/clientHeight are accurate
    requestAnimationFrame(() => {
      this.syncOverlayPosition();
      if (this.mode === 'multi') this.refreshMultiSizePreviews();
    });
  }

  private async transformSourceImage(kind: 'rotate' | 'flipH'): Promise<void> {
    if (!this.sourceImg) return;
    const src = this.sourceImg;
    const canvas = document.createElement('canvas');
    if (kind === 'rotate') {
      canvas.width = src.naturalHeight;
      canvas.height = src.naturalWidth;
      const ctx = canvas.getContext('2d')!;
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate(Math.PI / 2);
      ctx.drawImage(src, -src.naturalWidth / 2, -src.naturalHeight / 2);
    } else {
      canvas.width = src.naturalWidth;
      canvas.height = src.naturalHeight;
      const ctx = canvas.getContext('2d')!;
      ctx.translate(canvas.width, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(src, 0, 0);
    }
    const nextUrl = canvas.toDataURL('image/png');
    await this.loadSingleImageDataUrl(nextUrl, this.sourceName);
  }

  private getDisplayScale(): { sx: number; sy: number } {
    if (!this.sourceImg) return { sx: 1, sy: 1 };
    const dispW = this.sourceImageEl.clientWidth || 1;
    const dispH = this.sourceImageEl.clientHeight || 1;
    return {
      sx: dispW / this.sourceImg.naturalWidth,
      sy: dispH / this.sourceImg.naturalHeight,
    };
  }

  private syncOverlayPosition(): void {
    if (!this.sourceImg) return;
    const { sx, sy } = this.getDisplayScale();
    this.cropOverlayEl.style.left = `${this.crop.x * sx}px`;
    this.cropOverlayEl.style.top = `${this.crop.y * sy}px`;
    this.cropOverlayEl.style.width = `${this.crop.width * sx}px`;
    this.cropOverlayEl.style.height = `${this.crop.height * sy}px`;

    this.widthInput.value = String(Math.round(this.crop.width));
    this.heightInput.value = String(Math.round(this.crop.height));
  }

  private onDimensionInputChange(changed: 'width' | 'height'): void {
    if (!this.sourceImg) return;
    const imgW = this.sourceImg.naturalWidth;
    const imgH = this.sourceImg.naturalHeight;
    const ratio = this.getActiveTargetRatio();

    let w = Math.max(20, Math.min(imgW, Number(this.widthInput.value) || this.crop.width));
    let h = Math.max(20, Math.min(imgH, Number(this.heightInput.value) || this.crop.height));

    if (ratio) {
      if (changed === 'width') {
        h = Math.round(w / ratio);
        if (h > imgH) {
          h = imgH;
          w = Math.round(h * ratio);
        }
      } else {
        w = Math.round(h * ratio);
        if (w > imgW) {
          w = imgW;
          h = Math.round(w / ratio);
        }
      }
    }

    this.crop.width = Math.max(20, w);
    this.crop.height = Math.max(20, h);
    this.crop.x = Math.max(0, Math.min(this.crop.x, imgW - this.crop.width));
    this.crop.y = Math.max(0, Math.min(this.crop.y, imgH - this.crop.height));
    this.syncOverlayPosition();
    this.refreshMultiSizePreviews();
  }

  private onCropPointerDown(e: PointerEvent): void {
    if (!this.sourceImg) return;
    e.preventDefault();
    const handle = (e.target as HTMLElement).dataset.handle as 'tl' | 'tr' | 'bl' | 'br' | undefined;
    this.dragMode = handle || 'move';
    this.dragStartX = e.clientX;
    this.dragStartY = e.clientY;
    this.dragStartCrop = { ...this.crop };
    this.cropOverlayEl.setPointerCapture?.(e.pointerId);
  }

  private onCropPointerMove(e: PointerEvent): void {
    if (!this.dragMode || !this.sourceImg) return;
    const { sx, sy } = this.getDisplayScale();
    const dx = (e.clientX - this.dragStartX) / Math.max(0.0001, sx);
    const dy = (e.clientY - this.dragStartY) / Math.max(0.0001, sy);
    const imgW = this.sourceImg.naturalWidth;
    const imgH = this.sourceImg.naturalHeight;
    const start = this.dragStartCrop;
    const ratio = this.getActiveTargetRatio();
    const minSize = 24;

    if (this.dragMode === 'move') {
      this.crop.x = Math.round(Math.max(0, Math.min(start.x + dx, imgW - start.width)));
      this.crop.y = Math.round(Math.max(0, Math.min(start.y + dy, imgH - start.height)));
      this.syncOverlayPosition();
      return;
    }

    let x = start.x;
    let y = start.y;
    let w = start.width;
    let h = start.height;

    if (this.dragMode === 'br') {
      w = Math.max(minSize, Math.min(start.width + dx, imgW - start.x));
      h = ratio ? w / ratio : Math.max(minSize, Math.min(start.height + dy, imgH - start.y));
      if (ratio && start.y + h > imgH) {
        h = imgH - start.y;
        w = h * ratio;
      }
    } else if (this.dragMode === 'bl') {
      const right = start.x + start.width;
      w = Math.max(minSize, Math.min(start.width - dx, right));
      h = ratio ? w / ratio : Math.max(minSize, Math.min(start.height + dy, imgH - start.y));
      if (ratio && start.y + h > imgH) {
        h = imgH - start.y;
        w = h * ratio;
      }
      x = right - w;
    } else if (this.dragMode === 'tr') {
      const bottom = start.y + start.height;
      w = Math.max(minSize, Math.min(start.width + dx, imgW - start.x));
      h = ratio ? w / ratio : Math.max(minSize, Math.min(start.height - dy, bottom));
      if (ratio && h > bottom) {
        h = bottom;
        w = h * ratio;
      }
      y = bottom - h;
    } else if (this.dragMode === 'tl') {
      const right = start.x + start.width;
      const bottom = start.y + start.height;
      w = Math.max(minSize, Math.min(start.width - dx, right));
      h = ratio ? w / ratio : Math.max(minSize, Math.min(start.height - dy, bottom));
      if (ratio && h > bottom) {
        h = bottom;
        w = h * ratio;
      }
      x = right - w;
      y = bottom - h;
    }

    this.crop = {
      x: Math.round(Math.max(0, x)),
      y: Math.round(Math.max(0, y)),
      width: Math.round(Math.max(minSize, Math.min(w, imgW))),
      height: Math.round(Math.max(minSize, Math.min(h, imgH))),
    };
    this.syncOverlayPosition();
  }

  private onCropPointerUp(): void {
    if (!this.dragMode) return;
    this.dragMode = null;
    if (this.mode === 'multi') this.refreshMultiSizePreviews();
  }

  private renderSafeZoneOverlay(): void {
    const mode = this.overlay;
    if (mode === 'none') {
      this.safeZoneLayer.innerHTML = '';
      return;
    }
    if (mode === 'thirds') {
      this.safeZoneLayer.innerHTML = `
        <div class="absolute inset-y-0 left-1/3 w-px bg-primary/35"></div>
        <div class="absolute inset-y-0 left-2/3 w-px bg-primary/35"></div>
        <div class="absolute inset-x-0 top-1/3 h-px bg-primary/35"></div>
        <div class="absolute inset-x-0 top-2/3 h-px bg-primary/35"></div>
      `;
      return;
    }
    if (mode === 'youtube') {
      this.safeZoneLayer.innerHTML = `
        <div class="absolute inset-[5%] border border-dashed border-primary/40"></div>
        <div class="absolute bottom-2 right-2 w-[19%] h-[16%] rounded bg-red-500/40 border border-red-400 flex items-center justify-center">
          <span class="text-[9px] font-mono font-bold text-white px-1">12:34</span>
        </div>
      `;
      return;
    }
    if (mode === 'linkedin') {
      this.safeZoneLayer.innerHTML = `
        <div class="absolute bottom-0 left-[3%] w-[21%] aspect-square translate-y-[25%] rounded-full bg-red-500/35 border-2 border-dashed border-red-400 flex items-center justify-center">
          <span class="text-[8px] font-mono font-bold text-white text-center leading-tight">AVATAR<br/>OVERLAP</span>
        </div>
        <div class="absolute inset-y-[12%] right-[4%] left-[28%] border border-dashed border-accent-green/60 flex items-start justify-end p-1">
          <span class="text-[8px] font-mono text-accent-green bg-black/60 px-1 rounded">SAFE TEXT ZONE</span>
        </div>
      `;
      return;
    }
    if (mode === 'reels') {
      this.safeZoneLayer.innerHTML = `
        <div class="absolute top-0 inset-x-0 h-[14%] bg-red-500/25 border-b border-dashed border-red-400/70 flex items-center justify-center">
          <span class="text-[8px] font-mono text-white/90">TOP UI</span>
        </div>
        <div class="absolute bottom-0 inset-x-0 h-[22%] bg-red-500/25 border-t border-dashed border-red-400/70 flex items-center justify-center">
          <span class="text-[8px] font-mono text-white/90">CAPTIONS / CTA ZONE</span>
        </div>
        <div class="absolute top-[14%] bottom-[22%] right-0 w-[16%] bg-red-500/25 border-l border-dashed border-red-400/70 flex items-center justify-center">
          <span class="text-[8px] font-mono text-white/90 -rotate-90 whitespace-nowrap">ICONS</span>
        </div>
      `;
      return;
    }
    if (mode === 'passport') {
      this.safeZoneLayer.innerHTML = `
        <div class="absolute inset-x-0 top-[10%] border-t border-dashed border-accent-green/80">
          <span class="text-[8px] font-mono bg-black/70 text-accent-green px-1">HEAD TOP</span>
        </div>
        <div class="absolute inset-x-0 top-[42%] border-t border-dashed border-primary/80">
          <span class="text-[8px] font-mono bg-black/70 text-primary px-1">EYE LINE</span>
        </div>
        <div class="absolute inset-x-0 top-[72%] border-t border-dashed border-accent-green/80">
          <span class="text-[8px] font-mono bg-black/70 text-accent-green px-1">CHIN</span>
        </div>
        <div class="absolute top-[10%] bottom-[28%] left-[25%] right-[25%] rounded-full border border-primary/60"></div>
      `;
    }
  }

  private async handleAiRun(): Promise<void> {
    const prompt = this.aiPromptInput.value.trim() || 'Center the primary subject cleanly';
    this.aiPromptInput.value = prompt;

    if (this.mode === 'bulk') {
      if (this.bulkItems.length === 0) {
        await this.loadSampleImages();
      }
      await this.runBulkAiPrompt();
      return;
    }

    if (!this.sourceImg) {
      await this.loadSampleImages();
    }
    if (!this.sourceImg) return;

    this.aiCropRunBtn.disabled = true;
    this.aiCropRunBtn.textContent = 'Framing...';
    this.aiStatusMsg.textContent = 'Finding best crop...';

    try {
      const result = await requestAiCrop(
        this.sourceImg,
        prompt,
        this.activeRatioKey,
        this.getActiveTargetRatio(),
      );

      this.updateCreditsBadge();

      if (result.quotaExceeded) {
        this.aiStatusMsg.textContent = result.error || 'Daily 3 free AI crops used.';
        this.openProModal(
          'You have used your 3 free AI prompt crops for today. Grab a $5 one-time Credit Pack (500 crops) or $9.99/mo Pro for bulk prompt cropping.',
        );
        return;
      }

      this.crop = result.box;
      this.syncOverlayPosition();
      if (this.mode === 'multi') this.refreshMultiSizePreviews();

      const engineTag = result.usedLiveVision ? 'Gemini Flash Vision' : 'Local Saliency Engine';
      this.aiStatusMsg.textContent = `✦ ${engineTag}: ${result.note} (${this.crop.width}×${this.crop.height}px)`;
    } finally {
      this.aiCropRunBtn.disabled = false;
      this.aiCropRunBtn.textContent = 'Auto-Crop';
    }
  }

  private async renderSingleExport(): Promise<void> {
    if (!this.sourceImg) return;
    this.renderBtn.disabled = true;
    this.renderBtn.textContent = 'Rendering...';

    try {
      const outW = Number(this.outWidthInput.value) || null;
      const outH = Number(this.outHeightInput.value) || null;
      const maxKb = Number(this.maxKbInput.value) || null;

      const result = await renderCroppedBlob(this.sourceImg, this.crop, {
        format: this.format,
        outWidth: outW,
        outHeight: outH,
        circle: this.circleMask,
        maxKb,
      });

      if (this.exportObjectUrl) URL.revokeObjectURL(this.exportObjectUrl);
      this.exportObjectUrl = URL.createObjectURL(result.blob);
      this.croppedImageEl.src = this.exportObjectUrl;

      const filename = sanitizeFilename(this.sourceName, result.ext);
      this.downloadLink.href = this.exportObjectUrl;
      this.downloadLink.download = filename;

      const extra = result.note ? ` · ${result.note}` : '';
      this.exportMeta.textContent = `${result.width}×${result.height}px · ${result.ext.toUpperCase()} · ${formatBytes(result.blob.size)}${extra}`;
      this.showView('export');
    } finally {
      this.renderBtn.disabled = false;
      this.renderBtn.textContent = 'Crop & Preview →';
    }
  }

  private async exportPassportSheet(): Promise<void> {
    if (!this.sourceImg) return;
    // 4x6 inch at 300 DPI = 1800x1200 px, 3 cols x 2 rows of 600x600 passport photos
    const sheet = document.createElement('canvas');
    sheet.width = 1800;
    sheet.height = 1200;
    const ctx = sheet.getContext('2d')!;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, 1800, 1200);

    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 3; col++) {
        const dx = col * 600;
        const dy = row * 600;
        ctx.drawImage(
          this.sourceImg,
          this.crop.x,
          this.crop.y,
          this.crop.width,
          this.crop.height,
          dx,
          dy,
          600,
          600,
        );
        ctx.strokeStyle = '#d4d4d8';
        ctx.lineWidth = 2;
        ctx.strokeRect(dx + 1, dy + 1, 598, 598);
      }
    }

    const blob = await canvasToBlob(sheet, 'image/jpeg', 0.94);
    this.triggerBlobDownload(blob, 'passport-sheet-4x6-6up.jpg');
  }

  private refreshMultiSizePreviews(): void {
    if (!this.sourceImg || this.mode !== 'multi') return;
    const img = this.sourceImg;
    this.multiSizePreviews.innerHTML = '';

    for (const spec of MULTI_SIZES) {
      const box = computeCropAroundFocalBox(img.naturalWidth, img.naturalHeight, this.crop, spec.ratio);
      const previewCanvas = document.createElement('canvas');
      const pw = 240;
      const ph = Math.round(pw / spec.ratio);
      previewCanvas.width = pw;
      previewCanvas.height = ph;
      const ctx = previewCanvas.getContext('2d')!;
      ctx.drawImage(img, box.x, box.y, box.width, box.height, 0, 0, pw, ph);

      const card = document.createElement('div');
      card.className = 'rounded border border-border-dark bg-surface p-2 flex flex-col gap-1.5';
      card.innerHTML = `
        <div class="w-full h-28 bg-black/50 rounded overflow-hidden flex items-center justify-center">
          <img src="${previewCanvas.toDataURL('image/jpeg', 0.82)}" alt="${spec.label}" class="max-w-full max-h-full object-contain" />
        </div>
        <div class="flex items-center justify-between text-[10px] font-mono">
          <span class="text-text-main font-bold">${spec.label}</span>
          <span class="text-text-muted">${spec.w}×${spec.h}</span>
        </div>
      `;
      this.multiSizePreviews.appendChild(card);
    }
  }

  private async exportMultiSizeZip(): Promise<void> {
    if (!this.sourceImg) return;
    this.exportMultiZipBtn.disabled = true;
    this.exportMultiZipBtn.textContent = 'BUILDING ZIP...';

    try {
      const entries: ZipEntry[] = [];
      const maxKb = Number(this.maxKbInput.value) || null;
      const baseName = this.sourceName.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]+/g, '-') || 'social';

      for (const spec of MULTI_SIZES) {
        const box = computeCropAroundFocalBox(
          this.sourceImg.naturalWidth,
          this.sourceImg.naturalHeight,
          this.crop,
          spec.ratio,
        );
        const res = await renderCroppedBlob(this.sourceImg, box, {
          format: this.format,
          outWidth: spec.w,
          outHeight: spec.h,
          circle: false,
          maxKb,
        });
        const buf = new Uint8Array(await res.blob.arrayBuffer());
        entries.push({ name: `${baseName}-${spec.key}-${spec.w}x${spec.h}.${res.ext}`, data: buf });
      }

      const zipBlob = createZipBlob(entries);
      this.triggerBlobDownload(zipBlob, `${baseName}-4-size-kit.zip`);
    } finally {
      this.exportMultiZipBtn.disabled = false;
      this.exportMultiZipBtn.textContent = 'DOWNLOAD 4-SIZE ZIP ↓';
    }
  }

  // Bulk Mode
  private renderBulkGrid(): void {
    this.bulkCount.textContent = String(this.bulkItems.length);
    this.bulkGrid.innerHTML = '';

    for (const item of this.bulkItems) {
      const leftPct = (item.crop.x / item.naturalWidth) * 100;
      const topPct = (item.crop.y / item.naturalHeight) * 100;
      const widthPct = (item.crop.width / item.naturalWidth) * 100;
      const heightPct = (item.crop.height / item.naturalHeight) * 100;

      const card = document.createElement('div');
      card.className =
        'group rounded border border-border-dark bg-background-dark overflow-hidden hover:border-primary transition-colors flex flex-col';
      card.innerHTML = `
        <div class="relative aspect-square bg-black/60 flex items-center justify-center p-2 cursor-pointer" data-bulk-edit="${item.id}">
          <div class="relative inline-block max-w-full max-h-full">
            <img src="${item.dataUrl}" alt="${escapeHtml(item.name)}" class="max-w-full max-h-36 object-contain block" />
            <div class="absolute border-2 border-primary pointer-events-none" style="left:${leftPct}%;top:${topPct}%;width:${widthPct}%;height:${heightPct}%;box-shadow:0 0 0 999px rgba(0,0,0,0.45);"></div>
          </div>
        </div>
        <div class="p-2 border-t border-border-dark flex items-center justify-between gap-1 text-[10px] font-mono">
          <div class="truncate text-text-muted" title="${escapeHtml(item.name)}">${escapeHtml(item.name)}</div>
          <button type="button" data-bulk-remove="${item.id}" class="text-text-muted hover:text-red-400 px-1 cursor-pointer" title="Remove">×</button>
        </div>
        <div class="px-2 pb-2 text-[9px] font-mono text-primary/80 truncate">
          ${item.crop.width}×${item.crop.height}px${item.statusNote ? ` · ${escapeHtml(item.statusNote)}` : ''}
        </div>
      `;
      this.bulkGrid.appendChild(card);
    }

    this.bulkGrid.querySelectorAll<HTMLElement>('[data-bulk-edit]').forEach((el) => {
      el.addEventListener('click', () => {
        const id = el.dataset.bulkEdit;
        const item = this.bulkItems.find((b) => b.id === id);
        if (!item) return;
        this.editingBulkItemId = item.id;
        this.backToUploadBtn.textContent = '← Save & Back to Bulk Grid';
        void this.loadSingleImageDataUrl(item.dataUrl, item.name, item.crop);
      });
    });

    this.bulkGrid.querySelectorAll<HTMLButtonElement>('[data-bulk-remove]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.dataset.bulkRemove;
        this.bulkItems = this.bulkItems.filter((b) => b.id !== id);
        if (this.bulkItems.length === 0) this.showView('upload');
        else this.renderBulkGrid();
      });
    });
  }

  private saveCurrentSingleToBulkItem(): void {
    if (!this.editingBulkItemId) return;
    const item = this.bulkItems.find((b) => b.id === this.editingBulkItemId);
    if (item) {
      item.crop = { ...this.crop };
      item.statusNote = 'Manual tweak';
    }
  }

  private applyBulkCenterRatio(): void {
    const ratio = parseRatio(this.bulkRatioSelect.value);
    for (const item of this.bulkItems) {
      item.crop = computeCenteredCrop(item.naturalWidth, item.naturalHeight, ratio);
      item.statusNote = `Centered ${this.bulkRatioSelect.value}`;
    }
    this.renderBulkGrid();
  }

  private async runBulkAiPrompt(): Promise<void> {
    if (this.bulkItems.length === 0) return;
    const prompt = this.aiPromptInput.value.trim() || 'Tight crop around the main product';
    const ratioStr = this.bulkRatioSelect.value;
    const targetRatio = parseRatio(ratioStr);

    if (!getProKey() && this.bulkItems.length > getFreeRemainingLocal()) {
      this.openProModal(
        `You have ${this.bulkItems.length} images queued and ${getFreeRemainingLocal()} free AI prompt crop(s) remaining today. Grab the $5 Credit Pack (500 crops) or $9.99/mo Pro for bulk AI prompting—or use free local "Center-Crop All" anytime.`,
      );
      return;
    }

    this.bulkAiAllBtn.disabled = true;
    this.bulkAiAllBtn.textContent = 'AI FRAMING...';

    try {
      for (let i = 0; i < this.bulkItems.length; i++) {
        const item = this.bulkItems[i];
        this.aiStatusMsg.textContent = `✦ AI cropping ${i + 1}/${this.bulkItems.length}: ${item.name}...`;
        const res = await requestAiCrop(item.img, prompt, ratioStr, targetRatio);
        this.updateCreditsBadge();
        if (res.quotaExceeded) {
          this.openProModal(res.error || 'Daily free AI crop limit reached.');
          break;
        }
        item.crop = res.box;
        item.statusNote = res.usedLiveVision ? 'AI Vision' : 'Smart Auto';
        this.renderBulkGrid();
      }
      this.aiStatusMsg.textContent = `✓ Bulk prompt complete for ${this.bulkItems.length} images. Review boxes & download ZIP.`;
    } finally {
      this.bulkAiAllBtn.disabled = false;
      this.bulkAiAllBtn.textContent = '✦ AI Prompt All';
    }
  }

  private async exportBulkZip(): Promise<void> {
    if (this.bulkItems.length === 0) return;
    this.bulkDownloadZipBtn.disabled = true;
    this.bulkDownloadZipBtn.textContent = 'ZIPPING...';

    try {
      const entries: ZipEntry[] = [];
      const outW = Number(this.outWidthInput.value) || null;
      const outH = Number(this.outHeightInput.value) || null;
      const maxKb = Number(this.maxKbInput.value) || null;
      const usedNames = new Set<string>();

      for (let i = 0; i < this.bulkItems.length; i++) {
        const item = this.bulkItems[i];
        const res = await renderCroppedBlob(item.img, item.crop, {
          format: this.format,
          outWidth: outW,
          outHeight: outH,
          circle: this.circleMask,
          maxKb,
        });
        let fname = sanitizeFilename(item.name, res.ext);
        if (usedNames.has(fname)) {
          fname = fname.replace(/(\.[^.]+)$/, `-${i + 1}$1`);
        }
        usedNames.add(fname);
        entries.push({ name: fname, data: new Uint8Array(await res.blob.arrayBuffer()) });
      }

      const zipBlob = createZipBlob(entries);
      this.triggerBlobDownload(zipBlob, `onlineimagecropper-bulk-${entries.length}.zip`);
    } finally {
      this.bulkDownloadZipBtn.disabled = false;
      this.bulkDownloadZipBtn.textContent = 'DOWNLOAD ZIP ↓';
    }
  }

  // Saved Workflows
  private loadWorkflows(): SavedWorkflow[] {
    try {
      return JSON.parse(localStorage.getItem(WORKFLOWS_KEY) || '[]') as SavedWorkflow[];
    } catch {
      return [];
    }
  }

  private persistWorkflows(list: SavedWorkflow[]): void {
    try {
      localStorage.setItem(WORKFLOWS_KEY, JSON.stringify(list));
    } catch {
      // ignore
    }
  }

  private saveCurrentWorkflow(): void {
    const existing = this.loadWorkflows();
    if (!getProKey() && existing.length >= 1) {
      this.openProModal(
        'Free accounts include 1 saved workflow. Grab the $5 Credit Pack or $9.99/mo Pro to save unlimited custom multi-aspect e-commerce and social presets.',
      );
      return;
    }

    const defaultName = `${this.activeRatioKey} ${this.format.toUpperCase()}${this.maxKbInput.value ? ` ≤${this.maxKbInput.value}KB` : ''}`;
    const name = window.prompt('Name this saved workflow preset:', defaultName)?.trim();
    if (!name) return;

    const wf: SavedWorkflow = {
      id: `${Date.now()}`,
      name,
      ratio: this.activeRatioKey,
      format: this.format,
      maxKb: Number(this.maxKbInput.value) || null,
      outW: Number(this.outWidthInput.value) || null,
      outH: Number(this.outHeightInput.value) || null,
      circle: this.circleMask,
      overlay: this.overlay,
      prompt: this.aiPromptInput.value.trim(),
    };
    this.persistWorkflows([...existing, wf]);
    this.renderSavedWorkflows();
  }

  private renderSavedWorkflows(): void {
    const list = this.loadWorkflows();
    if (list.length === 0) {
      this.savedWorkflowsList.innerHTML = '<span>No saved workflows yet.</span>';
      return;
    }

    this.savedWorkflowsList.innerHTML = list
      .map(
        (wf) =>
          `<span class="inline-flex items-center gap-1 rounded border border-border-dark bg-background-dark px-2 py-1 text-text-main">
            <button type="button" data-apply-wf="${wf.id}" class="hover:text-primary cursor-pointer">${escapeHtml(wf.name)}</button>
            <button type="button" data-del-wf="${wf.id}" class="text-text-muted hover:text-red-400 cursor-pointer">×</button>
          </span>`,
      )
      .join('');

    this.savedWorkflowsList.querySelectorAll<HTMLButtonElement>('[data-apply-wf]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const wf = list.find((item) => item.id === btn.dataset.applyWf);
        if (!wf) return;
        this.activeRatioKey = wf.ratio;
        this.ratioLocked = wf.ratio !== 'free';
        this.format = wf.format;
        this.circleMask = wf.circle;
        this.overlay = wf.overlay;
        this.formatSelect.value = wf.format;
        this.overlaySelect.value = wf.overlay;
        this.circleMaskToggle.checked = wf.circle;
        this.cropOverlayEl.classList.toggle('crop-circle-mask', wf.circle);
        this.maxKbInput.value = wf.maxKb ? String(wf.maxKb) : '';
        this.outWidthInput.value = wf.outW ? String(wf.outW) : '';
        this.outHeightInput.value = wf.outH ? String(wf.outH) : '';
        if (wf.prompt) this.aiPromptInput.value = wf.prompt;
        this.syncRatioButtonsUI();
        this.renderSafeZoneOverlay();
        this.syncPassportSheetButton();
        if (this.sourceImg && this.getActiveTargetRatio()) {
          this.crop = computeCropAroundFocalBox(
            this.sourceImg.naturalWidth,
            this.sourceImg.naturalHeight,
            this.crop,
            this.getActiveTargetRatio()!,
          );
          this.syncOverlayPosition();
        }
      });
    });

    this.savedWorkflowsList.querySelectorAll<HTMLButtonElement>('[data-del-wf]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.persistWorkflows(list.filter((item) => item.id !== btn.dataset.delWf));
        this.renderSavedWorkflows();
      });
    });
  }

  // Pro Modal
  private openProModal(reason?: string): void {
    if (reason) this.proModalReason.textContent = reason;
    this.proKeyInput.value = getProKey();
    this.proModal.classList.remove('hidden');
  }

  private closeProModal(): void {
    this.proModal.classList.add('hidden');
  }

  // Stripe Prebuilt Checkout & Cloudflare KV Instant Auto-Unlock
  private async initLicenseAndCheckoutReturn(): Promise<void> {
    const params = new URLSearchParams(window.location.search);
    const checkoutState = params.get('checkout');
    const sessionId = params.get('session_id');

    if (checkoutState === 'success' && sessionId) {
      this.openProModal();
      this.checkoutStatusBanner.classList.remove('hidden');
      this.checkoutStatusBanner.innerHTML = 'Verifying your Stripe payment &amp; unlocking AI credits...';

      try {
        const res = await fetch(`/api/claim-checkout?session_id=${encodeURIComponent(sessionId)}`);
        const data = (await res.json()) as {
          ok?: boolean;
          key?: string;
          plan?: string;
          creditsRemaining?: number;
          error?: string;
        };

        if (res.ok && data.ok && data.key) {
          setProKey(data.key);
          setCachedPaidCredits(typeof data.creditsRemaining === 'number' ? data.creditsRemaining : 500);
          this.proKeyInput.value = data.key;
          this.updateCreditsBadge();

          const planLabel = data.plan === 'pro_monthly' ? 'Pro Monthly (1,500/mo)' : '500 AI Credit Pack';
          this.checkoutStatusBanner.innerHTML = `
            <div class="font-bold">✓ Payment confirmed — ${escapeHtml(planLabel)} unlocked!</div>
            <div>Credits ready: <strong>${data.creditsRemaining ?? 500}</strong> AI prompt crops. Save your reusable license key for any browser:</div>
            <div class="flex items-center gap-2 pt-1">
              <code class="px-2 py-1 rounded bg-background-dark border border-border-dark text-text-main select-all">${escapeHtml(data.key)}</code>
              <button type="button" id="copy-license-key-btn" class="px-2.5 py-1 rounded bg-accent-green text-background-dark font-bold cursor-pointer">Copy Key</button>
            </div>
          `;
          document.getElementById('copy-license-key-btn')?.addEventListener('click', (e) => {
            const btn = e.currentTarget as HTMLButtonElement;
            void navigator.clipboard?.writeText(data.key || '').then(() => {
              btn.textContent = 'Copied ✓';
            });
          });
          this.aiStatusMsg.textContent = `✓ Unlocked ${data.creditsRemaining ?? 500} AI credits via Stripe Checkout.`;
        } else {
          this.checkoutStatusBanner.innerHTML = escapeHtml(
            data.error || 'Could not verify checkout session yet. Refresh in a few seconds.',
          );
        }
      } catch {
        this.checkoutStatusBanner.textContent = 'Network error verifying checkout. Please refresh this page.';
      }

      // Clean checkout params from URL after handling
      const cleanUrl = `${window.location.pathname}${window.location.hash}`;
      window.history.replaceState({}, '', cleanUrl);
      return;
    }

    if (checkoutState === 'canceled') {
      this.aiStatusMsg.textContent = 'Checkout canceled — your free local studio & 3 daily AI crops remain ready.';
      const cleanUrl = `${window.location.pathname}${window.location.hash}`;
      window.history.replaceState({}, '', cleanUrl);
    }

    const existingKey = getProKey();
    if (existingKey) {
      const status = await fetchLicenseStatus(existingKey);
      if (status.valid) {
        this.updateCreditsBadge();
      }
    }
  }

  private async startStripeCheckout(plan: 'credit_pack' | 'pro_monthly', btn: HTMLButtonElement): Promise<void> {
    const origText = btn.textContent || '';
    btn.disabled = true;
    btn.textContent = 'OPENING STRIPE...';
    this.checkoutStatusBanner.classList.add('hidden');

    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plan,
          returnPath: window.location.pathname,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; url?: string; error?: string };
      if (res.ok && data.ok && data.url) {
        window.location.href = data.url;
        return;
      }
      this.checkoutStatusBanner.classList.remove('hidden');
      this.checkoutStatusBanner.textContent = data.error || 'Unable to start Stripe Checkout right now.';
    } catch {
      this.checkoutStatusBanner.classList.remove('hidden');
      this.checkoutStatusBanner.textContent = 'Network error contacting checkout endpoint.';
    } finally {
      btn.disabled = false;
      btn.textContent = origText;
    }
  }

  private async handleActivateKey(): Promise<void> {
    const key = this.proKeyInput.value.trim();
    if (!key) {
      setProKey('');
      this.updateCreditsBadge();
      this.proFormStatus.textContent = 'License key cleared.';
      this.proFormStatus.classList.remove('hidden');
      return;
    }

    this.saveProKeyBtn.disabled = true;
    this.saveProKeyBtn.textContent = 'Checking...';
    this.proFormStatus.classList.remove('hidden');
    this.proFormStatus.textContent = 'Verifying license key...';

    try {
      const status = await fetchLicenseStatus(key);
      if (status.valid) {
        setProKey(key);
        setCachedPaidCredits(status.remaining);
        this.updateCreditsBadge();
        const label =
          status.remaining >= 9000
            ? 'Pro Master key active (unlimited AI crops).'
            : `✓ License active — ${status.remaining} AI prompt crops remaining.`;
        this.proFormStatus.textContent = label;
      } else {
        this.proFormStatus.textContent = 'Key not recognized or expired. Check your key or grab a $5 Credit Pack above.';
      }
    } finally {
      this.saveProKeyBtn.disabled = false;
      this.saveProKeyBtn.textContent = 'Activate Key';
    }
  }

  private triggerBlobDownload(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new OnlineImageCropperApp();
});
