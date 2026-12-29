export const SITE_URL = 'https://onlineimagecropper.com';
export const SITE_NAME = 'Online Image Cropper';
export const LAST_UPDATED = '2026-12-29';

export const PAGE_PRESETS = [
  {
    slug: '',
    path: '/',
    navLabel: 'Studio',
    title: 'Online Image Cropper — Free Local & AI Prompt Cropper',
    metaDescription:
      'Crop images locally in your browser with zero uploads, or use AI Auto-Crop by Prompt, Unlimited Bulk ZIP Cropping, Circle PNG, Exact KB compression, and Multi-Aspect Export.',
    h1: 'Precision Local & AI Prompt Image Cropper',
    subtitle:
      '100% private client-side pixel slicing for JPG, PNG & WebP — upgraded with AI Auto-Crop by Prompt, Bulk 50-Image ZIP export, and live platform safe-zone overlays.',
    defaultMode: 'single',
    defaultRatio: 'free',
    defaultFormat: 'png',
    defaultOverlay: 'thirds',
    promptChips: [
      'Center the person',
      'Tight crop around the product',
      'Leave space on left for text',
      'Focus on face & shoulders',
    ],
    seoSections: [
      {
        heading: 'Local Privacy + Lightweight AI Vision Bounding Boxes',
        body: 'Manual cropping runs 100% on your device via HTML5 Canvas—your full-resolution files never leave your computer. When you use AI Auto-Crop by Prompt, only a tiny 512px preview thumbnail is analyzed to return exact [ymin, xmin, ymax, xmax] bounding-box coordinates, while all high-resolution pixel slicing and ZIP packaging remain strictly local.',
      },
      {
        heading: 'Built for E-Commerce Sellers, Creators & Developers',
        body: 'Skip paywalled cloud resizers. Drop up to 50 product images at once in Bulk Mode, apply uniform aspect ratios or AI prompts, review every bounding box in a visual grid, compress to an exact KB ceiling in WebP or JPEG, and export a ready-to-upload ZIP archive in seconds.',
      },
    ],
    faqs: [
      {
        question: 'Are my full-resolution images uploaded to a server?',
        answer:
          'Never. All manual cropping, bulk resizing, circle masking, KB compression, and ZIP creation execute 100% locally in your browser via HTML5 Canvas. When you click AI Auto-Crop by Prompt, only a downscaled 512px thumbnail is sent transiently to calculate crop coordinates and is never stored.',
      },
      {
        question: 'How does AI Auto-Crop by Prompt work?',
        answer:
          'Type what you want—like "tight crop around the red sneaker on a 4:5 ratio" or "leave space on left for text"—and our Vision API detects the subject and snaps the interactive crop box into place on your full-resolution canvas so you can fine-tune or export immediately.',
      },
      {
        question: 'Can I crop multiple images at once and download a ZIP?',
        answer:
          'Yes. Switch to Bulk Mode to drop up to 50 images, apply a shared preset ratio (such as 1:1 Shopify or 4:5 Instagram) or run AI Prompt Cropping across the batch, and download all cropped files in one local ZIP.',
      },
    ],
  },
  {
    slug: 'bulk-ai-image-cropper',
    path: '/bulk-ai-image-cropper/',
    navLabel: 'Bulk AI Crop',
    title: 'Bulk AI Image Cropper — Crop 50 Photos by Prompt to ZIP',
    metaDescription:
      'Drop up to 50 product photos or social assets, enter a prompt like "crop tightly around the sneaker 4:5", review bounding boxes in a grid, and download a local ZIP.',
    h1: 'Bulk AI & Batch Image Cropper (Up to 50 Photos → ZIP)',
    subtitle:
      'Drop an entire product folder, apply one uniform ratio or natural-language AI prompt, inspect every crop in a live grid, and export a single clean ZIP archive locally.',
    defaultMode: 'bulk',
    defaultRatio: '4:5',
    defaultFormat: 'webp',
    defaultMaxKb: 250,
    defaultPrompt: 'Tight crop around the main product with balanced margin',
    promptChips: [
      'Tight crop around the main product',
      'Center the sneaker on 4:5',
      'Focus on the person’s upper body',
      'Frame product cleanly on 1:1 square',
    ],
    seoSections: [
      {
        heading: 'Eliminate Hours of Repetitive Manual Cropping',
        body: 'E-commerce catalogs, real estate photo dumps, and agency asset folders often mix horizontal and vertical shots with off-center subjects. Drop up to 50 images into Bulk Mode, preview every crop box side-by-side, click any outlier to fine-tune manually, and export the entire batch in WebP, JPG, or PNG.',
      },
      {
        heading: 'Visual Review Grid Before You Download',
        body: 'Unlike blind command-line scripts that slice off heads or product handles, our visual bounding-box grid lets you inspect all 50 crop frames at once. Click any card to nudge its crop box in Single Studio, then download the complete ZIP in one click.',
      },
    ],
    faqs: [
      {
        question: 'How many images can I batch crop at once?',
        answer:
          'You can drop up to 50 images per batch locally with zero server upload wait. Manual uniform-ratio batch cropping and local ZIP downloads are completely free and unlimited.',
      },
      {
        question: 'Can I export every image under a maximum file size in KB?',
        answer:
          'Yes. Set a Target Max KB (for example 200 KB or 300 KB) with WebP or JPEG output and the browser automatically optimizes each cropped image to fit under your byte limit before zipping.',
      },
    ],
  },
  {
    slug: 'crop-image-for-instagram',
    path: '/crop-image-for-instagram/',
    navLabel: 'Instagram',
    title: 'Crop Image for Instagram (4:5 Feed, 1:1 & 9:16 Reels)',
    metaDescription:
      'Free Instagram image cropper with 4:5 portrait (1080×1350), 1:1 square, 9:16 Reels safe-zone overlay, and Multi-Aspect Export Kit. 100% private local processing.',
    h1: 'Instagram Image Cropper — 4:5 Feed, 1:1 & 9:16 Reels',
    subtitle:
      'Pre-configured for Instagram’s highest-engagement 4:5 portrait format (1080×1350), plus a live Reels UI safe-zone overlay and 1-click Multi-Size Social Kit export.',
    defaultMode: 'single',
    defaultRatio: '4:5',
    defaultFormat: 'jpeg',
    defaultOverlay: 'reels',
    exportWidth: 1080,
    exportHeight: 1350,
    promptChips: [
      'Center the person for 4:5 Instagram',
      'Focus on the outfit full body',
      'Tight crop around the product',
      'Frame face inside safe zone',
    ],
    seoSections: [
      {
        heading: 'Why 4:5 Portrait (1080×1350) Outperforms Square on Instagram',
        body: 'A 4:5 vertical post occupies 25% more vertical screen height in the Instagram feed than a 1:1 square photo. Our Instagram preset locks the exact 4:5 ratio, lets you toggle the 9:16 Reels UI safe-zone guide so buttons never cover captions, or switch to Multi-Size Kit mode to export Feed, Story, and Square simultaneously.',
      },
    ],
    faqs: [
      {
        question: 'What is the best aspect ratio for Instagram posts in 2027?',
        answer:
          '4:5 portrait (1080×1350 px) maximizes feed screen real estate, while Stories and Reels require 9:16 vertical (1080×1920 px).',
      },
      {
        question: 'Can I generate 1:1, 4:5, and 9:16 from one photo?',
        answer:
          'Yes. Switch to the Multi-Size Kit tab above the workspace to automatically preview and download all 4 major social aspect ratios in a single ZIP.',
      },
    ],
  },
  {
    slug: 'shopify-product-image-cropper',
    path: '/shopify-product-image-cropper/',
    navLabel: 'Shopify / Etsy',
    title: 'Shopify & Amazon Product Image Cropper (2048×2048 WebP)',
    metaDescription:
      'Batch crop Shopify, Etsy & Amazon product photos to uniform 2048×2048 square or 4:5 WebP under 300KB. AI tight product framing + local ZIP export.',
    h1: 'Shopify, Etsy & Amazon Product Image Cropper',
    subtitle:
      'Standardize inconsistent supplier photos into uniform 1:1 (2048×2048) or 4:5 WebP store listings under 300KB—with AI product framing and unlimited local ZIP export.',
    defaultMode: 'bulk',
    defaultRatio: '1:1',
    defaultFormat: 'webp',
    defaultMaxKb: 300,
    exportWidth: 2048,
    exportHeight: 2048,
    defaultPrompt: 'Crop tightly around the product with clean even margins',
    promptChips: [
      'Crop tightly around the product',
      'Center the shoe with 8% margin',
      'Focus on garment torso',
      'Square 1:1 catalog thumbnail',
    ],
    seoSections: [
      {
        heading: 'Faster Storefronts With Uniform Aspect Ratios & WebP Compression',
        body: 'Mismatched product heights cause ugly jagged collection grids and slow Core Web Vitals on Shopify and WooCommerce. Pre-setting 1:1 (2048×2048) with WebP compression under 300KB keeps zoom clarity crisp while slashing page payload by 60–80%.',
      },
    ],
    faqs: [
      {
        question: 'What image size does Shopify recommend for product photos?',
        answer:
          'Shopify recommends 2048×2048 px (1:1 square) for crisp retina zoom while keeping file sizes under 300 KB in WebP or optimized JPEG for fast mobile load times.',
      },
    ],
  },
  {
    slug: 'circle-crop-image',
    path: '/circle-crop-image/',
    navLabel: 'Circle Crop',
    title: 'Circle Crop Image Online — Free Transparent PNG Avatar',
    metaDescription:
      'Crop any photo into a crisp circular transparent PNG avatar in 1 click. AI face centering, exact pixel sizing, zero watermarks, 100% local processing.',
    h1: 'Circle Crop Image — Transparent PNG Avatar Maker',
    subtitle:
      'Create razor-sharp circular profile pictures, team headshots, and round badges with true alpha transparency—100% locally in your browser.',
    defaultMode: 'single',
    defaultRatio: '1:1',
    defaultFormat: 'png',
    defaultCircle: true,
    defaultOverlay: 'thirds',
    exportWidth: 800,
    exportHeight: 800,
    promptChips: [
      'Focus on face & shoulders',
      'Center the person’s head cleanly',
      'Tight crop around the logo mark',
      'Center pet face in circle',
    ],
    seoSections: [
      {
        heading: 'True Alpha-Channel Circular PNG Output',
        body: 'Unlike fake circle croppers that fill corners with white or black, our Circle Mask clips the HTML5 Canvas path directly and exports a lossless transparent PNG ready for Slack, GitHub, pitch decks, websites, and newsletters.',
      },
    ],
    faqs: [
      {
        question: 'Will my circle-cropped image have a transparent background?',
        answer:
          'Yes. When Circle Mask is enabled with PNG or WebP export, everything outside the circular boundary is exported with true alpha transparency.',
      },
    ],
  },
  {
    slug: 'youtube-thumbnail-cropper',
    path: '/youtube-thumbnail-cropper/',
    navLabel: 'YouTube',
    title: 'YouTube Thumbnail Cropper (1280×720 + Timestamp Safe Zone)',
    metaDescription:
      'Crop images to exact 1280×720 YouTube thumbnails under 2MB with a live bottom-right timestamp safe-zone overlay and AI "leave space for text" framing.',
    h1: 'YouTube Thumbnail Cropper — 1280×720 Safe-Zone Studio',
    subtitle:
      'Exact 16:9 (1280×720) export with a live bottom-right duration badge safe-zone overlay and 1-click AI framing to leave clean space for bold thumbnail titles.',
    defaultMode: 'single',
    defaultRatio: '16:9',
    defaultFormat: 'jpeg',
    defaultMaxKb: 1800,
    defaultOverlay: 'youtube',
    exportWidth: 1280,
    exportHeight: 720,
    promptChips: [
      'Leave space on left for text',
      'Leave space on right for text',
      'Close-up expressive face',
      'Center the main object 16:9',
    ],
    seoSections: [
      {
        heading: 'Never Let the YouTube Timestamp Hide Your Thumbnail Text',
        body: 'YouTube places the video duration badge in the bottom-right corner across desktop and mobile feeds. Our live YouTube safe-zone overlay marks the exact blocked area while our "Leave space on left for text" AI prompt frames your subject cleanly on the opposite third.',
      },
    ],
    faqs: [
      {
        question: 'What are the official YouTube thumbnail dimensions and file size limit?',
        answer:
          'YouTube recommends 1280×720 px (16:9 aspect ratio) in JPG or PNG under 2 MB. This preset automatically outputs 1280×720 well beneath the 2 MB cap.',
      },
    ],
  },
  {
    slug: 'linkedin-banner-cropper',
    path: '/linkedin-banner-cropper/',
    navLabel: 'LinkedIn',
    title: 'LinkedIn Banner Cropper (1584×396 + Profile Overlap Guide)',
    metaDescription:
      'Crop your LinkedIn background banner to 1584×396 px with a live bottom-left profile avatar overlap safe-zone overlay so your text is never hidden on desktop or mobile.',
    h1: 'LinkedIn Banner Cropper — 1584×396 Safe-Zone Guide',
    subtitle:
      'Preview the exact bottom-left profile photo overlap zone before exporting your 1584×396 LinkedIn cover image.',
    defaultMode: 'single',
    defaultRatio: '4:1',
    defaultFormat: 'png',
    defaultOverlay: 'linkedin',
    exportWidth: 1584,
    exportHeight: 396,
    promptChips: [
      'Leave space on left for profile photo',
      'Center skyline horizontally 4:1',
      'Focus subject on right half',
    ],
    seoSections: [
      {
        heading: 'Avoid the Classic LinkedIn Avatar Overlap Mistake',
        body: 'LinkedIn’s circular profile picture covers the lower-left portion of your 1584×396 banner differently on desktop and mobile. Toggle our live LinkedIn Safe-Zone Overlay to keep logos, taglines, and faces cleanly in the clear right-hand zone.',
      },
    ],
    faqs: [
      {
        question: 'What is the exact LinkedIn personal banner size?',
        answer: '1584×396 pixels (4:1 aspect ratio) under 8 MB in PNG or JPEG format.',
      },
    ],
  },
  {
    slug: 'passport-photo-cropper',
    path: '/passport-photo-cropper/',
    navLabel: 'Passport',
    title: 'Free Local Passport & Visa Photo Cropper (600×600 ≤240KB)',
    metaDescription:
      'Free privacy-first passport & visa photo cropper (US 2×2" 600×600 ≤240KB, UK, Schengen) with live head/eye alignment guides and printable 4×6" sheet. Zero upload, no paywall.',
    h1: 'Free Local Passport & Visa Photo Cropper (No Paywall)',
    subtitle:
      'Never upload your ID photo to sketchy paywalled sites. Align head & eyes with our live passport template, auto-compress under 240KB, or export a printable 4×6" sheet locally.',
    defaultMode: 'single',
    defaultRatio: '1:1',
    defaultFormat: 'jpeg',
    defaultMaxKb: 235,
    defaultOverlay: 'passport',
    exportWidth: 600,
    exportHeight: 600,
    promptChips: [
      'Center head and shoulders for passport',
      'Focus on face with even headroom',
    ],
    seoSections: [
      {
        heading: 'Built for Strict Government Portal Requirements',
        body: 'Online portals like US DS-160, US Passport Renewal, and DV Lottery reject photos unless they meet BOTH exact pixel dimensions (600×600 px) AND strict byte limits (≤ 240 KB) with proper head height (50–69% of frame). Our local preset enforces both automatically and lets you generate a 6-up 4×6 inch (1800×1200 px) sheet to print at any pharmacy for pennies.',
      },
    ],
    faqs: [
      {
        question: 'Is it really free to download my cropped passport photo?',
        answer:
          'Yes—100% free with no watermarks, no account, and no surprise $10 checkout screen. Your photo never leaves your device.',
      },
      {
        question: 'Does it meet the 240 KB limit for US DS-160 and online passport renewal?',
        answer:
          'Yes. The Passport preset automatically sets 600×600 px output and caps JPEG file size under 235 KB so government upload validators accept it on the first try.',
      },
    ],
  },
  {
    slug: 'crop-to-kb',
    path: '/crop-to-kb/',
    navLabel: 'Crop to KB',
    title: 'Crop & Compress Image to Exact KB Size (50KB, 100KB, 200KB)',
    metaDescription:
      'Crop and automatically compress any JPG or WebP image under an exact KB target (50KB, 100KB, 200KB, 240KB, 500KB) locally in your browser with zero quality guesswork.',
    h1: 'Crop & Compress Image to Exact File Size (KB)',
    subtitle:
      'Dial in your exact crop and set a hard KB ceiling (50KB, 100KB, 200KB, 240KB, or custom). Our local binary-search encoder hits your target file size automatically.',
    defaultMode: 'single',
    defaultRatio: 'free',
    defaultFormat: 'jpeg',
    defaultMaxKb: 100,
    defaultOverlay: 'thirds',
    promptChips: [
      'Center the person',
      'Tight crop around the product',
      'Focus on face & shoulders',
    ],
    seoSections: [
      {
        heading: 'Exact Byte-Budget Compression Without Trial and Error',
        body: 'Job portals, university admissions, visa uploads, and CMS platforms routinely enforce strict 50KB, 100KB, or 200KB image limits. Instead of guessing quality sliders repeatedly, our local encoder runs an instant binary search over JPEG/WebP quality right in your browser to maximize visual sharpness just beneath your KB ceiling.',
      },
    ],
    faqs: [
      {
        question: 'How accurately does Exact KB compression hit my target?',
        answer:
          'Our encoder runs up to 8 fast local compression passes to find the highest possible visual quality whose output byte size stays strictly at or below your chosen KB limit.',
      },
    ],
  },
];
