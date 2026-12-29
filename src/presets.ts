import {
  LAST_UPDATED as RAW_LAST_UPDATED,
  PAGE_PRESETS as RAW_PAGE_PRESETS,
  SITE_NAME as RAW_SITE_NAME,
  SITE_URL as RAW_SITE_URL,
} from './presets-data.mjs';

export interface PagePresetConfig {
  slug: string;
  path: string;
  navLabel: string;
  title: string;
  metaDescription: string;
  h1: string;
  subtitle: string;
  defaultMode: 'single' | 'bulk' | 'multi';
  defaultRatio: string;
  defaultFormat: 'png' | 'jpeg' | 'webp';
  defaultCircle?: boolean;
  defaultMaxKb?: number;
  defaultOverlay?: 'thirds' | 'none' | 'youtube' | 'linkedin' | 'reels' | 'passport';
  defaultPrompt?: string;
  exportWidth?: number;
  exportHeight?: number;
  promptChips: string[];
  seoSections: Array<{ heading: string; body: string }>;
  faqs: Array<{ question: string; answer: string }>;
}

export const SITE_URL: string = RAW_SITE_URL;
export const SITE_NAME: string = RAW_SITE_NAME;
export const LAST_UPDATED: string = RAW_LAST_UPDATED;
export const PAGE_PRESETS: PagePresetConfig[] = RAW_PAGE_PRESETS as PagePresetConfig[];

export function getPresetByPath(pathname: string): PagePresetConfig {
  const clean = pathname.replace(/\/+$/, '') || '/';
  return (
    PAGE_PRESETS.find((p) => (p.path.replace(/\/+$/, '') || '/') === clean) || PAGE_PRESETS[0]
  );
}
