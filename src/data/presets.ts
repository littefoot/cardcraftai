/**
 * Static presets, curated templates, bare-bones wireframes, and typography
 * options for CardCraft AI.
 *
 * Centralizing these definitions keeps wizard steps and the studio canvas
 * concise, predictable, and easy to extend.
 */
import type {
  ArtStyleId,
  CardFontId,
  ComedyFormatFocus,
  ModelRouteId,
  Occasion,
  RelationshipOption,
  Vibe,
} from '../types/card';

/** Relationship chips shown in Wizard Step 1. */
export const RELATIONSHIP_CHIPS: RelationshipOption[] = [
  'Mom',
  'Dad',
  'Brother',
  'Sister',
  'Grandma',
  'Grandpa',
  'Son',
  'Daughter',
  'Grandson',
  'Partner',
  'Friend',
  'Coworker',
  'Sibling',
  'Custom',
];

/** MVP Occasions shown in Wizard Step 2. */
export const OCCASIONS: { id: Occasion; shortLabel: string; subtitle: string }[] = [
  { id: 'Birthday', shortLabel: 'Bday', subtitle: 'Age jokes, milestones, and honest cake commentary' },
  { id: 'Christmas', shortLabel: 'Xmas', subtitle: 'Holiday chaos, family sweaters, and festive wit' },
  { id: "Valentine's Day", shortLabel: 'Vday', subtitle: 'Playful romance, devotion, or dry affection' },
];

/** Vibe / humor tone options (Funny is default per PRD). */
export const VIBES: { id: Vibe; description: string; edgy?: boolean }[] = [
  { id: 'Funny', description: 'Sharp observational humor with a clean punchline' },
  { id: 'Roast', description: 'Playful, affectionate ribbing and inside-joke burns', edgy: true },
  { id: 'Friendly', description: 'Warm, upbeat, and easygoing' },
  { id: 'Vulgar', description: 'Unfiltered adult humor (smart-routed to DeepSeek)', edgy: true },
  { id: 'Sincere', description: 'Heartfelt, grounded, and genuine appreciation' },
  { id: 'Serious', description: 'Dignified, classic, and understated' },
  { id: 'Empathetic', description: 'Gentle, supportive, and deeply thoughtful' },
];

/** Selectable AI model routes (Gemini Neon + Nano Banana 3 default). */
export const MODEL_ROUTES: {
  id: ModelRouteId;
  label: string;
  badge: string;
  description: string;
}[] = [
  {
    id: 'gemini-neon',
    label: 'Gemini Neon + Nano Banana 3',
    badge: 'Default',
    description: 'Fast 4-stage comedic reasoning + print-ready artwork with safe text zones.',
  },
  {
    id: 'deepseek-unfiltered',
    label: 'DeepSeek + Nano Banana 3',
    badge: 'Edgy / Roast',
    description: 'Recommended when Vulgar or Roast is selected to avoid overly cautious filters.',
  },
  {
    id: 'gpt-6-3',
    label: 'GPT-6.3 + Nano Banana 3',
    badge: 'BYOK',
    description: 'Uses your local GPT-6.3 key for the Writers Room + Nano Banana 3 art.',
  },
  {
    id: 'claude-sonnet',
    label: 'Claude + Nano Banana 3',
    badge: 'BYOK',
    description: 'Nuanced literary tone for sincere, empathetic, or dry New Yorker wit.',
  },
];

/** 4 Curated Templates (complete editorial compositions) for Step 3. */
export interface LayoutPreset {
  id: string;
  name: string;
  mode: 'scratch' | 'template' | 'wireframe';
  description: string;
  safeTextZone: 'top' | 'center' | 'bottom';
  defaultFont: CardFontId;
  bgTint: string;
}

export const LAYOUT_PRESETS: LayoutPreset[] = [
  {
    id: 'scratch-blank',
    name: 'Open Studio Sheet',
    mode: 'scratch',
    description: 'Unconstrained canvas with 0.25" safe print margins and centered focal art.',
    safeTextZone: 'bottom',
    defaultFont: 'editorial',
    bgTint: '#ffffff',
  },
  // 4 Curated Templates
  {
    id: 'tpl-new-yorker',
    name: 'Editorial Magazine Frame',
    mode: 'template',
    description: 'Classic double-rule border, generous upper artwork plate, serif punchline below.',
    safeTextZone: 'bottom',
    defaultFont: 'editorial',
    bgTint: '#fcfbf8',
  },
  {
    id: 'tpl-poster-headline',
    name: 'Bold Poster Top',
    mode: 'template',
    description: 'Oversized display headline anchored at the top with full-bleed bottom art.',
    safeTextZone: 'top',
    defaultFont: 'grotesk',
    bgTint: '#ffffff',
  },
  {
    id: 'tpl-monogram-plaque',
    name: 'Gallery Plaque Center',
    mode: 'template',
    description: 'Framed center typography plaque surrounded by subtle botanical or comic motifs.',
    safeTextZone: 'center',
    defaultFont: 'display',
    bgTint: '#fafaf9',
  },
  {
    id: 'tpl-comic-strip',
    name: 'Sunday Strip Caption',
    mode: 'template',
    description: 'Crisp ink panel border with handwritten caption strip along the lower third.',
    safeTextZone: 'bottom',
    defaultFont: 'hand',
    bgTint: '#fffef9',
  },
  // 4 Bare-Bones Graphic Design Wireframes
  {
    id: 'wf-swiss-grid',
    name: 'Swiss 3-Row Grid',
    mode: 'wireframe',
    description: 'Clean 1/3 headline band + 2/3 visual zone aligned to strict optical margins.',
    safeTextZone: 'top',
    defaultFont: 'grotesk',
    bgTint: '#ffffff',
  },
  {
    id: 'wf-golden-split',
    name: 'Golden Ratio Split',
    mode: 'wireframe',
    description: '62% upper illustration window + 38% lower quiet negative space for typography.',
    safeTextZone: 'bottom',
    defaultFont: 'editorial',
    bgTint: '#ffffff',
  },
  {
    id: 'wf-center-aperture',
    name: 'Center Aperture',
    mode: 'wireframe',
    description: 'Centered focal text aperture with perimeter graphic framing.',
    safeTextZone: 'center',
    defaultFont: 'display',
    bgTint: '#ffffff',
  },
  {
    id: 'wf-minimal-footer',
    name: 'Full-Bleed + Minimal Footer',
    mode: 'wireframe',
    description: 'Edge-to-edge art showcase with a single disciplined caption line at the base.',
    safeTextZone: 'bottom',
    defaultFont: 'mono',
    bgTint: '#ffffff',
  },
];

/**
 * Curated Art Style presets (16 visual styles + "Other — Name a Style") for Art Director
 * and Nano Banana Illustrator. Each preset includes an apples-to-apples 360x240 WebP
 * thumbnail (`thumbnailUrl`) rendered with the same cardinal-on-mug subject so users can
 * visually compare artistic mediums side-by-side (`custom-other` uses a dashed tile icon).
 */
export const ART_STYLES: {
  id: ArtStyleId;
  label: string;
  description: string;
  swatches: [string, string, string];
  thumbnailUrl: string;
}[] = [
  {
    id: 'editorial-watercolor',
    label: 'Watercolor Painting',
    description: 'Soft translucent hand-painted washes on textured cotton paper',
    swatches: ['#e8f0ec', '#d97757', '#2c4c48'],
    thumbnailUrl: '/styles/editorial-watercolor.webp',
  },
  {
    id: 'charcoal-sketch',
    label: 'Charcoal Sketch',
    description: 'Expressive smudged graphite & charcoal drawing on warm cream stock',
    swatches: ['#f8f7f4', '#404040', '#171717'],
    thumbnailUrl: '/styles/charcoal-sketch.webp',
  },
  {
    id: 'minimalist-line',
    label: 'Line Drawing',
    description: 'Clean continuous fine-liner ink drawing on crisp white',
    swatches: ['#ffffff', '#171717', '#737373'],
    thumbnailUrl: '/styles/minimalist-line.webp',
  },
  {
    id: 'oil-parody',
    label: 'Oil Painting',
    description: 'Rich classical brushwork & museum portrait staging with witty props',
    swatches: ['#f5efe6', '#854d0e', '#1e3a5f'],
    thumbnailUrl: '/styles/oil-parody.webp',
  },
  {
    id: 'acrylic-impasto',
    label: 'Acrylic Impasto',
    description: 'Vibrant thick palette-knife acrylic strokes with lively color pops',
    swatches: ['#fdf8f0', '#e11d48', '#0284c7'],
    thumbnailUrl: '/styles/acrylic-impasto.webp',
  },
  {
    id: '3d-pixar',
    label: '3D Pixar Style',
    description: 'Expressive stylized 3D animated character scene with warm cinematic light',
    swatches: ['#f4f7fb', '#f97316', '#1d4ed8'],
    thumbnailUrl: '/styles/3d-pixar.webp',
  },
  {
    id: 'anime-ghibli',
    label: 'Anime / Ghibli',
    description: 'Hand-painted cozy Japanese anime gouache scenery & expressive characters',
    swatches: ['#f0f9f4', '#16a34a', '#0f172a'],
    thumbnailUrl: '/styles/anime-ghibli.webp',
  },
  {
    id: 'dragonball-z',
    label: 'Dragon Ball Z Style',
    description: 'Dynamic 90s cel-shaded shonen ink, bold speedlines & dramatic golden aura lighting',
    swatches: ['#fffbeb', '#f59e0b', '#1e3a8a'],
    thumbnailUrl: '/styles/dragonball-z.webp',
  },
  {
    id: 'naruto-anime',
    label: 'Naruto Style',
    description: 'Crisp manga brushwork, warm konoha-style cel-shaded anime ink & scroll textures',
    swatches: ['#fef3c7', '#ea580c', '#1c1917'],
    thumbnailUrl: '/styles/naruto-anime.webp',
  },
  {
    id: 'new-yorker-ink',
    label: 'New Yorker Ink & Wash',
    description: 'Loose satirical fountain-pen linework with muted sepia wash',
    swatches: ['#f7f4ee', '#3a3530', '#b88b58'],
    thumbnailUrl: '/styles/new-yorker-ink.webp',
  },
  {
    id: 'bold-risograph',
    label: 'Bold Risograph Print',
    description: 'Crisp two-tone spot ink with indie printshop halftone grain',
    swatches: ['#fff6ec', '#e14d3d', '#1d4ed8'],
    thumbnailUrl: '/styles/bold-risograph.webp',
  },
  {
    id: '90s-comic',
    label: '90s Comic Strip',
    description: 'Hand-inked Sunday funnies panel with warm newsprint tint',
    swatches: ['#fefce8', '#f59e0b', '#171717'],
    thumbnailUrl: '/styles/90s-comic.webp',
  },
  {
    id: '3d-claymation',
    label: '3D Claymation',
    description: 'Tactile miniature sculpted clay figures with studio lighting',
    swatches: ['#f3f4f6', '#ec4899', '#0f766e'],
    thumbnailUrl: '/styles/3d-claymation.webp',
  },
  {
    id: 'mid-century-vintage',
    label: 'Mid-Century Vintage',
    description: '1950s geometric gouache poster illustration and muted ochre',
    swatches: ['#faf5eb', '#c26d3a', '#355c67'],
    thumbnailUrl: '/styles/mid-century-vintage.webp',
  },
  {
    id: 'woodblock-ukiyoe',
    label: 'Woodblock Print',
    description: 'Crisp carved botanical & Ukiyo-e style relief print on washi paper',
    swatches: ['#faf6ee', '#b91c1c', '#1e3a5f'],
    thumbnailUrl: '/styles/woodblock-ukiyoe.webp',
  },
  {
    id: 'pop-art-screenprint',
    label: 'Pop Art Screenprint',
    description: 'Punchy Warhol/Lichtenstein Ben-Day dots and high-contrast color blocks',
    swatches: ['#fffbeb', '#ec4899', '#111827'],
    thumbnailUrl: '/styles/pop-art-screenprint.webp',
  },
  {
    id: 'custom-other',
    label: 'Other (Name a Style)',
    description: 'Type any custom medium, artist era, or aesthetic direction you want',
    swatches: ['#ffffff', '#737373', '#171717'],
    thumbnailUrl: '',
  },
];

/** Brainstorm comedy formats for Stage 2 Writers' Room. */
export const COMEDY_FORMATS: { id: ComedyFormatFocus; label: string; hint: string }[] = [
  { id: 'mixed-buffet', label: 'Mix All 6 Formats', hint: 'Poem, Roses Are Red, Classic Joke, Notice, Twist & Roast' },
  { id: 'poem-limerick', label: 'Poems & Limericks', hint: 'Rhyming 4-line poems and punchy limericks' },
  { id: 'roses-are-red', label: '"Roses Are Red..."', hint: 'Classic rhyming parody setups with savage twists' },
  { id: 'classic-setup', label: 'Classic Setup Jokes', hint: '"Why did the..." / "Knock knock" / one-liner twists' },
  { id: 'official-notice', label: 'Official Notice / Review', hint: 'Deadpan Michelin reviews, awards, warning labels' },
  { id: 'observational-roast', label: 'Observational Roast', hint: 'Sharp stand-up style commentary on their quirks' },
];

/** Self-hosted / system print font definitions for the Studio Canvas inspector. */
export const CARD_FONTS: { id: CardFontId; label: string; cssClass: string; canvasFont: string }[] = [
  {
    id: 'editorial',
    label: 'Editorial Serif',
    cssClass: 'font-card-editorial',
    canvasFont: '"Iowan Old Style", "Palatino Linotype", Georgia, serif',
  },
  {
    id: 'grotesk',
    label: 'Swiss Grotesk',
    cssClass: 'font-card-grotesk',
    canvasFont: '"Inter", "Segoe UI", "Helvetica Neue", sans-serif',
  },
  {
    id: 'display',
    label: 'High-Contrast Display',
    cssClass: 'font-card-display',
    canvasFont: 'Didot, "Bodoni MT", Georgia, serif',
  },
  {
    id: 'hand',
    label: 'Handwritten Script',
    cssClass: 'font-card-hand',
    canvasFont: '"Bradley Hand", "Segoe Print", cursive',
  },
  {
    id: 'mono',
    label: 'Typewriter Mono',
    cssClass: 'font-card-mono',
    canvasFont: 'Consolas, "Liberation Mono", monospace',
  },
];
