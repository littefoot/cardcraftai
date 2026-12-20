/**
 * Wizard Step 4: Multi-Agent Orchestrator Pipeline UI.
 *
 * Visualizes and executes the 4 sequential stages:
 *   1. Profiler Agent (Recipient + Vibe JSON Brief)
 *   2. Writers' Room Agent (3-4 selectable & inline-editable Front/Inside pitches)
 *   3. Art Director Storyboard (Wireframe + Safe Text Zones)
 *   4. Nano Banana 3 Illustrator (Print-ready artwork -> opens Studio Canvas)
 *
 * Letting the user select or edit the winning joke between Stage 2 and Stage 3
 * prevents wasting image-generation credits on weak punchlines.
 */
import { ArrowRight, CheckCircle2, Loader2, Shuffle, Sparkles } from 'lucide-react';
import { useState } from 'react';
import {
  runProfilerAgent,
  runWritersRoomAgent,
  type PipelineInput,
} from '../lib/orchestrator';
import type {
  ByokKeyVault,
  ComedyFormatFocus,
  ComedyFormatRequest,
  CreativeBrief,
  JokeConcept,
} from '../types/card';

type SelectableFormat = Exclude<ComedyFormatFocus, 'mixed-buffet'>;

const MULTI_FORMAT_OPTIONS: { id: SelectableFormat; label: string; hint: string }[] = [
  { id: 'poem-limerick', label: 'Poems & Limericks', hint: 'Rhyming couplets & limericks' },
  { id: 'roses-are-red', label: '"Roses Are Red..."', hint: 'Classic rhyming parody twists' },
  { id: 'classic-setup', label: 'Classic Setup Jokes', hint: '"Why did the..." / one-liners' },
  { id: 'official-notice', label: 'Official Notice / Review', hint: 'Michelin reviews, warnings, awards' },
  { id: 'observational-roast', label: 'Observational Roast', hint: 'Stand-up commentary on quirks' },
  { id: 'misdirection-twist', label: 'Misdirection Twist', hint: 'Sweet front, savage payoff' },
];

interface WizardStepPipelineProps {
  pipelineInput: PipelineInput;
  initialConcepts: JokeConcept[];
  initialSelectedId: string;
  /** Whether the user is signed in with Google (required before generating or purchasing). */
  isSignedIn: boolean;
  /** Opens Google Sign-In gate and runs `onSignedIn` immediately after login. */
  onRequireSignIn: (onSignedIn: () => void) => void;
  /** Whether the user has either an active BYOK API key or Managed Credits (> $0). */
  hasAiAccess: boolean;
  /** Opens the AI Access Gate modal (single-key provider OR $5 CAD pack) and runs `onUnlocked` once ready. */
  onRequireAiAccess: (
    onUnlocked: (updatedVault: ByokKeyVault, updatedRoute?: PipelineInput['modelRoute']) => void
  ) => void;
  onSyncConcepts: (concepts: JokeConcept[], selectedId: string) => void;
  onBack: () => void;
  onNextToStyle: (selectedConcept: JokeConcept) => void;
}

export function WizardStepPipeline({
  pipelineInput,
  initialConcepts,
  initialSelectedId,
  isSignedIn,
  onRequireSignIn,
  hasAiAccess,
  onRequireAiAccess,
  onSyncConcepts,
  onBack,
  onNextToStyle,
}: WizardStepPipelineProps) {
  const [stageLoading, setStageLoading] = useState<'none' | 'concepts'>('none');
  const [brief, setBrief] = useState<CreativeBrief | null>(null);
  const [concepts, setConcepts] = useState<JokeConcept[]>(initialConcepts);
  const [selectedId, setSelectedId] = useState<string>(initialSelectedId);
  const [engineBadge, setEngineBadge] = useState<string>('');
  const [statusNotice, setStatusNotice] = useState<string>('');

  // Multi-select format checklist with per-format counts (default: all 6 checked, 1 each = 6 total)
  const [formatCounts, setFormatCounts] = useState<Record<SelectableFormat, number>>({
    'poem-limerick': 1,
    'roses-are-red': 1,
    'classic-setup': 1,
    'official-notice': 1,
    'observational-roast': 1,
    'misdirection-twist': 1,
  });

  const activeFormatPlan: ComedyFormatRequest[] = MULTI_FORMAT_OPTIONS.filter(
    (opt) => formatCounts[opt.id] > 0
  ).map((opt) => ({ format: opt.id, count: formatCounts[opt.id] }));

  const totalConceptsRequested = activeFormatPlan.reduce((sum, item) => sum + item.count, 0);

  const toggleFormat = (id: SelectableFormat) => {
    setFormatCounts((prev) => ({ ...prev, [id]: prev[id] > 0 ? 0 : 1 }));
  };

  const adjustFormatCount = (id: SelectableFormat, delta: -1 | 1) => {
    setFormatCounts((prev) => {
      const nextVal = Math.max(0, Math.min(4, prev[id] + delta));
      return { ...prev, [id]: nextVal };
    });
  };

  const handleSelectAllFormats = () => {
    setFormatCounts({
      'poem-limerick': 1,
      'roses-are-red': 1,
      'classic-setup': 1,
      'official-notice': 1,
      'observational-roast': 1,
      'misdirection-twist': 1,
    });
  };

  const handleRandomizeFormats = () => {
    const next: Record<SelectableFormat, number> = {
      'poem-limerick': 0,
      'roses-are-red': 0,
      'classic-setup': 0,
      'official-notice': 0,
      'observational-roast': 0,
      'misdirection-twist': 0,
    };
    // Pick 3-4 random formats with 1-2 ideas each (total ~5-6)
    const shuffled = [...MULTI_FORMAT_OPTIONS].sort(() => Math.random() - 0.5);
    const pickCount = 3 + Math.floor(Math.random() * 2);
    shuffled.slice(0, pickCount).forEach((opt, i) => {
      next[opt.id] = i === 0 ? 2 : 1;
    });
    setFormatCounts(next);
  };

  const selectedConcept = concepts.find((c) => c.id === selectedId) || null;

  /** Executes Stage 1 (Profiler) -> Stage 2 (Writers' Room) using a verified key/credit vault. */
  const executeConceptGeneration = async (
    activeVault: ByokKeyVault,
    overrideRoute?: PipelineInput['modelRoute']
  ) => {
    setStageLoading('concepts');
    setStatusNotice('');
    try {
      const enrichedInput: PipelineInput = {
        ...pipelineInput,
        modelRoute: overrideRoute || pipelineInput.modelRoute,
        vault: activeVault,
        formatPlan: activeFormatPlan,
      };
      const profileRes = await runProfilerAgent(enrichedInput);
      setBrief(profileRes.brief);
      const writersRes = await runWritersRoomAgent(enrichedInput, profileRes.brief);
      const firstId = writersRes.concepts[0]?.id || '';
      setConcepts(writersRes.concepts);
      setSelectedId(firstId);
      onSyncConcepts(writersRes.concepts, firstId);
      const sourceLabels: Record<string, string> = {
        'byok-gemini': 'Live Gemini API',
        'byok-deepseek': 'Live DeepSeek API',
        'byok-openai': 'Live GPT API',
        'demo-engine': 'API Fallback',
      };
      setEngineBadge(sourceLabels[writersRes.source] || 'Live AI');
      if (writersRes.errorNote || profileRes.errorNote) {
        setStatusNotice(writersRes.errorNote || profileRes.errorNote || '');
      }
    } finally {
      setStageLoading('none');
    }
  };

  /**
   * Gates Stage 1 -> Stage 2 behind Google Sign-In first (so purchases, cards,
   * and credits always tie to a real UID), then a real API key or $5 CAD credits.
   */
  const handleGenerateConcepts = () => {
    const proceed = () => {
      if (!hasAiAccess) {
        onRequireAiAccess((updatedVault, updatedRoute) => {
          void executeConceptGeneration(updatedVault, updatedRoute);
        });
        return;
      }
      void executeConceptGeneration(pipelineInput.vault);
    };

    if (!isSignedIn) {
      onRequireSignIn(proceed);
      return;
    }
    proceed();
  };

  /** Allows inline editing of the chosen concept before picking art style & illustrating. */
  const handleUpdateConcept = (id: string, field: keyof JokeConcept, value: string) => {
    const next = concepts.map((c) => (c.id === id ? { ...c, [field]: value } : c));
    setConcepts(next);
    onSyncConcepts(next, selectedId);
  };

  const handleSelect = (id: string) => {
    setSelectedId(id);
    onSyncConcepts(concepts, id);
  };

  const stages = [
    { num: 1, label: 'Profiler', done: Boolean(brief) },
    { num: 2, label: "Writers' Room", done: concepts.length > 0 },
    { num: 3, label: 'Layout & Art Style', done: false },
    { num: 4, label: 'Nano Banana 3', done: false },
  ];

  return (
    <section className="space-y-6">
      {/* 4-Stage Pipeline Status Strip */}
      <div className="rounded-xl border border-neutral-200 bg-white p-5">
        <div className="grid gap-2 sm:grid-cols-4">
          {stages.map((st) => (
            <div
              key={st.num}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                st.done
                  ? 'border-neutral-950 bg-white font-semibold text-neutral-950'
                  : 'border-neutral-200 bg-[#fbfbfd] text-neutral-500'
              }`}
            >
              {st.done ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-neutral-950" />
              ) : (
                <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-neutral-300 text-[10px]">
                  {st.num}
                </span>
              )}
              <span>{st.label}</span>
            </div>
          ))}
        </div>

        {/* Multi-Select Brainstorm Format Checklist + Per-Format Count & Randomize */}
        <div className="mt-4 border-t border-neutral-100 pt-3.5">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
              Brainstorm Formats ({totalConceptsRequested || 6} Ideas)
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleSelectAllFormats}
                className="rounded-md border border-neutral-200 bg-[#fbfbfd] px-2 py-1 text-[11px] font-medium text-neutral-700 hover:border-neutral-950 hover:text-neutral-950"
              >
                Select All (1 each)
              </button>
              <button
                type="button"
                onClick={handleRandomizeFormats}
                className="inline-flex items-center gap-1 rounded-md border border-neutral-200 bg-[#fbfbfd] px-2 py-1 text-[11px] font-medium text-neutral-700 hover:border-neutral-950 hover:text-neutral-950"
              >
                <Shuffle className="h-3 w-3" />
                Random
              </button>
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            {MULTI_FORMAT_OPTIONS.map((fmt) => {
              const count = formatCounts[fmt.id];
              const checked = count > 0;
              return (
                <div
                  key={fmt.id}
                  className={`flex items-center justify-between gap-2 rounded-lg px-3 py-2 text-xs transition-colors ${
                    checked
                      ? 'border-2 border-neutral-950 bg-white'
                      : 'border border-neutral-200 bg-[#fbfbfd] text-neutral-500'
                  }`}
                >
                  <label className="flex flex-1 cursor-pointer items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleFormat(fmt.id)}
                      className="h-3.5 w-3.5 shrink-0 accent-neutral-950"
                    />
                    <div className="min-w-0">
                      <div className={`truncate font-semibold ${checked ? 'text-neutral-950' : 'text-neutral-600'}`}>
                        {fmt.label}
                      </div>
                      <div className="truncate text-[10px] text-neutral-400">{fmt.hint}</div>
                    </div>
                  </label>

                  {/* Per-format count stepper (0-4) */}
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={count <= 0}
                      onClick={() => adjustFormatCount(fmt.id, -1)}
                      aria-label={`Decrease ${fmt.label} count`}
                      className="flex h-6 w-6 items-center justify-center rounded border border-neutral-200 bg-white text-xs font-semibold text-neutral-700 hover:border-neutral-950 disabled:opacity-30"
                    >
                      −
                    </button>
                    <span className="w-5 text-center text-xs font-semibold text-neutral-900">
                      {count}
                    </span>
                    <button
                      type="button"
                      disabled={count >= 4 || totalConceptsRequested >= 12}
                      onClick={() => adjustFormatCount(fmt.id, 1)}
                      aria-label={`Increase ${fmt.label} count`}
                      className="flex h-6 w-6 items-center justify-center rounded border border-neutral-200 bg-white text-xs font-semibold text-neutral-700 hover:border-neutral-950 disabled:opacity-30"
                    >
                      +
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-neutral-600">
            Target:{' '}
            <strong className="text-neutral-950">
              {pipelineInput.recipient.name || pipelineInput.recipient.relationship}
            </strong>{' '}
            · {pipelineInput.occasion} · {pipelineInput.vibe}
            {engineBadge && <span className="ml-2 text-neutral-400">({engineBadge})</span>}
          </div>
          <button
            type="button"
            disabled={stageLoading !== 'none'}
            onClick={handleGenerateConcepts}
            className="inline-flex items-center gap-2 rounded-lg bg-neutral-950 px-4 py-2 text-xs font-semibold text-white hover:bg-neutral-800 disabled:bg-neutral-300"
          >
            {stageLoading === 'concepts' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Sparkles className="h-3.5 w-3.5" />
            )}
            {concepts.length > 0 ? 'Regenerate Concepts' : 'Generate Concepts'}
          </button>
        </div>

        {statusNotice && (
          <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
            {statusNotice}
          </div>
        )}
      </div>

      {/* Stage 1 Output: Profiler Brief */}
      {brief && (
        <div className="rounded-xl border border-neutral-200 bg-white p-5 space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-neutral-500">
            1. Profiler Creative Brief
          </div>
          <p className="text-sm text-neutral-900">{brief.recipientSummary}</p>
          <p className="text-xs text-neutral-600">{brief.toneGuidelines}</p>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {brief.comicAngles.map((angle) => (
              <span
                key={angle}
                className="rounded-md border border-neutral-200 bg-[#fbfbfd] px-2 py-1 text-[11px] text-neutral-700"
              >
                {angle}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Stage 2 Output: Writers' Room Selectable & Editable Pitches */}
      {concepts.length > 0 && (
        <div className="rounded-xl border border-neutral-200 bg-white p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-semibold text-neutral-950">
                2. Writers' Room Pitches — Select & Edit Winning Joke
              </h3>
              <p className="text-xs text-neutral-500">
                Click a pitch to select it, or tweak the front setup and inside payoff before
                illustrating.
              </p>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            {concepts.map((concept) => {
              const isSelected = concept.id === selectedId;
              return (
                <div
                  key={concept.id}
                  onClick={() => handleSelect(concept.id)}
                  className={`cursor-pointer rounded-xl p-4 transition-colors ${
                    isSelected
                      ? 'border-2 border-neutral-950 bg-white shadow-xs'
                      : 'border border-neutral-200 bg-[#fbfbfd] hover:border-neutral-400'
                  }`}
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-neutral-950">{concept.title}</span>
                    <span className="shrink-0 rounded border border-neutral-200 bg-white px-1.5 py-0.5 text-[10px] text-neutral-600">
                      {concept.toneTag}
                    </span>
                  </div>

                  <label className="block text-[10px] font-semibold uppercase tracking-wide text-neutral-400">
                    Front Cover Setup
                  </label>
                  <textarea
                    rows={3}
                    value={concept.frontHeadline}
                    onChange={(e) => handleUpdateConcept(concept.id, 'frontHeadline', e.target.value)}
                    className="mt-1 w-full rounded-md border border-neutral-200 bg-white px-2.5 py-2 text-sm sm:text-xs font-medium leading-snug text-neutral-950 focus:border-neutral-950 focus:outline-none"
                  />

                  <label className="mt-3 block text-[10px] font-semibold uppercase tracking-wide text-neutral-400">
                    Inside Right Payoff
                  </label>
                  <textarea
                    rows={4}
                    value={concept.insideRightPayoff}
                    onChange={(e) =>
                      handleUpdateConcept(concept.id, 'insideRightPayoff', e.target.value)
                    }
                    className="mt-1 w-full rounded-md border border-neutral-200 bg-white px-2.5 py-2 text-sm sm:text-xs leading-relaxed text-neutral-800 focus:border-neutral-950 focus:outline-none"
                  />
                </div>
              );
            })}
          </div>

          {/* Next Step CTA -> Step 4: Choose Layout, Art Style & Illustrate */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-4">
            <button
              type="button"
              onClick={onBack}
              className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-xs font-medium text-neutral-700 hover:border-neutral-950"
            >
              Back
            </button>

            <button
              type="button"
              disabled={!selectedConcept || stageLoading !== 'none'}
              onClick={() => selectedConcept && onNextToStyle(selectedConcept)}
              className="inline-flex items-center gap-2 rounded-lg bg-neutral-950 px-5 py-2.5 text-xs font-semibold text-white hover:bg-neutral-800 disabled:bg-neutral-300"
            >
              Continue to Layout & Art Style
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {concepts.length === 0 && (
        <div className="flex justify-start">
          <button
            type="button"
            onClick={onBack}
            className="rounded-lg border border-neutral-300 bg-white px-4 py-2 text-xs font-medium text-neutral-700 hover:border-neutral-950"
          >
            Back
          </button>
        </div>
      )}
    </section>
  );
}
