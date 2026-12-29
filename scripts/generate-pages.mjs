import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LAST_UPDATED, PAGE_PRESETS, SITE_NAME, SITE_URL } from '../src/presets-data.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const distDir = path.join(rootDir, 'dist');
const templatePath = path.join(distDir, 'index.html');

if (!fs.existsSync(templatePath)) {
  console.error('dist/index.html not found. Run `vite build` first.');
  process.exit(1);
}

const baseHtml = fs.readFileSync(templatePath, 'utf8');

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderJsonLd(preset) {
  const canonicalUrl = `${SITE_URL}${preset.path}`;
  const graph = [
    {
      '@type': 'WebApplication',
      '@id': `${canonicalUrl}#app`,
      name: preset.title,
      url: canonicalUrl,
      applicationCategory: 'MultimediaApplication',
      operatingSystem: 'Any (Web Browser)',
      description: preset.metaDescription,
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD',
      },
      featureList: [
        '100% Local HTML5 Canvas Pixel Cropping',
        'AI Auto-Crop by Natural-Language Prompt',
        'Bulk 50-Image Batch Cropping to Local ZIP',
        'Circle Mask Transparent PNG Export',
        'Exact KB File Size Binary-Search Compression',
        'Live Platform Safe-Zone Overlays (YouTube, LinkedIn, Reels, Passport)',
        'Multi-Size 4-Aspect Social Export Kit',
      ],
    },
    {
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: `${SITE_URL}/`,
        },
        ...(preset.slug
          ? [
              {
                '@type': 'ListItem',
                position: 2,
                name: preset.navLabel,
                item: canonicalUrl,
              },
            ]
          : []),
      ],
    },
  ];

  if (preset.faqs && preset.faqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: preset.faqs.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  return `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>`;
}

function renderSeoContent(preset) {
  const sectionsHtml = preset.seoSections
    .map(
      (sec) => `
      <article class="rounded-2xl border border-border-dark/80 bg-surface/60 p-5 sm:p-6">
        <h2 class="text-base font-semibold text-text-main mb-2">${escapeHtml(sec.heading)}</h2>
        <p class="text-sm text-text-muted leading-relaxed">${escapeHtml(sec.body)}</p>
      </article>`,
    )
    .join('');

  const faqsHtml = preset.faqs
    .map(
      (faq) => `
      <details class="rounded-xl border border-border-dark/80 bg-surface/60 p-4 group">
        <summary class="font-medium text-sm text-text-main cursor-pointer list-none flex items-center justify-between gap-3">
          <span>${escapeHtml(faq.question)}</span>
          <span class="text-primary text-sm shrink-0 group-open:rotate-45 transition-transform">+</span>
        </summary>
        <p class="text-sm text-text-muted leading-relaxed mt-3 pt-3 border-t border-border-dark/70">${escapeHtml(faq.answer)}</p>
      </details>`,
    )
    .join('');

  const relatedLinksHtml = PAGE_PRESETS.filter((p) => p.path !== preset.path)
    .map(
      (p) =>
        `<a href="${p.path}" class="rounded-xl border border-border-dark/80 bg-surface/60 hover:border-primary/60 px-4 py-2.5 text-xs font-medium text-text-main hover:text-primary transition-colors flex items-center justify-between gap-2">
          <span>${escapeHtml(p.navLabel)}</span>
          <span class="text-text-muted">→</span>
        </a>`,
    )
    .join('');

  return `
    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
      ${sectionsHtml}
    </div>
    <div>
      <h2 class="text-base font-semibold text-text-main mb-3">Frequently Asked Questions</h2>
      <div class="space-y-2.5">
        ${faqsHtml}
      </div>
    </div>
    <div>
      <h2 class="text-xs font-semibold uppercase tracking-wider text-text-muted mb-3">More Presets</h2>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        ${relatedLinksHtml}
      </div>
    </div>
  `;
}

function buildPresetHtml(preset) {
  const canonicalUrl = `${SITE_URL}${preset.path}`;
  let html = baseHtml;

  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtml(preset.title)}</title>`);
  html = html.replace(
    /<meta\s+name="description"[\s\S]*?\/>/,
    `<meta name="description" id="meta-desc" content="${escapeHtml(preset.metaDescription)}" />`,
  );
  html = html.replace(
    /<link rel="canonical" href="[^"]*" \/>/,
    `<link rel="canonical" href="${canonicalUrl}" />`,
  );
  html = html.replace(
    /<meta property="og:url" content="[^"]*" \/>/,
    `<meta property="og:url" content="${canonicalUrl}" />`,
  );
  html = html.replace(
    /<meta property="og:title" content="[^"]*" \/>/,
    `<meta property="og:title" content="${escapeHtml(preset.title)}" />`,
  );
  html = html.replace(
    /<meta\s+property="og:description"[\s\S]*?\/>/,
    `<meta property="og:description" content="${escapeHtml(preset.metaDescription)}" />`,
  );
  html = html.replace(
    /<meta name="twitter:title" content="[^"]*" \/>/,
    `<meta name="twitter:title" content="${escapeHtml(preset.title)}" />`,
  );
  html = html.replace(
    /<meta\s+name="twitter:description"[\s\S]*?\/>/,
    `<meta name="twitter:description" content="${escapeHtml(preset.metaDescription)}" />`,
  );

  html = html.replace('<!--JSON_LD_PLACEHOLDER-->', renderJsonLd(preset));
  html = html.replace(
    /<h1 id="page-h1"[^>]*>[\s\S]*?<\/h1>/,
    `<h1 id="page-h1" class="text-xl sm:text-2xl font-bold tracking-tight text-text-main">${escapeHtml(preset.h1)}</h1>`,
  );
  html = html.replace(
    /<p id="page-subtitle"[^>]*>[\s\S]*?<\/p>/,
    `<p id="page-subtitle" class="text-sm text-text-muted mt-0.5">${escapeHtml(preset.subtitle)}</p>`,
  );

  // Inject preset prompt chips statically for SSR/SEO
  if (preset.promptChips && preset.promptChips.length > 0) {
    const chipsMarkup = preset.promptChips
      .map(
        (chip) =>
          `<button type="button" data-prompt-chip="${escapeHtml(chip)}" class="px-3 py-1 rounded-full text-xs font-medium bg-surface border border-border-dark text-text-muted hover:border-primary/60 hover:text-text-main transition-colors cursor-pointer">${escapeHtml(chip)}</button>`,
      )
      .join('');
    html = html.replace(
      /<div id="prompt-chips"[^>]*>[\s\S]*?<\/div>/,
      `<div id="prompt-chips" class="flex flex-wrap gap-1.5">${chipsMarkup}</div>`,
    );
  }

  html = html.replace('<!--SEO_CONTENT_PLACEHOLDER-->', renderSeoContent(preset));
  return html;
}

// 1. Write all 9 programmatic preset pages
for (const preset of PAGE_PRESETS) {
  const html = buildPresetHtml(preset);
  if (!preset.slug) {
    fs.writeFileSync(path.join(distDir, 'index.html'), html, 'utf8');
  } else {
    const dir = path.join(distDir, preset.slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), html, 'utf8');
  }
}

// Extract built stylesheet link from baseHtml for legal & 404 pages
const cssLinks = (baseHtml.match(/<link rel="stylesheet"[^>]*>/g) || []).join('\n    ');

function buildStaticDocPage({ title, description, canonicalPath, heading, bodyHtml, noindex = false }) {
  return `<!doctype html>
<html lang="en" class="dark">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(title)} — ${SITE_NAME}</title>
    <meta name="description" content="${escapeHtml(description)}" />
    <meta name="robots" content="${noindex ? 'noindex, follow' : 'index, follow'}" />
    <link rel="canonical" href="${SITE_URL}${canonicalPath}" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    ${cssLinks}
  </head>
  <body class="bg-background-dark text-text-main font-sans min-h-screen flex flex-col">
    <header class="border-b border-border-dark bg-surface">
      <div class="max-w-4xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
        <a href="/" class="font-bold text-sm sm:text-base text-text-main hover:text-primary">⊞ ${SITE_NAME}</a>
        <a href="/" class="px-3 py-1.5 rounded border border-primary/40 bg-primary/10 text-primary font-mono text-xs hover:bg-primary/20">← Back to Studio</a>
      </div>
    </header>
    <main class="flex-1 max-w-4xl mx-auto w-full px-4 sm:px-6 py-10 space-y-6">
      <h1 class="text-2xl sm:text-3xl font-bold text-text-main">${escapeHtml(heading)}</h1>
      <div class="space-y-4 text-sm text-text-muted leading-relaxed">${bodyHtml}</div>
    </main>
    <footer class="border-t border-border-dark bg-surface py-6 text-center text-xs font-mono text-text-muted">
      © 2027 ${SITE_NAME} · <a href="/privacy/" class="hover:text-primary">Privacy</a> · <a href="/terms/" class="hover:text-primary">Terms</a> · <a href="/llms.txt" class="hover:text-primary">llms.txt</a>
    </footer>
  </body>
</html>`;
}

// 2. Write /privacy/, /terms/, and /404.html
fs.mkdirSync(path.join(distDir, 'privacy'), { recursive: true });
fs.writeFileSync(
  path.join(distDir, 'privacy', 'index.html'),
  buildStaticDocPage({
    title: 'Privacy Policy',
    description: 'How Online Image Cropper protects your photos with 100% local HTML5 Canvas processing and ephemeral 512px AI bounding-box thumbnails.',
    canonicalPath: '/privacy/',
    heading: 'Privacy Policy',
    bodyHtml: `
      <p><strong class="text-text-main">Last updated:</strong> ${LAST_UPDATED}</p>
      <p><strong class="text-text-main">1. Zero Full-Resolution Uploads:</strong> Every manual crop, bulk 50-image resize, circle PNG mask, exact KB compression, passport sheet, and ZIP export runs 100% locally inside your browser using HTML5 Canvas. Your original image files never touch our servers.</p>
      <p><strong class="text-text-main">2. Optional AI Auto-Crop by Prompt:</strong> Only when you explicitly click "AI Auto-Crop" or "AI Prompt All", your browser generates a small downscaled preview thumbnail (&le;512px JPEG) and sends it transiently to our Cloudflare Worker endpoint solely to calculate normalized bounding-box coordinates via Gemini Vision. Thumbnails are never stored, logged to disk, or used to train models.</p>
      <p><strong class="text-text-main">3. Local Storage &amp; Preferences:</strong> Saved workflows, daily free AI quota counters, and optional Pro API keys are stored strictly in your browser's <code>localStorage</code>.</p>
      <p><strong class="text-text-main">4. Advertising &amp; Analytics:</strong> Free manual cropping may be supported by non-intrusive display advertising (such as Google AdSense) and privacy-friendly edge metrics. Pro accounts receive an ad-free studio workspace.</p>
    `,
  }),
  'utf8',
);

fs.mkdirSync(path.join(distDir, 'terms'), { recursive: true });
fs.writeFileSync(
  path.join(distDir, 'terms', 'index.html'),
  buildStaticDocPage({
    title: 'Terms of Service',
    description: 'Terms of Service for Online Image Cropper free local studio and Pro AI Prompt-to-Crop plans.',
    canonicalPath: '/terms/',
    heading: 'Terms of Service',
    bodyHtml: `
      <p><strong class="text-text-main">Last updated:</strong> ${LAST_UPDATED}</p>
      <p><strong class="text-text-main">1. Permitted Use:</strong> Online Image Cropper provides free client-side image cropping, batch ZIP packaging, and optional AI Prompt-to-Crop framing. You retain 100% ownership and copyright over all images you process.</p>
      <p><strong class="text-text-main">2. Fair Use &amp; AI Quota:</strong> Free visitors receive up to 3 AI Prompt crops per day. Automated scraping or abuse of the <code>/api/ai-crop</code> endpoint is prohibited. Pro subscriptions and credit packs grant higher monthly or non-expiring bulk prompt quotas.</p>
      <p><strong class="text-text-main">3. Passport &amp; Government Templates:</strong> Our Passport safe-zone overlay and 600&times;600 (&le;240KB) export preset are provided as a convenience tool; always verify final acceptance with your official government portal.</p>
      <p><strong class="text-text-main">4. Disclaimer:</strong> The service is provided "as is" without warranties of any kind.</p>
    `,
  }),
  'utf8',
);

fs.writeFileSync(
  path.join(distDir, '404.html'),
  buildStaticDocPage({
    title: '404 — Page Not Found',
    description: 'The requested page could not be found on Online Image Cropper.',
    canonicalPath: '/404.html',
    heading: '404 — Studio Tool Not Found',
    noindex: true,
    bodyHtml: `
      <p>The URL you requested doesn't exist. Jump straight into our free local &amp; AI image cropping studio or choose a dedicated preset below:</p>
      <div class="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-2">
        ${PAGE_PRESETS.map((p) => `<a href="${p.path}" class="rounded border border-border-dark bg-surface px-3 py-2 font-mono text-xs text-text-main hover:border-primary hover:text-primary">${escapeHtml(p.navLabel)} →</a>`).join('')}
      </div>
    `,
  }),
  'utf8',
);

// 3. Write dist/sitemap.xml (all 11 canonical URLs)
const sitemapUrls = [
  ...PAGE_PRESETS.map((p) => ({ loc: `${SITE_URL}${p.path}`, priority: p.slug ? '0.9' : '1.0' })),
  { loc: `${SITE_URL}/privacy/`, priority: '0.4' },
  { loc: `${SITE_URL}/terms/`, priority: '0.4' },
];

const sitemapXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${sitemapUrls
  .map(
    (u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${LAST_UPDATED}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>${u.priority}</priority>
  </url>`,
  )
  .join('\n')}
</urlset>
`;
fs.writeFileSync(path.join(distDir, 'sitemap.xml'), sitemapXml, 'utf8');

// 4. Write dist/robots.txt (welcoming search + AI crawlers)
const robotsTxt = `User-agent: *
Allow: /
Disallow: /api/

User-agent: Googlebot
Allow: /

User-agent: Bingbot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: GPTBot
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Google-Extended
Allow: /

Sitemap: ${SITE_URL}/sitemap.xml
`;
fs.writeFileSync(path.join(distDir, 'robots.txt'), robotsTxt, 'utf8');

// 5. Write dist/llms.txt
const llmsTxt = `# ${SITE_NAME}
> Privacy-first browser HTML5 Canvas image cropper enhanced with lightweight AI Prompt-to-Crop bounding boxes, bulk 50-photo ZIP cropping, exact KB compression, circle transparent PNG masks, and live platform safe-zone overlays.

## Core Architecture
- Full-resolution pixel slicing, resizing, circle alpha clipping, exact KB binary-search compression, printable 4x6" passport sheets, and ZIP packaging run 100% locally in the browser with zero full-res server uploads.
- Optional AI Auto-Crop by Prompt sends only a downscaled <=512px JPEG preview to /api/ai-crop to obtain normalized [ymin, xmin, ymax, xmax] coordinates via Gemini Vision, then snaps the local full-res crop box.

## Pricing
- Free Tier: Unlimited local manual cropping, bulk 50-photo center-crop to ZIP, circle transparent PNG, exact KB compression, live safe-zone overlays, printable 4x6" passport sheet, 1 saved workflow, and 3 free AI Prompt crops/day.
- 500 AI Credit Pack ($5 one-time): 500 non-expiring AI Prompt crops for single and Bulk 50-photo ZIP batches, unlocked instantly via Stripe Checkout.
- Pro Monthly ($9.99/month): 1,500 AI Prompt crops/month, Bulk 50-photo Prompt-to-ZIP, unlimited saved workflows, ad-free studio.

## Programmatic Tool Presets
${PAGE_PRESETS.map((p) => `- [${p.title}](${SITE_URL}${p.path}): ${p.metaDescription}`).join('\n')}

## Legal & Discovery
- [Privacy Policy](${SITE_URL}/privacy/)
- [Terms of Service](${SITE_URL}/terms/)
- [XML Sitemap](${SITE_URL}/sitemap.xml)
`;
fs.writeFileSync(path.join(distDir, 'llms.txt'), llmsTxt, 'utf8');

const INDEXNOW_KEY = 'oic-indexnow-8f4e2a1c9b7d6e3a';
fs.writeFileSync(path.join(distDir, `${INDEXNOW_KEY}.txt`), `${INDEXNOW_KEY}\n`, 'utf8');

console.log(`Generated ${PAGE_PRESETS.length} preset pages + privacy, terms, 404, sitemap.xml, robots.txt, llms.txt & IndexNow key in dist/.`);
