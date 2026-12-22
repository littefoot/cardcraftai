/**
 * Multi-Agent AI Orchestration Pipeline for CardCraft AI.
 *
 * Implements the 4-stage workflow specified in PRD v1.1:
 *   Stage 1: Profiler Agent         -> Structured JSON creative brief
 *   Stage 2: Writers' Room Agent    -> 4 original, non-copy-pasted Setup + Payoff jokes
 *   Stage 3: Art Director Agent     -> Storyboard + negative-space safe zones
 *   Stage 4: Illustrator Agent      -> Live Nano Banana / Gemini Image Generation API
 *                                      (with clean procedural studio SVG fallback offline)
 *
 * Key resolution order:
 *   - Text stages (1-3): Selected provider's BYOK key -> Gemini BYOK key -> optional
 *     local dev `VITE_GEMINI_API_KEY` -> Offline Demo Engine.
 *   - Illustration stage (4): `nanoBanana3Key` -> `geminiNeonKey` -> optional
 *     local dev `VITE_GEMINI_API_KEY` -> Clean non-overlapping Studio Vector fallback.
 */
import { ART_STYLES, LAYOUT_PRESETS } from '../data/presets';
import { getFirebaseIdToken } from './firebase';
import type {
  ArtStyleId,
  ByokKeyVault,
  ComedyFormatFocus,
  ComedyFormatRequest,
  CreativeBrief,
  JokeConcept,
  ModelRouteId,
  Occasion,
  RecipientProfile,
  StoryboardPlan,
  Vibe,
} from '../types/card';

export interface PipelineInput {
  recipient: RecipientProfile;
  occasion: Occasion;
  vibe: Vibe;
  modelRoute: ModelRouteId;
  layoutPresetId: string;
  artStyle: ArtStyleId;
  /** User-entered custom art style name/description when `artStyle === 'custom-other'`. */
  customArtStyle?: string;
  /** Optional Role 2 style reference images (up to 2) guiding brushwork & palette. */
  styleReferenceImages?: string[];
  /** Optional Role 3 scene/setting reference photos (up to 3) guiding background environment. */
  sceneReferenceImages?: string[];
  comedyFormat?: ComedyFormatFocus;
  formatPlan?: ComedyFormatRequest[];
  /** Callback invoked with the authoritative server balance (in cents) after Managed Credits calls. */
  onBalanceSync?: (balanceCents: number) => void;
  vault: ByokKeyVault;
}

const MANAGED_AI_PROXY_URL =
  (import.meta.env.VITE_MANAGED_AI_API_URL as string | undefined)?.trim() ||
  'https://protoss.ca/api/cardcraft/generate';

/** Queries the authoritative server-side Managed Credits balance for the signed-in user. */
export async function fetchManagedCreditBalance(): Promise<number | null> {
  const idToken = await getFirebaseIdToken();
  if (!idToken) return null;
  try {
    const res = await fetch(MANAGED_AI_PROXY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ action: 'balance' }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { balanceCents?: number };
    return typeof data.balanceCents === 'number' ? data.balanceCents : null;
  } catch {
    return null;
  }
}

/**
 * Temporary owner-only helper (server-locked to jaredabt@gmail.com) to simulate
 * a $5.00 CAD Managed Credits purchase in Turso for end-to-end metering tests.
 */
export async function simulateAdminManagedPurchase(
  deltaCents = 200
): Promise<{ ok: boolean; balanceCents?: number; error?: string }> {
  const idToken = await getFirebaseIdToken();
  if (!idToken) return { ok: false, error: 'Sign in with Google first.' };
  try {
    const res = await fetch(MANAGED_AI_PROXY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ action: 'admin_grant_test', deltaCents }),
    });
    const data = (await res.json().catch(() => ({}))) as {
      granted?: boolean;
      balanceCents?: number;
      error?: string;
    };
    if (!res.ok || !data.granted) {
      return { ok: false, error: data.error || `HTTP ${res.status}` };
    }
    return { ok: true, balanceCents: data.balanceCents };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}

/**
 * Pure visual-medium prompt translations for franchise-named style presets.
 *
 * Why this exists: Image models have weak negation ("pink elephant" effect).
 * Sending brand names like "Ghibli", "Dragon Ball Z", "Naruto", or "Pixar"
 * (even inside a "never draw Totoro" guardrail) activates copyrighted characters
 * in visual attention weights. Translating these 4 presets to pure painting,
 * linework, and lighting descriptions preserves 100% of the aesthetic while
 * eliminating character leakage completely.
 */
const PROMPT_SAFE_MEDIUM_MAP: Partial<
  Record<ArtStyleId, { label: string; description: string }>
> = {
  'anime-ghibli': {
    label: 'Hand-Painted 1990s Japanese Watercolor & Gouache Cel-Animation',
    description:
      'Cozy hand-painted Japanese poster-gouache scenery, soft sunlit skies, warm painterly foliage, crisp fine-ink character outlines, and nostalgic pastoral lighting',
  },
  'dragonball-z': {
    label: 'Dynamic 1990s Japanese Shonen Cel-Shaded Ink Illustration',
    description:
      'Bold black contour ink linework, crisp flat cel-shading, dramatic comic speedlines, and glowing golden energy-burst lighting',
  },
  'naruto-anime': {
    label: 'Vibrant 2000s Japanese Adventure Anime Ink & Wash',
    description:
      'Crisp manga brush-ink outlines, warm cel-shaded sunset palettes, expressive dynamic poses, and subtle parchment paper grain',
  },
  '3d-pixar': {
    label: 'Warm Stylized 3D Animated Feature-Film Illustration',
    description:
      'Expressive rounded 3D character proportions, soft subsurface studio lighting, tactile woven fabric textures, and gentle cinematic depth of field',
  },
};

/**
 * Resolves the effective art style metadata (label, description, and fallback palette)
 * for both curated presets and the free-text `custom-other` style option.
 * Automatically swaps franchise-named presets for pure visual-medium descriptions
 * so zero franchise/character tokens enter Stage 3 or Stage 4 prompts.
 */
function resolveArtStyleMeta(
  artStyle: ArtStyleId,
  customArtStyle?: string
): { label: string; description: string; swatches: [string, string, string] } {
  if (artStyle === 'custom-other') {
    const trimmed = customArtStyle?.trim();
    return {
      label: trimmed || 'Custom Editorial Illustration',
      description: trimmed
        ? `Custom artistic medium and aesthetic requested by the user: ${trimmed}`
        : 'Bespoke hand-crafted greeting card illustration medium',
      swatches: ['#ffffff', '#737373', '#171717'],
    };
  }
  const found = ART_STYLES.find((s) => s.id === artStyle) || ART_STYLES[0];
  const promptSafe = PROMPT_SAFE_MEDIUM_MAP[artStyle];
  return {
    label: promptSafe ? promptSafe.label : found.label,
    description: promptSafe ? promptSafe.description : found.description,
    swatches: found.swatches,
  };
}

/**
 * Positive, pink-elephant-free rendering guardrail injected into Stage 3 & Stage 4.
 * Instructs the model to apply ONLY the visual medium to the recipient's real story
 * without naming any franchise or mascot tokens that could bias image generation.
 */
function buildAntiLeakageGuardrail(styleLabel: string): string {
  return `RENDERING MEDIUM ONLY — STRICT RULE: Apply ONLY the visual brushwork, ink linework, shading, palette, and lighting of ${styleLabel}. Depict strictly the ordinary real-world people, pets, and everyday objects from the recipient's joke—never add fantasy creatures, cartoon mascots, or unrelated background characters.`;
}

interface LlmCallResult<T> {
  data: T | null;
  source: 'byok-gemini' | 'byok-deepseek' | 'byok-openai' | 'demo-engine';
  errorNote?: string;
}

/** Resolves the active Gemini API key from BYOK Vault or optional local dev env. */
function resolveGeminiKey(vault: ByokKeyVault): string {
  const fromVault = vault.geminiNeonKey?.trim();
  if (fromVault) return fromVault;
  const fromEnv = (import.meta.env.VITE_GEMINI_API_KEY as string | undefined)?.trim();
  return fromEnv || '';
}

/** Resolves the active Nano Banana / Gemini Image key (reuses Gemini key automatically). */
function resolveImageKey(vault: ByokKeyVault): string {
  const dedicated = vault.nanoBanana3Key?.trim();
  if (dedicated) return dedicated;
  return resolveGeminiKey(vault);
}

/** Extracts clean JSON from a model response that may be wrapped in markdown fences. */
function parseJsonSafe<T>(raw: string): T | null {
  try {
    const cleaned = raw
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```$/i, '')
      .trim();
    return JSON.parse(cleaned) as T;
  } catch {
    return null;
  }
}

/**
 * Builds candidate Gemini endpoints for a given model name.
 * Uses `generativelanguage.googleapis.com` first (browser-CORS friendly and accepts
 * both `AIza...` and `AQ....` keys), with Vertex AI Express as secondary fallback.
 */
function buildGeminiEndpoints(model: string, apiKey: string): string[] {
  const encodedKey = encodeURIComponent(apiKey);
  const aiStudio = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodedKey}`;
  const vertexExpress = `https://aiplatform.googleapis.com/v1/publishers/google/models/${model}:generateContent?key=${encodedKey}`;
  return [aiStudio, vertexExpress];
}

/**
 * Dynamically queries `/v1beta/models` using the user's key to discover live
 * Gemini text or Nano Banana image model IDs if hardcoded names are retired.
 */
async function discoverLiveGeminiModels(
  apiKey: string,
  kind: 'text' | 'image'
): Promise<string[]> {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`
    );
    if (!res.ok) return [];
    const json = await res.json();
    const models: Array<{ name?: string; supportedGenerationMethods?: string[] }> =
      json?.models || [];
    const names = models
      .filter((m) => m.supportedGenerationMethods?.includes('generateContent'))
      .map((m) => (m.name || '').replace(/^models\//, ''))
      .filter(Boolean);

    if (kind === 'image') {
      return names.filter((n) => /image|banana/i.test(n)).slice(0, 4);
    }
    return names
      .filter((n) => /^gemini-/i.test(n) && !/image|embedding|aqa|tts|audio/i.test(n))
      .sort()
      .reverse()
      .slice(0, 4);
  } catch {
    return [];
  }
}

/** Extracts a concise human-readable error message from a Google API error JSON body. */
async function extractApiError(response: Response): Promise<string> {
  try {
    const body = await response.json();
    const msg = body?.error?.message || body?.message;
    if (typeof msg === 'string' && msg.trim()) {
      return `HTTP ${response.status}: ${msg.trim().slice(0, 180)}`;
    }
  } catch {
    // ignore non-JSON body
  }
  return `HTTP ${response.status}`;
}

/**
 * Unified BYOK LLM caller supporting Gemini (default — AI Studio & Vertex Express),
 * DeepSeek (recommended for Vulgar/Roast), and OpenAI-compatible GPT endpoints.
 * Surfaces exact provider errors instead of silently swallowing failures.
 */
async function callStructuredLlm<T>(
  input: PipelineInput,
  systemInstruction: string,
  userPrompt: string
): Promise<LlmCallResult<T>> {
  const { modelRoute, vault } = input;

  // Route 1: DeepSeek (explicitly selected & key provided)
  if (modelRoute === 'deepseek-unfiltered' && vault.deepseekKey?.trim()) {
    try {
      const res = await fetch('https://api.deepseek.com/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${vault.deepseekKey.trim()}`,
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          response_format: { type: 'json_object' },
          temperature: 0.9,
          messages: [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: userPrompt },
          ],
        }),
      });
      if (!res.ok) {
        return { data: null, source: 'demo-engine', errorNote: `DeepSeek HTTP ${res.status}` };
      }
      const json = await res.json();
      const parsed = parseJsonSafe<T>(json?.choices?.[0]?.message?.content || '');
      if (parsed) return { data: parsed, source: 'byok-deepseek' };
      return { data: null, source: 'demo-engine', errorNote: 'DeepSeek returned non-JSON output' };
    } catch (err) {
      return {
        data: null,
        source: 'demo-engine',
        errorNote: `DeepSeek error: ${err instanceof Error ? err.message : 'network failure'}`,
      };
    }
  }

  // Route 2: OpenAI / GPT (explicitly selected & key provided)
  if (modelRoute === 'gpt-6-3' && vault.gpt63Key?.trim()) {
    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${vault.gpt63Key.trim()}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o',
          response_format: { type: 'json_object' },
          temperature: 0.9,
          messages: [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: userPrompt },
          ],
        }),
      });
      if (!res.ok) {
        return { data: null, source: 'demo-engine', errorNote: `OpenAI HTTP ${res.status}` };
      }
      const json = await res.json();
      const parsed = parseJsonSafe<T>(json?.choices?.[0]?.message?.content || '');
      if (parsed) return { data: parsed, source: 'byok-openai' };
      return { data: null, source: 'demo-engine', errorNote: 'OpenAI returned non-JSON output' };
    } catch (err) {
      return {
        data: null,
        source: 'demo-engine',
        errorNote: `OpenAI error: ${err instanceof Error ? err.message : 'network failure'}`,
      };
    }
  }

  // Route 3: Gemini Neon (default orchestrator — supports AI Studio AIza & Vertex AQ. keys)
  const geminiKey = resolveGeminiKey(vault);
  if (!geminiKey) {
    // No BYOK key saved — route through the server-metered Managed Credits proxy using Firebase Auth ID token
    const idToken = await getFirebaseIdToken();
    if (idToken) {
      try {
        const res = await fetch(MANAGED_AI_PROXY_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            action: 'text',
            systemPrompt: systemInstruction,
            userPrompt,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          text?: string;
          balanceCents?: number;
          error?: string;
        };
        if (typeof data.balanceCents === 'number') {
          input.onBalanceSync?.(data.balanceCents);
        }
        if (res.ok && data.text) {
          const parsed = parseJsonSafe<T>(data.text);
          if (parsed) return { data: parsed, source: 'byok-gemini' };
        }
        return {
          data: null,
          source: 'demo-engine',
          errorNote: data.error || `Managed AI HTTP ${res.status}`,
        };
      } catch (err) {
        return {
          data: null,
          source: 'demo-engine',
          errorNote: `Managed AI error: ${err instanceof Error ? err.message : 'network failure'}`,
        };
      }
    }
    return {
      data: null,
      source: 'demo-engine',
      errorNote: 'No API key or Managed Credits active.',
    };
  }

  const initialModels = ['gemini-3.8-flash', 'gemini-3-flash-preview', 'gemini-2.5-flash'];
  const discovered = await discoverLiveGeminiModels(geminiKey, 'text');
  const textModels = Array.from(new Set([...initialModels, ...discovered]));
  const errors: string[] = [];

  for (const model of textModels) {
    for (const endpoint of buildGeminiEndpoints(model, geminiKey)) {
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents: [{ parts: [{ text: userPrompt }] }],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.95,
            },
          }),
        });
        if (!response.ok) {
          errors.push(`${model} (${await extractApiError(response)})`);
          // If 404 on generativelanguage, move straight to next model
          if (response.status === 404) break;
          continue;
        }
        const data = await response.json();
        const rawText: string | undefined = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (!rawText) {
          errors.push(`${model}: empty output`);
          continue;
        }
        const parsed = parseJsonSafe<T>(rawText);
        if (!parsed) {
          errors.push(`${model}: non-JSON output`);
          continue;
        }
        return { data: parsed, source: 'byok-gemini' };
      } catch (err) {
        errors.push(`${model}: ${err instanceof Error ? err.message : 'network failure'}`);
      }
    }
  }

  return {
    data: null,
    source: 'demo-engine',
    errorNote: `Gemini API failed — ${errors.slice(0, 2).join(' | ')}`,
  };
}

/** Stage 1: Profiler Agent — converts recipient Q&A into a structured JSON brief. */
export async function runProfilerAgent(input: PipelineInput): Promise<{
  brief: CreativeBrief;
  source: LlmCallResult<CreativeBrief>['source'];
  errorNote?: string;
}> {
  const { recipient, occasion, vibe, modelRoute } = input;
  const relLabel =
    recipient.relationship === 'Custom'
      ? recipient.customRelationship || 'Friend'
      : recipient.relationship;

  const isBirthday = occasion === 'Birthday';
  const ageGuidance = isBirthday
    ? 'Exact age numbers are welcome for milestone birthday humor when helpful.'
    : `CRITICAL AGE RULE: This is a ${occasion} card, NOT a birthday card. Use Age/Stage strictly as silent background context for generational voice and life stage—NEVER mention, print, or allude to their exact numerical age anywhere in the brief or comic angles.`;

  const systemPrompt = `You are Stage 1 (Profiler Agent) for CardCraft AI, an elite boutique greeting-card studio. Extract sharp, specific comedic and emotional hooks from the recipient profile. Never just repeat the user text mechanically—distill real angles a comedy writer can riff on. ${ageGuidance}`;

  const userPrompt = `Build a JSON creative brief for a ${vibe} ${occasion} card.
Recipient: ${recipient.name} (${relLabel}), Life Stage / Background Context: ${recipient.ageOrStage || 'Adult'}.
Interests & Hobbies: ${recipient.interests || 'everyday life'}.
Inside Jokes / Quirks: ${recipient.insideJokes || 'none provided'}.
Sender Signature: ${recipient.senderSignature || 'Your favorite human'}.

Return ONLY valid JSON:
{
  "recipientSummary": "1-2 sharp sentences capturing who they are${isBirthday ? '' : ' (do NOT include any exact numerical age)'}",
  "toneGuidelines": "1-2 sentences on voice, pacing, and comedic edge for '${vibe}'",
  "comicAngles": ["3 specific, original comedic premises tailored to their interests, ${isBirthday ? 'age, ' : ''}and relationship"],
  "visualMotifs": ["3 vivid, funny visual illustration ideas that pair with the premises"],
  "recommendedModelNote": "1 short note on model/tone fit"
}`;

  const res = await callStructuredLlm<CreativeBrief>(input, systemPrompt, userPrompt);
  if (res.data && res.data.recipientSummary && Array.isArray(res.data.comicAngles)) {
    return { brief: res.data, source: res.source };
  }

  const interestList = (recipient.interests || 'coffee, quiet mornings, good snacks')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const primaryInterest = interestList[0] || 'their favorite hobby';

  const modelNote =
    vibe === 'Vulgar' || vibe === 'Roast'
      ? 'Edgy tone detected: DeepSeek route recommended for unvarnished punchlines.'
      : `Running ${modelRoute === 'gemini-neon' ? 'Gemini Neon' : modelRoute} comedy structure.`;

  return {
    source: 'demo-engine',
    errorNote: res.errorNote,
    brief: {
      recipientSummary: `${recipient.name || relLabel} (${relLabel}${
        recipient.ageOrStage ? `, ${recipient.ageOrStage}` : ''
      }) — known for ${interestList.slice(0, 2).join(' and ')}.`,
      toneGuidelines: `${vibe} ${occasion} voice — punchy front setup with a surprising inside twist.`,
      comicAngles: [
        `Subvert typical ${occasion} tropes using ${primaryInterest}`,
        `Playful exaggeration of the ${relLabel.toLowerCase()} dynamic`,
        recipient.insideJokes?.trim()
          ? `Turn "${recipient.insideJokes.trim()}" into a subtle callback twist`
          : `Deadpan compliment disguised as an official warning`,
      ],
      visualMotifs: [
        `${occasion} editorial scene featuring ${primaryInterest}`,
        'Warm cotton-paper framing with generous typography safe space',
        'Subtle inside spot-ink vignette',
      ],
      recommendedModelNote: modelNote,
    },
  };
}

/** Stage 2: Writers' Room Agent — generates 6 original Setup + Payoff card concepts across classic & modern formats. */
export async function runWritersRoomAgent(
  input: PipelineInput,
  brief: CreativeBrief
): Promise<{
  concepts: JokeConcept[];
  source: LlmCallResult<{ concepts: JokeConcept[] }>['source'];
  errorNote?: string;
}> {
  const { recipient, occasion, vibe, formatPlan } = input;
  const relLabel =
    recipient.relationship === 'Custom'
      ? recipient.customRelationship || 'Friend'
      : recipient.relationship;

  const formatDescriptions: Record<Exclude<ComedyFormatFocus, 'mixed-buffet'>, string> = {
    'poem-limerick': 'Short Funny Rhyming Poem or Limerick (front = setup couplet, inside = rhyming payoff)',
    'roses-are-red': '"Roses are red..." Parody (front = "Roses are red, [clever line]...", inside = unexpected rhyming twist)',
    'classic-setup': 'Classic Setup-Punchline Joke ("Why did the...", "What do you call...", or crisp one-liner riddle)',
    'official-notice': 'Deadpan Official Notice / Review / Warning Label / Award Certificate',
    'observational-roast': 'Sharp Stand-Up Observational Roast tailored to their exact quirks',
    'misdirection-twist': 'Sweet-Then-Savage Misdirection (innocent setup on front, hilarious twist inside)',
  };

  // Build exact count breakdown from the user's multi-select checklist (default: 1 of each = 6 total)
  const activePlan: ComedyFormatRequest[] =
    formatPlan && formatPlan.length > 0
      ? formatPlan
      : [
          { format: 'poem-limerick', count: 1 },
          { format: 'roses-are-red', count: 1 },
          { format: 'classic-setup', count: 1 },
          { format: 'official-notice', count: 1 },
          { format: 'observational-roast', count: 1 },
          { format: 'misdirection-twist', count: 1 },
        ];

  const totalRequested = Math.min(
    12,
    activePlan.reduce((sum, item) => sum + Math.max(1, item.count), 0)
  );
  const breakdownText = activePlan
    .map((item) => `- EXACTLY ${item.count} in format: ${formatDescriptions[item.format]}`)
    .join('\n');

  const isBirthday = occasion === 'Birthday';
  const ageRule = isBirthday
    ? `3. Tailor every joke specifically to the recipient's age (${recipient.ageOrStage || 'Adult'}), relationship (${relLabel}), interests, and inside jokes.`
    : `3. Tailor every joke specifically to the recipient's life stage (${recipient.ageOrStage || 'Adult'}), relationship (${relLabel}), interests, and inside jokes. STRICT RULE: Because this is a ${occasion} card (NOT a birthday card), NEVER write, print, or mention their exact numerical age anywhere in frontHeadline, frontSubtext, insideLeftNote, or insideRightPayoff.`;

  const systemPrompt = `You are Stage 2 (Writers' Room Agent) for CardCraft AI—think New Yorker cartoonist meets Hallmark Shoebox meets sharp stand-up comedy writer.
CRITICAL RULES:
1. NEVER lazily copy-paste the user's raw interests or inside-joke phrasing verbatim (no "Yes, this card is about X" or "Here's to more X").
2. Write GENUINE jokes with comedic structure: Front Cover = crisp, intriguing setup (6-18 words max); Inside Right = unexpected twist/punchline + natural ${occasion} wish.
${ageRule}
4. Match the requested vibe ("${vibe}") authentically—if Funny/Roast/Vulgar, be actually witty and bold, never generic corporate fluff.
5. Generate EXACTLY ${totalRequested} distinct concepts following this exact breakdown:\n${breakdownText}`;

  const userPrompt = `Creative Brief: ${JSON.stringify(brief)}
Recipient: ${recipient.name} (${relLabel}), Background Life Stage: ${recipient.ageOrStage || 'Adult'}.
Interests: ${recipient.interests || 'everyday life'}.
Inside Jokes / Quirks: ${recipient.insideJokes || 'none provided'}.
Occasion: ${occasion}. Vibe: ${vibe}.

Return ONLY valid JSON:
{
  "concepts": [
    {
      "id": "c1",
      "title": "Format & comedic angle name (e.g. 'Roses Are Red Parody', 'Limerick', 'Classic Joke')",
      "frontHeadline": "Crisp punchy setup for the front cover",
      "frontSubtext": "Optional tiny deadpan subtitle or empty string",
      "insideLeftNote": "Optional brief callback aside or empty string",
      "insideRightPayoff": "The twist punchline + natural ${occasion} wish",
      "toneTag": "${vibe}"
    }
  ]
}`;

  const res = await callStructuredLlm<{ concepts: JokeConcept[] }>(input, systemPrompt, userPrompt);
  if (res.data && Array.isArray(res.data.concepts) && res.data.concepts.length >= 1) {
    return { concepts: res.data.concepts.slice(0, totalRequested), source: res.source };
  }

  // Fallback local demo jokes (used only when no API key is configured)
  const name = recipient.name.trim() || relLabel;
  const firstInterest = recipient.interests.split(',')[0]?.trim() || 'your favorite obsession';
  const occasionWish =
    occasion === 'Christmas'
      ? 'Merry Christmas'
      : occasion === "Valentine's Day"
      ? "Happy Valentine's Day"
      : 'Happy Birthday';

  const concepts: JokeConcept[] = [
    {
      id: 'concept-1',
      title: 'The Misdirection Twist',
      frontHeadline:
        vibe === 'Sincere' || vibe === 'Empathetic'
          ? `For ${name}, who quietly holds everything together.`
          : `I searched everywhere for a ${occasion} gift worthy of ${name}.`,
      frontSubtext: vibe === 'Sincere' || vibe === 'Empathetic' ? '' : 'Turns out perfection is backordered.',
      insideLeftNote: `Exhibit A: ${firstInterest}`,
      insideRightPayoff:
        vibe === 'Sincere' || vibe === 'Empathetic'
          ? `${occasionWish}, ${name}. Thank you for every quiet kindness and every laugh along the way.`
          : `So I panicked, wrote you a very thoughtful card, and hoped your love of ${firstInterest} would distract you. ${occasionWish}!`,
      toneTag: vibe,
    },
    {
      id: 'concept-2',
      title: 'The Deadpan Roast',
      frontHeadline:
        vibe === 'Roast' || vibe === 'Vulgar'
          ? `Let's be honest, ${name}—you're impossible to shop for.`
          : `Nobody does ${firstInterest} quite like ${name}.`,
      frontSubtext: 'And we have the receipts.',
      insideLeftNote: `Certified ${relLabel} Classic`,
      insideRightPayoff:
        vibe === 'Roast' || vibe === 'Vulgar'
          ? `Mostly because you already judge everyone's choices anyway. Consider this card your safe space. ${occasionWish}!`
          : `Mostly because the rest of us gave up trying to compete years ago. ${occasionWish}, ${name}!`,
      toneTag: `${vibe} / Dry`,
    },
    {
      id: 'concept-3',
      title: 'Short & Punchy',
      frontHeadline:
        occasion === 'Birthday'
          ? `Another year wiser, ${name}.`
          : occasion === 'Christmas'
          ? `Santa checked his list twice, ${name}.`
          : `I'd still pick you, ${name}.`,
      frontSubtext: '',
      insideLeftNote: '',
      insideRightPayoff:
        occasion === 'Birthday'
          ? `Or at least better at hiding the evidence. ${occasionWish}!`
          : occasion === 'Christmas'
          ? `He said we should just skip straight to ${firstInterest} and call it a win. ${occasionWish}!`
          : `Even when you won't stop talking about ${firstInterest}. ${occasionWish}!`,
      toneTag: 'Punchy',
    },
    {
      id: 'concept-4',
      title: 'Warm & Classic',
      frontHeadline: `${occasionWish}, ${name}.`,
      frontSubtext: `For the world's finest ${relLabel.toLowerCase()}.`,
      insideLeftNote: '',
      insideRightPayoff: `Wishing you a year full of great company, zero stress, and way more time for ${firstInterest}. So grateful for you.`,
      toneTag: 'Warm',
    },
  ];

  return { concepts, source: 'demo-engine', errorNote: res.errorNote };
}

/** Stage 3: Art Director Agent — maps winning concept to safe-zone geometry and color palette. */
export async function runArtDirectorAgent(
  input: PipelineInput,
  selectedConcept: JokeConcept
): Promise<{
  storyboard: StoryboardPlan;
  source: LlmCallResult<StoryboardPlan>['source'];
  errorNote?: string;
}> {
  const layout = LAYOUT_PRESETS.find((p) => p.id === input.layoutPresetId) || LAYOUT_PRESETS[0];
  const style = resolveArtStyleMeta(input.artStyle, input.customArtStyle);
  const antiLeakageRule = buildAntiLeakageGuardrail(style.label);

  const systemPrompt = [
    'You are Stage 3 (Art Director Agent) for CardCraft AI. Design a studio-quality, print-ready greeting card illustration brief for Nano Banana image generation. Always enforce ZERO text inside the generated illustration and reserve clean negative space in the safeTextZone so live browser typography overlays cleanly.',
    antiLeakageRule,
  ].join(' ');

  const refHints: string[] = [];
  if (input.recipient.referencePhotos?.length) {
    refHints.push('User attached character likeness photo(s) of the recipient/pets to feature as the subject.');
  }
  if (input.styleReferenceImages?.length) {
    refHints.push('User attached visual art style reference image(s) whose brushwork and palette will be emulated.');
  }
  if (input.sceneReferenceImages?.length) {
    refHints.push('User attached scene/setting reference photo(s) to use as the background environment.');
  }

  const userPrompt = `Create a print-ready storyboard for this greeting card:
Front Setup Text: "${selectedConcept.frontHeadline}"
Inside Payoff: "${selectedConcept.insideRightPayoff}"
Layout: ${layout.name} (safeTextZone: ${layout.safeTextZone})
Art Style: ${style.label} (${style.description})
Occasion: ${input.occasion}, Vibe: ${input.vibe}
Recipient Interests: ${input.recipient.interests || 'classic stationery'}
${refHints.length ? `Multimodal References: ${refHints.join(' ')}\n` : ''}${antiLeakageRule}

Return ONLY valid JSON:
{
  "layoutName": "${layout.name}",
  "frontScenePrompt": "Vivid, charming, specific visual illustration scene in ${style.label} style that visually amplifies the joke using ONLY the recipient's own story, pets, and setting (zero copyrighted franchise characters). Explicitly keep the ${layout.safeTextZone} third clean off-white negative space for text. NO text, letters, or words in the image.",
  "insideAccentPrompt": "Minimal spot illustration prompt",
  "palette": ["#hexBg", "#hexAccent", "#hexInk"],
  "safeTextZone": "${layout.safeTextZone}",
  "typographyRationale": "1 concise sentence"
}`;

  const res = await callStructuredLlm<StoryboardPlan>(input, systemPrompt, userPrompt);
  if (res.data && res.data.frontScenePrompt && Array.isArray(res.data.palette)) {
    return { storyboard: res.data, source: res.source };
  }

  return {
    source: 'demo-engine',
    errorNote: res.errorNote,
    storyboard: {
      layoutName: layout.name,
      frontScenePrompt: `${style.label} editorial greeting card illustration for ${input.occasion} visually riffing on "${selectedConcept.frontHeadline}" with motifs of ${
        input.recipient.interests || 'festive stationery'
      }. Clean, uncluttered light off-white cotton paper negative space reserved in the ${layout.safeTextZone} third for crisp typography. Strictly zero text, zero letters, zero watermarks.`,
      insideAccentPrompt: `Minimal spot-ink vignette in ${style.label} style anchored in the lower corner of Inside Left.`,
      palette: style.swatches,
      safeTextZone: layout.safeTextZone,
      typographyRationale: `Reserves the ${layout.safeTextZone} optical zone with high-contrast print ink over a light cotton-paper ground.`,
    },
  };
}

/**
 * Invokes OpenAI's native Image Generation REST API (`gpt-image-1` with automatic
 * `dall-e-3` fallback) so OpenAI BYOK users generate BOTH jokes and artwork with
 * a single `sk-...` API key (zero Nano Banana / Gemini key required).
 */
async function callOpenAiImageApi(
  apiKey: string,
  prompt: string
): Promise<{ dataUrl: string | null; errorNote?: string }> {
  const attempts: { model: string; size: string; response_format?: string }[] = [
    { model: 'gpt-image-1', size: '1024x1536' },
    { model: 'dall-e-3', size: '1024x1792', response_format: 'b64_json' },
  ];

  let lastErr = 'OpenAI image generation returned no image bytes.';

  for (const cfg of attempts) {
    try {
      const body: Record<string, unknown> = {
        model: cfg.model,
        prompt,
        n: 1,
        size: cfg.size,
      };
      if (cfg.response_format) {
        body.response_format = cfg.response_format;
      }

      const res = await fetch('https://api.openai.com/v1/images/generations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey.trim()}`,
        },
        body: JSON.stringify(body),
      });

      if (!res.ok) {
        const errBody = await res.text();
        lastErr = `${cfg.model} HTTP ${res.status}: ${errBody.slice(0, 140)}`;
        continue;
      }

      const data = (await res.json()) as {
        data?: { b64_json?: string; url?: string }[];
      };
      const first = data?.data?.[0];
      if (first?.b64_json) {
        return { dataUrl: `data:image/png;base64,${first.b64_json}` };
      }
      if (first?.url) {
        return { dataUrl: first.url };
      }
    } catch (err) {
      lastErr = `${cfg.model} network error: ${err instanceof Error ? err.message : 'failed'}`;
    }
  }

  return { dataUrl: null, errorNote: lastErr };
}

/**
 * Invokes the live Gemini / Nano Banana Image Generation REST API using the user's
 * BYOK key (supports both AI Studio `AIza...` and Vertex Express `AQ....` keys).
 */
/** Converts a data URL or HTTPS image URL into a Gemini `inlineData` part for multimodal prompting. */
async function resolveInlineImagePart(
  url: string
): Promise<{ inlineData: { mimeType: string; data: string } } | null> {
  try {
    if (url.startsWith('data:')) {
      const match = url.match(/^data:([^;]+);base64,(.+)$/);
      if (!match) return null;
      return { inlineData: { mimeType: match[1], data: match[2] } };
    }
    const res = await fetch(url);
    if (!res.ok) return null;
    const blob = await res.blob();
    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        resolve(result.split(',')[1] || '');
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    if (!base64) return null;
    return { inlineData: { mimeType: blob.type || 'image/jpeg', data: base64 } };
  } catch {
    return null;
  }
}

/** Grouped 3-role multimodal reference images sent to Nano Banana. */
interface MultimodalReferenceGroups {
  /** Role 1: Photos of the recipient or pets for stylized character likeness. */
  characterPhotos?: string[];
  /** Role 2: Artwork/illustrations whose brushwork and color palette should be emulated. */
  styleImages?: string[];
  /** Role 3: Environment/location photos to use as the background setting. */
  sceneImages?: string[];
}

type GeminiContentPart =
  | { text: string }
  | { inlineData: { mimeType: string; data: string } };

/**
 * Invokes the live Gemini / Nano Banana Image Generation REST API with interleaved
 * 3-role multimodal reference labels so the model accurately separates subject likeness,
 * visual rendering style, and background setting.
 */
async function callNanoBananaImageApi(
  apiKey: string,
  prompt: string,
  references: MultimodalReferenceGroups = {}
): Promise<{ dataUrl: string | null; modelUsed?: string; errorNote?: string }> {
  const initialModels = [
    'gemini-2.5-flash-image',
    'gemini-3.1-flash-image-preview',
    'gemini-3-pro-image-preview',
    'nano-banana-pro-preview',
  ];
  const discovered = await discoverLiveGeminiModels(apiKey, 'image');
  const modelsToTry = Array.from(new Set([...initialModels, ...discovered]));
  const errors: string[] = [];

  // Resolve each reference role concurrently into base64 `inlineData` parts
  const [characterParts, styleParts, sceneParts] = await Promise.all([
    Promise.all((references.characterPhotos || []).slice(0, 4).map((u) => resolveInlineImagePart(u))),
    Promise.all((references.styleImages || []).slice(0, 2).map((u) => resolveInlineImagePart(u))),
    Promise.all((references.sceneImages || []).slice(0, 3).map((u) => resolveInlineImagePart(u))),
  ]);

  const validCharParts = characterParts.filter(
    (p): p is { inlineData: { mimeType: string; data: string } } => Boolean(p)
  );
  const validStyleParts = styleParts.filter(
    (p): p is { inlineData: { mimeType: string; data: string } } => Boolean(p)
  );
  const validSceneParts = sceneParts.filter(
    (p): p is { inlineData: { mimeType: string; data: string } } => Boolean(p)
  );

  // Interleave explicit role headers immediately before each image group so Nano Banana
  // knows exactly which photo controls subject likeness vs. brushwork vs. background setting.
  const requestParts: GeminiContentPart[] = [];
  if (validCharParts.length > 0) {
    requestParts.push({
      text: 'ROLE 1 — CHARACTER LIKENESS REFERENCE (draw this person/pet as the subject):',
    });
    requestParts.push(...validCharParts);
  }
  if (validStyleParts.length > 0) {
    requestParts.push({
      text: 'ROLE 2 — VISUAL ART STYLE REFERENCE (copy ONLY the brushwork, color palette, and rendering style from this image, NOT its subject):',
    });
    requestParts.push(...validStyleParts);
  }
  if (validSceneParts.length > 0) {
    requestParts.push({
      text: 'ROLE 3 — SCENE / SETTING REFERENCE (use this environment/location/props as the background setting):',
    });
    requestParts.push(...validSceneParts);
  }
  requestParts.push({ text: prompt });

  for (const model of modelsToTry) {
    for (const endpoint of buildGeminiEndpoints(model, apiKey)) {
      try {
        const response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: requestParts }],
            generationConfig: {
              responseModalities: ['TEXT', 'IMAGE'],
            },
          }),
        });

        if (!response.ok) {
          errors.push(`${model} (${await extractApiError(response)})`);
          if (response.status === 404) break;
          continue;
        }

        const data = await response.json();
        const parts: Array<{ inlineData?: { mimeType?: string; data?: string } }> =
          data?.candidates?.[0]?.content?.parts || [];
        const imgPart = parts.find((p) => p.inlineData?.data);
        if (imgPart?.inlineData?.data) {
          const mime = imgPart.inlineData.mimeType || 'image/png';
          return {
            dataUrl: `data:${mime};base64,${imgPart.inlineData.data}`,
            modelUsed: model,
          };
        }
        errors.push(`${model}: returned no image data`);
      } catch (err) {
        errors.push(`${model}: ${err instanceof Error ? err.message : 'network error'}`);
      }
    }
  }

  return { dataUrl: null, errorNote: errors.slice(0, 2).join(' | ') || 'Image generation failed' };
}

/**
 * Stage 4: Illustrator Agent (Live Nano Banana / Gemini Image API + Clean Studio Fallback).
 *
 * When a Gemini / Nano Banana API key is present, generates a genuine studio-grade
 * portrait illustration tailored to the Art Style, Storyboard, and safe text zone.
 * When offline (no key), renders a clean non-overlapping editorial vector frame.
 */
export async function runIllustratorAgent(
  input: PipelineInput,
  storyboard: StoryboardPlan
): Promise<{
  frontArtworkUrl: string;
  insideAccentUrl: string;
  source: 'nano-banana-3' | 'studio-vector';
  errorNote?: string;
}> {
  const style = resolveArtStyleMeta(input.artStyle, input.customArtStyle);
  const [bg, accent, ink] = storyboard.palette;
  const zone = storyboard.safeTextZone;

  const insideSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 850 1100" width="850" height="1100">
  <rect width="850" height="1100" fill="#ffffff" />
  <g transform="translate(425, 860)" opacity="0.85">
    <circle cx="0" cy="0" r="64" fill="${bg}" stroke="${ink}" stroke-width="2" stroke-opacity="0.2" />
    <path d="M-24 6 L0 -24 L24 6 L0 24 Z" fill="${accent}" fill-opacity="0.75" />
    <circle cx="0" cy="0" r="8" fill="${ink}" />
  </g>
</svg>`;
  const encodeSvg = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  const insideAccentUrl = encodeSvg(insideSvg);

  // Attempt live single-key image generation matching the user's active all-in-one provider
  const openAiKey = input.vault.gpt63Key?.trim() || '';
  const geminiImageKey = resolveImageKey(input.vault);
  const useOpenAiImage =
    (input.modelRoute === 'gpt-6-3' && Boolean(openAiKey)) ||
    (!geminiImageKey && Boolean(openAiKey));
  const managedIdToken = !useOpenAiImage && !geminiImageKey ? await getFirebaseIdToken() : null;

  if (useOpenAiImage || geminiImageKey || managedIdToken) {
    const safeSpaceDirective =
      zone === 'top'
        ? 'Keep the TOP 36% of the vertical 4:5 portrait canvas (centered 68% width, 16% inset from left and right edges) completely clean, bright off-white cotton paper negative space with no busy elements or overlapping borders so dark typography sits cleanly inside it. Anchor the rich illustration in the lower 60%.'
        : zone === 'bottom'
        ? 'Keep the BOTTOM 36% of the vertical 4:5 portrait canvas (centered 68% width, 16% inset from left and right edges) completely clean, bright off-white cotton paper negative space with no busy elements or overlapping borders so dark typography sits cleanly inside it. Anchor the rich illustration in the upper 60%.'
        : 'Frame the illustration as an airy, elegant border around the outer 15% edges, leaving a generous, completely clean, bright off-white paper negative-space opening in the CENTER (at least 70% wide by 45% tall) so centered typography sits cleanly inside with zero overlap.';

    const refPhotos = input.recipient.referencePhotos || [];
    const styleRefs = input.styleReferenceImages || [];
    const sceneRefs = input.sceneReferenceImages || [];
    const antiLeakageRule = buildAntiLeakageGuardrail(style.label);

    const likenessNote =
      refPhotos.length > 0
        ? `Character Likeness (Role 1): Incorporate the attached character reference photo(s) of ${input.recipient.name || input.recipient.relationship} as a charming, recognizable stylized subject in ${style.label} style.`
        : '';
    const styleRefNote =
      styleRefs.length > 0
        ? 'Style Reference (Role 2): Closely match the brushwork, ink weight, texture, and color palette of the attached visual style reference image(s), without copying their original subject.'
        : '';
    const sceneRefNote =
      sceneRefs.length > 0
        ? 'Scene Reference (Role 3): Set the illustration inside the environment, architecture, and props shown in the attached scene/setting reference photo(s).'
        : '';

    const fullImagePrompt = [
      `Design a museum-quality boutique printed greeting card front cover illustration in ${style.label} style (${style.description}).`,
      antiLeakageRule,
      `Scene direction: ${storyboard.frontScenePrompt}`,
      likenessNote,
      styleRefNote,
      sceneRefNote,
      `Composition & Print Safe Zone: Vertical greeting card aspect ratio (4:5). Light, warm off-white archival stationery background (${bg}) with refined accents (${accent}, ${ink}). ${safeSpaceDirective}`,
      'CRITICAL REQUIREMENT: Render ZERO text, ZERO letters, ZERO numbers, ZERO speech bubbles, and ZERO watermarks anywhere in the image. Pure illustration only.',
    ]
      .filter(Boolean)
      .join(' ');

    let liveImg: { dataUrl: string | null; errorNote?: string };
    if (useOpenAiImage) {
      liveImg = await callOpenAiImageApi(openAiKey, fullImagePrompt);
    } else if (geminiImageKey) {
      liveImg = await callNanoBananaImageApi(geminiImageKey, fullImagePrompt, {
        characterPhotos: refPhotos,
        styleImages: styleRefs,
        sceneImages: sceneRefs,
      });
    } else {
      // Server-metered Managed Credits Nano Banana proxy
      try {
        const res = await fetch(MANAGED_AI_PROXY_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${managedIdToken}`,
          },
          body: JSON.stringify({
            action: 'image',
            prompt: fullImagePrompt,
            characterPhotos: refPhotos,
            styleImages: styleRefs,
            sceneImages: sceneRefs,
          }),
        });
        const data = (await res.json().catch(() => ({}))) as {
          dataUrl?: string;
          balanceCents?: number;
          error?: string;
        };
        if (typeof data.balanceCents === 'number') {
          input.onBalanceSync?.(data.balanceCents);
        }
        liveImg =
          res.ok && data.dataUrl
            ? { dataUrl: data.dataUrl }
            : { dataUrl: null, errorNote: data.error || `Managed AI HTTP ${res.status}` };
      } catch (err) {
        liveImg = {
          dataUrl: null,
          errorNote: err instanceof Error ? err.message : 'Managed AI network failure',
        };
      }
    }

    if (liveImg.dataUrl) {
      return {
        frontArtworkUrl: liveImg.dataUrl,
        insideAccentUrl,
        source: 'nano-banana-3',
      };
    }

    // Fall through to clean vector fallback while reporting the exact API error
    const fallbackSvg = buildFallbackFrontSvg(input.occasion, input.artStyle, bg, accent, ink, zone);
    return {
      frontArtworkUrl: encodeSvg(fallbackSvg),
      insideAccentUrl,
      source: 'studio-vector',
      errorNote: `${useOpenAiImage ? 'OpenAI' : 'Nano Banana'} image fallback (${liveImg.errorNote})`,
    };
  }

  // Offline Demo Mode clean non-overlapping vector card
  const fallbackSvg = buildFallbackFrontSvg(input.occasion, input.artStyle, bg, accent, ink, zone);
  return {
    frontArtworkUrl: encodeSvg(fallbackSvg),
    insideAccentUrl,
    source: 'studio-vector',
    errorNote: 'Demo placeholder art — add a Gemini API key in the Key Vault for live Nano Banana illustrations.',
  };
}

/** Builds a clean, non-overlapping editorial SVG fallback tailored to the safe text zone. */
function buildFallbackFrontSvg(
  occasion: Occasion,
  artStyle: ArtStyleId,
  bg: string,
  accent: string,
  ink: string,
  zone: 'top' | 'center' | 'bottom'
): string {
  // Position motif strictly away from the text safe zone so artwork never collides with copy
  const motifMarkup =
    zone === 'center'
      ? `
      <g transform="translate(425, 175) scale(0.45)">${buildOccasionMotif(occasion, artStyle, accent, ink, 0)}</g>
      <line x1="290" y1="880" x2="560" y2="880" stroke="${ink}" stroke-opacity="0.22" stroke-width="2" />
      <circle cx="425" cy="880" r="8" fill="${accent}" />`
      : buildOccasionMotif(occasion, artStyle, accent, ink, zone === 'top' ? 740 : 340);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 850 1100" width="850" height="1100">
  <rect width="850" height="1100" fill="${bg}" />
  <rect x="44" y="44" width="762" height="1012" fill="none" stroke="${ink}" stroke-opacity="0.18" stroke-width="2" />
  <rect x="56" y="56" width="738" height="988" fill="none" stroke="${ink}" stroke-opacity="0.08" stroke-width="1" />
  ${motifMarkup}
</svg>`;
}

/** Internal helper to draw clean geometric/editorial motifs per Occasion & Art Style. */
function buildOccasionMotif(
  occasion: Occasion,
  artStyle: ArtStyleId,
  accent: string,
  ink: string,
  cy: number
): string {
  const strokeDash = artStyle === 'minimalist-line' || artStyle === 'new-yorker-ink' ? 'stroke-dasharray="6 4"' : '';

  if (occasion === 'Christmas') {
    return `
      <g transform="translate(425, ${cy})">
        <circle cx="0" cy="0" r="195" fill="${accent}" fill-opacity="0.12" />
        <polygon points="0,-145 -110,30 110,30" fill="${ink}" fill-opacity="0.86" />
        <polygon points="0,-82 -135,102 135,102" fill="${ink}" fill-opacity="0.92" />
        <rect x="-22" y="102" width="44" height="38" rx="4" fill="${accent}" />
        <circle cx="0" cy="-158" r="16" fill="${accent}" />
        <circle cx="-42" cy="-10" r="10" fill="#ffffff" />
        <circle cx="46" cy="44" r="12" fill="${accent}" />
        <circle cx="-56" cy="68" r="9" fill="${accent}" />
        <circle cx="12" cy="74" r="8" fill="#ffffff" />
        <circle cx="0" cy="0" r="210" fill="none" stroke="${ink}" stroke-opacity="0.2" stroke-width="2" ${strokeDash} />
      </g>`;
  }

  if (occasion === "Valentine's Day") {
    return `
      <g transform="translate(425, ${cy})">
        <circle cx="0" cy="0" r="195" fill="${accent}" fill-opacity="0.11" />
        <path d="M0 120 C -155 16, -175 -110, -78 -132 C -26 -142, 0 -94, 0 -68 C 0 -94, 26 -142, 78 -132 C 175 -110, 155 16, 0 120 Z"
              fill="${accent}" fill-opacity="0.88" stroke="${ink}" stroke-width="4" />
        <path d="M-92 -46 C -72 -84, -36 -90, -22 -72" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round" opacity="0.65" />
        <circle cx="0" cy="0" r="210" fill="none" stroke="${ink}" stroke-opacity="0.18" stroke-width="2" ${strokeDash} />
      </g>`;
  }

  return `
    <g transform="translate(425, ${cy})">
      <circle cx="0" cy="0" r="195" fill="${accent}" fill-opacity="0.12" />
      <rect x="-120" y="16" width="240" height="94" rx="14" fill="${ink}" fill-opacity="0.9" />
      <rect x="-86" y="-48" width="172" height="64" rx="12" fill="${accent}" fill-opacity="0.92" />
      <path d="M-86 -16 Q -56 2, -28 -16 T 30 -16 T 86 -16" fill="none" stroke="#ffffff" stroke-width="6" stroke-linecap="round" />
      <rect x="-40" y="-100" width="12" height="52" rx="4" fill="${ink}" />
      <rect x="-6" y="-112" width="12" height="64" rx="4" fill="${ink}" />
      <rect x="28" y="-100" width="12" height="52" rx="4" fill="${ink}" />
      <ellipse cx="-34" cy="-116" rx="8" ry="13" fill="${accent}" />
      <ellipse cx="0" cy="-128" rx="9" ry="15" fill="${accent}" />
      <ellipse cx="34" cy="-116" rx="8" ry="13" fill="${accent}" />
      <circle cx="0" cy="0" r="210" fill="none" stroke="${ink}" stroke-opacity="0.18" stroke-width="2" ${strokeDash} />
    </g>`;
}
