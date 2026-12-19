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
import { ArrowRight, CheckCircle2, Loader2, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { COMEDY_FORMATS } from '../data/presets';
import {
  runProfilerAgent,
  runWritersRoomAgent,
  type PipelineInput,
} from '../lib/orchestrator';
import type { ComedyFormatFocus, CreativeBrief, JokeConcept } from '../types/card';

interface WizardStepPipelineProps {
  pipelineInput: PipelineInput;
  initialConcepts: JokeConcept[];
  initialSelectedId: string;
  onSyncConcepts: (concepts: JokeConcept[], selectedId: string) => void;
  onBack: () => void;
  onNextToStyle: (selectedConcept: JokeConcept) => void;
}

export function WizardStepPipeline({
  pipelineInput,
  initialConcepts,
  initialSelectedId,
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
  const [comedyFormat, setComedyFormat] = useState<ComedyFormatFocus>('mixed-buffet');

  const selectedConcept = concepts.find((c) => c.id === selectedId) || null;

  /** Runs Stage 1 (Profiler) -> Stage 2 (Writers' Room). */
  const handleGenerateConcepts = async () => {
    setStageLoading('concepts');
    setStatusNotice('');
    try {
      const enrichedInput: PipelineInput = { ...pipelineInput, comedyFormat };
      const profileRes = await runProfilerAgent(enrichedInput);
      setBrief(profileRes.brief);
      const writersRes = await runWritersRoomAgent(enrichedInput, profileRes.brief);
      const firstId = writersRes.concepts[0]?.id || '';
      setConcepts(writersRes.concepts);
      setSelectedId(firstId);
      onSyncConcepts(writersRes.concepts, firstId);
      const sourceLabels: Record<string, string> = {
        'byok-gemini': 'Live Gemini Neon API',
        'byok-deepseek': 'Live DeepSeek API',
        'byok-openai': 'Live GPT API',
        'demo-engine': 'Offline Demo Mode',
      };
      setEngineBadge(sourceLabels[writersRes.source] || 'Offline Demo Mode');
      if (writersRes.errorNote || profileRes.errorNote) {
        setStatusNotice(writersRes.errorNote || profileRes.errorNote || '');
      }
    } finally {
      setStageLoading('none');
    }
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

        {/* Brainstorm Comedy Format Selector */}
        <div className="mt-4 border-t border-neutral-100 pt-3.5">
          <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-neutral-500">
            Brainstorm Format (6 Ideas per Run)
          </div>
          <div className="flex flex-wrap gap-1.5">
            {COMEDY_FORMATS.map((fmt) => {
              const active = comedyFormat === fmt.id;
              return (
                <button
                  key={fmt.id}
                  type="button"
                  title={fmt.hint}
                  onClick={() => setComedyFormat(fmt.id)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs transition-colors ${
                    active
                      ? 'border-2 border-neutral-950 bg-white font-semibold text-neutral-950'
                      : 'border border-neutral-200 bg-[#fbfbfd] text-neutral-600 hover:border-neutral-400'
                  }`}
                >
                  {fmt.label}
                </button>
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
