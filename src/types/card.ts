/**
 * Core domain types for CardCraft AI.
 *
 * Defines the strict data contracts shared across the 4-step creation wizard,
 * the 4-stage multi-agent orchestrator, the live 4-panel studio editor,
 * Firestore/localStorage persistence, and the 8.5" x 11" print engine.
 */

/** Supported recipient relationship quick-select chips. */
export type RelationshipOption =
  | 'Mom'
  | 'Dad'
  | 'Brother'
  | 'Sister'
  | 'Grandma'
  | 'Grandpa'
  | 'Son'
  | 'Daughter'
  | 'Grandson'
  | 'Partner'
  | 'Friend'
  | 'Coworker'
  | 'Sibling'
  | 'Custom';

/** Reusable recipient profile saved per user (Firestore or Demo localStorage). */
export interface RecipientProfile {
  id: string;
  name: string;
  relationship: RelationshipOption;
  customRelationship?: string;
  ageOrStage: string;
  interests: string;
  insideJokes: string;
  senderSignature: string;
  updatedAt: string;
}

/** Phase 1 MVP occasions. */
export type Occasion = 'Christmas' | 'Birthday' | "Valentine's Day";

/** Card humor and emotional tone options (defaults to 'Funny'). */
export type Vibe =
  | 'Funny'
  | 'Roast'
  | 'Friendly'
  | 'Vulgar'
  | 'Sincere'
  | 'Serious'
  | 'Empathetic';

/** Selectable LLM + Illustrator model combinations. */
export type ModelRouteId =
  | 'gemini-neon'
  | 'deepseek-unfiltered'
  | 'gpt-6-3'
  | 'claude-sonnet';

/** Starting structural mode in Step 3. */
export type StartingMode = 'scratch' | 'template' | 'wireframe';

/** Curated illustration style presets for the Art Director & Illustrator stages. */
export type ArtStyleId =
  | 'editorial-watercolor'
  | 'charcoal-sketch'
  | 'minimalist-line'
  | 'oil-parody'
  | 'acrylic-impasto'
  | '3d-pixar'
  | 'anime-ghibli'
  | 'new-yorker-ink'
  | 'bold-risograph'
  | '90s-comic'
  | '3d-claymation'
  | 'mid-century-vintage'
  | 'woodblock-ukiyoe'
  | 'pop-art-screenprint';

/** Optional comedy structure focus for Stage 2 Writers' Room brainstorming. */
export type ComedyFormatFocus =
  | 'mixed-buffet'
  | 'poem-limerick'
  | 'roses-are-red'
  | 'classic-setup'
  | 'official-notice'
  | 'observational-roast';

/** Identifier for the four physical panels of a folded greeting card. */
export type PanelId = 'front' | 'insideLeft' | 'insideRight' | 'back';

/** Physical paper fold layout for 8.5" x 11" US Letter home printing. */
export type FoldFormat = 'quarter-fold' | 'half-fold';

/** Duplex printer flip orientation for 2-sided Half-Fold printing. */
export type DuplexFlipEdge = 'short-edge' | 'long-edge';

/** Print-safe self-hosted / system font family keys. */
export type CardFontId = 'editorial' | 'grotesk' | 'display' | 'hand' | 'mono';

/** Text alignment inside a card panel safe zone. */
export type TextAlignOption = 'left' | 'center' | 'right';

/** Editable typography configuration for a single card panel. */
export interface PanelTextStyle {
  fontFamily: CardFontId;
  headlineSize: number;
  bodySize: number;
  textColor: string;
  align: TextAlignOption;
  verticalPosition: 'top' | 'center' | 'bottom';
}

/** Content and artwork state for one of the four greeting card panels. */
export interface CardPanelData {
  id: PanelId;
  label: string;
  headline: string;
  body: string;
  footer: string;
  /** Data URL (SVG/PNG/JPEG) of the generated or procedural illustration. */
  artworkDataUrl?: string;
  backgroundColor: string;
  style: PanelTextStyle;
}

/** Stage 1 output: structured JSON creative brief built by the Profiler Agent. */
export interface CreativeBrief {
  recipientSummary: string;
  toneGuidelines: string;
  comicAngles: string[];
  visualMotifs: string[];
  recommendedModelNote: string;
}

/** Stage 2 output: selectable Front Setup + Inside Payoff joke concept. */
export interface JokeConcept {
  id: string;
  title: string;
  frontHeadline: string;
  frontSubtext: string;
  insideLeftNote: string;
  insideRightPayoff: string;
  toneTag: string;
}

/** Stage 3 output: Art Director storyboard & safe-zone geometry specification. */
export interface StoryboardPlan {
  layoutName: string;
  frontScenePrompt: string;
  insideAccentPrompt: string;
  palette: [string, string, string];
  safeTextZone: 'top' | 'center' | 'bottom';
  typographyRationale: string;
}

/** Complete saved greeting card document (persisted to Firestore or localStorage). */
export interface CardDocument {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  recipient: RecipientProfile;
  occasion: Occasion;
  vibe: Vibe;
  modelRoute: ModelRouteId;
  startingMode: StartingMode;
  layoutPresetId: string;
  artStyle: ArtStyleId;
  foldFormat: FoldFormat;
  duplexFlipEdge: DuplexFlipEdge;
  /** False in Tier A (shows subtle Protoss colophon); true after $2/$5 Helcim unlock. */
  unbranded: boolean;
  panels: Record<PanelId, CardPanelData>;
}

/** Client-side BYOK API Key Vault (stored strictly in localStorage, never Firestore). */
export interface ByokKeyVault {
  geminiNeonKey: string;
  nanoBanana3Key: string;
  gpt63Key: string;
  claudeKey: string;
  deepseekKey: string;
}

/** Monetization tier reflected in the Top Studio Bar. */
export type UserTier = 'byok-free' | 'byok-unbranded' | 'managed-credits';

/** Helcim checkout product plans ($2 CAD Unbrand vs $5 CAD Managed Credits). */
export type HelcimPlanId = 'unbrand-2cad' | 'managed-5cad';

/** Credit ledger transaction entry for Tier B managed compute tracking. */
export interface CreditLedgerEntry {
  id: string;
  timestamp: string;
  description: string;
  deltaCents: number;
  planId?: HelcimPlanId;
  referenceId?: string;
}

/** Authenticated or Demo Mode user session state. */
export interface UserSession {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  isDemoMode: boolean;
}
