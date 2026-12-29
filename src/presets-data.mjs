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
    h1: 'Online Image Cropper',
    subtitle: 'Private in-browser cropping with AI framing and bulk ZIP export.',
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
    h1: 'Bulk AI Image Cropper',
    subtitle: 'Drop up to 50 photos, crop by ratio or AI prompt, and download one ZIP.',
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
    h1: 'Instagram Image Cropper',
    subtitle: 'Pre-set for 4:5 Feed (1080×1350), 1:1 Square, and 9:16 Reels.',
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
    h1: 'Shopify Product Image Cropper',
    subtitle: 'Batch crop store photos to uniform 2048×2048 WebP under 300 KB.',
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
    h1: 'Circle Image Cropper',
    subtitle: 'Create crisp circular profile pictures with true transparent PNG corners.',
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
    h1: 'YouTube Thumbnail Cropper',
    subtitle: 'Exact 1280×720 export with a live bottom-right timestamp guide.',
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
    h1: 'LinkedIn Banner Cropper',
    subtitle: 'Exact 1584×396 cover crop with live profile photo overlap guide.',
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
    h1: 'Passport Photo Cropper',
    subtitle: 'Free local 600×600 (≤240 KB) passport crop & printable 4×6" sheet.',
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
    h1: 'Crop Image to Exact KB',
    subtitle: 'Hit 50 KB, 100 KB, or 200 KB limits automatically in your browser.',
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
  {
    slug: 'us-visa-ds160-photo-cropper',
    path: '/us-visa-ds160-photo-cropper/',
    navLabel: 'US Visa DS-160',
    title: 'US Visa DS-160 Photo Cropper (600×600 px, ≤240 KB Free)',
    metaDescription:
      'Free local US Visa DS-160 photo cropper. Automatically crops to exact 600×600 px JPEG under 240 KB with live head & eye alignment guides—zero server uploads.',
    h1: 'US Visa DS-160 Photo Cropper',
    subtitle: 'Exact 600×600 px JPEG strictly under 240 KB with live head & eye guides.',
    defaultMode: 'single',
    defaultRatio: '1:1',
    defaultFormat: 'jpeg',
    defaultMaxKb: 235,
    defaultOverlay: 'passport',
    exportWidth: 600,
    exportHeight: 600,
    promptChips: [
      'Center head and shoulders for US visa',
      'Focus on face with even headroom',
    ],
    seoSections: [
      {
        heading: 'Pass the CEAC DS-160 Photo Validator on the First Try',
        body: 'The US State Department CEAC DS-160 portal rejects digital visa photos that exceed 240 KB, use non-square dimensions, or place the eyes outside the 56–69% height band. This preset locks 1:1 600×600 px JPEG output, compresses strictly beneath 235 KB locally, and overlays live head-top, eye-line, and chin guides.',
      },
      {
        heading: '100% Private — Your Visa Photo Never Leaves Your Device',
        body: 'Manual cropping, alignment, KB compression, and optional 4×6" 6-up pharmacy print sheet generation all run locally in your browser via HTML5 Canvas with zero watermarks and zero paywalls.',
      },
    ],
    faqs: [
      {
        question: 'What are the exact US DS-160 digital photo requirements?',
        answer:
          'Square 1:1 aspect ratio, minimum 600×600 px (maximum 1200×1200 px), JPEG format, sRGB color, and file size strictly 240 KB or less.',
      },
      {
        question: 'Can I also print physical 2×2 inch copies for my embassy interview?',
        answer:
          'Yes. Click Export 4×6" Sheet (6-Up) after aligning your photo to download a 300 DPI 1800×1200 px sheet containing six 2×2 inch visa photos ready to print anywhere.',
      },
    ],
  },
  {
    slug: 'dv-lottery-photo-cropper',
    path: '/dv-lottery-photo-cropper/',
    navLabel: 'DV Lottery',
    title: 'DV Lottery Photo Cropper — Free 600×600 px ≤240 KB Tool',
    metaDescription:
      'Crop your Green Card DV Lottery entry photo to exact 600×600 px JPEG under 240 KB locally in your browser with head-size & eye-level alignment guides.',
    h1: 'DV Lottery Photo Cropper',
    subtitle: 'Free local 600×600 px JPEG strictly under 240 KB for Green Card entries.',
    defaultMode: 'single',
    defaultRatio: '1:1',
    defaultFormat: 'jpeg',
    defaultMaxKb: 235,
    defaultOverlay: 'passport',
    exportWidth: 600,
    exportHeight: 600,
    promptChips: [
      'Center head and shoulders for DV lottery',
      'Focus on face with clean headroom',
    ],
    seoSections: [
      {
        heading: 'Official DV Lottery 600×600 px & 240 KB Compliance',
        body: 'Diversity Visa (DV) Lottery submissions require a square 600×600 px JPEG photo at or under 240 KB with the head occupying 50–69% of total frame height. Our local preset pre-configures exact dimensions, byte ceiling, and alignment lines with zero uploads.',
      },
    ],
    faqs: [
      {
        question: 'Does this DV Lottery cropper add watermarks or charge to download?',
        answer:
          'No. Cropping, exact ≤240 KB compression, and downloading your 600×600 JPEG are 100% free and processed locally on your device.',
      },
    ],
  },
  {
    slug: 'crop-image-to-50kb',
    path: '/crop-image-to-50kb/',
    navLabel: 'Crop to 50 KB',
    title: 'Crop & Compress Image to 50 KB Online (Free & Local)',
    metaDescription:
      'Crop any JPG or WebP photo and automatically compress it under 50 KB locally in your browser for exam forms, government portals, and job applications.',
    h1: 'Crop Image to 50 KB',
    subtitle: 'Crop and hit a strict 50 KB file size ceiling automatically in your browser.',
    defaultMode: 'single',
    defaultRatio: 'free',
    defaultFormat: 'jpeg',
    defaultMaxKb: 50,
    defaultOverlay: 'thirds',
    promptChips: [
      'Center the person',
      'Focus on face & shoulders',
      'Tight crop around document',
    ],
    seoSections: [
      {
        heading: 'Built for Strict 50 KB Exam, Visa & Government Upload Portals',
        body: 'Application portals for university admissions, competitive exams, and ID renewals routinely cap passport photos at 50 KB. Our browser binary-search encoder finds the sharpest possible quality setting that stays strictly under 50 KB—without uploading your personal photo.',
      },
    ],
    faqs: [
      {
        question: 'Will my exported image always stay at or below 50 KB?',
        answer:
          'Yes. The local encoder runs up to 8 quality optimization passes (and gentle dimension scaling if needed) so the downloaded file stays strictly ≤50 KB.',
      },
    ],
  },
  {
    slug: 'crop-image-to-20kb',
    path: '/crop-image-to-20kb/',
    navLabel: 'Crop to 20 KB',
    title: 'Crop & Compress Photo or Signature to 20 KB Online (Free)',
    metaDescription:
      'Crop a signature or ID photo and compress it strictly under 20 KB locally in your browser. Zero uploads, instant download for online forms.',
    h1: 'Crop Image or Signature to 20 KB',
    subtitle: 'Tightly crop signatures or ID thumbnails and compress strictly under 20 KB.',
    defaultMode: 'single',
    defaultRatio: 'free',
    defaultFormat: 'jpeg',
    defaultMaxKb: 20,
    defaultOverlay: 'none',
    promptChips: [
      'Tight crop around signature',
      'Focus on face & shoulders',
    ],
    seoSections: [
      {
        heading: 'Crisp Signatures & ID Photos Under 20 KB',
        body: 'Many government, banking, and exam portals enforce a tight 20 KB limit on scanned signatures and thumbnail photos. Crop out excess white margins tightly and let our local binary-search encoder compress cleanly under 20 KB in one click.',
      },
    ],
    faqs: [
      {
        question: 'Is it safe to crop my handwritten signature here?',
        answer:
          'Yes. Manual cropping and 20 KB compression run 100% locally in your browser—your signature image is never uploaded to any server.',
      },
    ],
  },
  {
    slug: 'etsy-listing-photo-cropper',
    path: '/etsy-listing-photo-cropper/',
    navLabel: 'Etsy 4:3',
    title: 'Etsy Listing Photo Cropper (2000×1500 4:3 Batch ZIP)',
    metaDescription:
      'Batch crop Etsy shop listing photos to Etsy’s recommended 4:3 ratio (2000×1500 px) under 300 KB. AI product framing + local 50-photo ZIP export.',
    h1: 'Etsy Listing Photo Cropper',
    subtitle: 'Batch crop product listings to Etsy’s 4:3 (2000×1500 px) storefront grid.',
    defaultMode: 'bulk',
    defaultRatio: '4:3',
    defaultFormat: 'jpeg',
    defaultMaxKb: 300,
    exportWidth: 2000,
    exportHeight: 1500,
    defaultPrompt: 'Tight crop around the handmade product with clean even margin',
    promptChips: [
      'Tight crop around the product',
      'Center item with balanced margin',
      'Frame product cleanly on 4:3',
    ],
    seoSections: [
      {
        heading: 'Prevent Etsy Thumbnail Cropping Surprises',
        body: 'Etsy displays shop search thumbnails in a 4:3 landscape ratio and recommends at least 2000 px on the shortest/longest edge for crisp zoom. Drop up to 50 listing photos into Bulk Mode, review every 4:3 frame side-by-side, and export a ready-to-upload ZIP.',
      },
    ],
    faqs: [
      {
        question: 'What is the best aspect ratio and resolution for Etsy listing photos?',
        answer:
          'Etsy recommends 4:3 landscape orientation at 2000×1500 px or higher so thumbnails never slice off your product in search results.',
      },
    ],
  },
  {
    slug: 'discord-pfp-cropper',
    path: '/discord-pfp-cropper/',
    navLabel: 'Discord PFP',
    title: 'Discord PFP & Server Icon Cropper (512×512 Circle PNG)',
    metaDescription:
      'Crop any image into a crisp 512×512 circular Discord profile picture or server icon with transparent PNG preview. 100% free & local.',
    h1: 'Discord PFP & Server Icon Cropper',
    subtitle: 'Preview circular Discord avatar framing at crisp 512×512 px transparent PNG.',
    defaultMode: 'single',
    defaultRatio: '1:1',
    defaultFormat: 'png',
    defaultCircle: true,
    defaultOverlay: 'thirds',
    exportWidth: 512,
    exportHeight: 512,
    promptChips: [
      'Focus on face & shoulders',
      'Center character face in circle',
      'Tight crop around the logo mark',
    ],
    seoSections: [
      {
        heading: 'Exact Circular Framing for Discord Avatars & Server Icons',
        body: 'Discord displays both user avatars and server icons inside circular masks at up to 512×512 px. With Circle Mask pre-enabled, you see the exact circular cutout before downloading a razor-sharp transparent PNG.',
      },
    ],
    faqs: [
      {
        question: 'What size should a Discord PFP or server icon be?',
        answer:
          '512×512 px (1:1 square) in PNG format ensures maximum crispness across desktop, mobile, and high-DPI screens.',
      },
    ],
  },
  {
    slug: 'twitter-header-cropper',
    path: '/twitter-header-cropper/',
    navLabel: 'X / Twitter',
    title: 'X (Twitter) Header Cropper — 1500×500 (3:1) Safe-Zone Tool',
    metaDescription:
      'Crop your X / Twitter profile banner to exact 1500×500 px (3:1) with a live bottom-left avatar overlap guide. Free, private, zero watermarks.',
    h1: 'X / Twitter Header Cropper',
    subtitle: 'Exact 1500×500 px (3:1) banner crop with bottom-left profile avatar guide.',
    defaultMode: 'single',
    defaultRatio: '3:1',
    defaultFormat: 'png',
    defaultOverlay: 'linkedin',
    exportWidth: 1500,
    exportHeight: 500,
    promptChips: [
      'Leave space on left for profile photo',
      'Center skyline horizontally 3:1',
      'Focus subject on right half',
    ],
    seoSections: [
      {
        heading: 'Keep Text Out of the Bottom-Left Avatar Overlap',
        body: 'X (Twitter) profile banners use a 3:1 aspect ratio (1500×500 px) with your circular profile picture overlapping the lower-left edge. Our live avatar safe-zone overlay helps you keep headlines and visuals cleanly positioned in the visible zone.',
      },
    ],
    faqs: [
      {
        question: 'What is the exact X / Twitter header banner size?',
        answer: '1500×500 pixels (3:1 aspect ratio) in PNG or JPEG format under 2 MB.',
      },
    ],
  },
  {
    slug: 'twitch-banner-cropper',
    path: '/twitch-banner-cropper/',
    navLabel: 'Twitch Banner',
    title: 'Twitch Profile Banner Cropper (1200×480 px Free Tool)',
    metaDescription:
      'Crop your Twitch channel profile banner to exact 1200×480 px (5:2) locally in your browser. Zero uploads, AI framing, instant PNG/WebP export.',
    h1: 'Twitch Profile Banner Cropper',
    subtitle: 'Exact 1200×480 px (5:2) channel banner crop with instant local export.',
    defaultMode: 'single',
    defaultRatio: '5:2',
    defaultFormat: 'png',
    defaultOverlay: 'thirds',
    exportWidth: 1200,
    exportHeight: 480,
    promptChips: [
      'Center character art horizontally',
      'Leave space on left for text',
      'Tight crop around main subject',
    ],
    seoSections: [
      {
        heading: 'Sharp 1200×480 Channel Art Without Stretching',
        body: 'Twitch recommends 1200×480 px (5:2 ratio) under 10 MB for profile banners so artwork scales cleanly across ultrawide monitors and mobile apps without awkward vertical slicing.',
      },
    ],
    faqs: [
      {
        question: 'What are the official Twitch profile banner dimensions?',
        answer: '1200×480 pixels (5:2 aspect ratio) in PNG, JPEG, or GIF format under 10 MB.',
      },
    ],
  },
];
