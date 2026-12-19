/**
 * Wizard Step 1: Recipient Profile Interview & Saved Profile Switcher.
 *
 * Includes a prebuilt relationship-specific example library (`RECIPIENT_EXAMPLES`)
 * with inline ‹ / › arrow steppers on every creative input field so users can
 * scroll through tailored placeholders for Mom, Dad, Brother, Sister, Grandma,
 * Partner, Coworker, etc., and optionally tap "Use" to drop an idea in to remix.
 */
import { BookmarkPlus, Check, ChevronLeft, ChevronRight, UserRound } from 'lucide-react';
import { useState } from 'react';
import { RELATIONSHIP_CHIPS } from '../data/presets';
import { RECIPIENT_EXAMPLES, type FieldExampleSet } from '../data/recipientExamples';
import type { RecipientProfile, RelationshipOption } from '../types/card';

interface WizardStepRecipientProps {
  recipient: RecipientProfile;
  savedProfiles: RecipientProfile[];
  onChange: (updated: RecipientProfile) => void;
  onSaveProfile: (profile: RecipientProfile) => Promise<void>;
  onNext: () => void;
}

type ExampleFieldKey = keyof FieldExampleSet;

/** Compact inline arrow carousel for scrolling relationship-specific placeholder examples. */
function PlaceholderStepper({
  index,
  total,
  onPrev,
  onNext,
  onUse,
}: {
  index: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
  onUse: () => void;
}) {
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={onPrev}
        aria-label="Previous example"
        className="flex h-6 w-6 items-center justify-center rounded border border-neutral-200 bg-[#fbfbfd] text-neutral-600 hover:border-neutral-950 hover:text-neutral-950"
      >
        <ChevronLeft className="h-3.5 w-3.5" />
      </button>
      <span className="min-w-[26px] text-center text-[10px] font-medium text-neutral-500">
        {index + 1}/{total}
      </span>
      <button
        type="button"
        onClick={onNext}
        aria-label="Next example"
        className="flex h-6 w-6 items-center justify-center rounded border border-neutral-200 bg-[#fbfbfd] text-neutral-600 hover:border-neutral-950 hover:text-neutral-950"
      >
        <ChevronRight className="h-3.5 w-3.5" />
      </button>
      <button
        type="button"
        onClick={onUse}
        className="ml-0.5 rounded border border-neutral-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-neutral-700 hover:border-neutral-950 hover:text-neutral-950"
      >
        Use
      </button>
    </div>
  );
}

export function WizardStepRecipient({
  recipient,
  savedProfiles,
  onChange,
  onSaveProfile,
  onNext,
}: WizardStepRecipientProps) {
  const [justSaved, setJustSaved] = useState(false);

  // Per-field placeholder carousel indices (reset to 0 when relationship changes)
  const [exampleIdx, setExampleIdx] = useState<Record<ExampleFieldKey, number>>({
    ageOrStage: 0,
    interests: 0,
    insideJokes: 0,
    senderSignature: 0,
  });

  const activeExamples =
    RECIPIENT_EXAMPLES[recipient.relationship] || RECIPIENT_EXAMPLES.Friend;

  const cycleExample = (field: ExampleFieldKey, delta: -1 | 1) => {
    const len = activeExamples[field].length;
    setExampleIdx((prev) => ({
      ...prev,
      [field]: (prev[field] + delta + len) % len,
    }));
  };

  const handleField = <K extends keyof RecipientProfile>(key: K, value: RecipientProfile[K]) => {
    onChange({ ...recipient, [key]: value, updatedAt: new Date().toISOString() });
  };

  const handleSelectRelationship = (rel: RelationshipOption) => {
    setExampleIdx({ ageOrStage: 0, interests: 0, insideJokes: 0, senderSignature: 0 });
    handleField('relationship', rel);
  };

  const handleSave = async () => {
    const toSave: RecipientProfile = {
      ...recipient,
      id: recipient.id || `profile-${Date.now()}`,
      name: recipient.name.trim() || recipient.relationship,
      updatedAt: new Date().toISOString(),
    };
    await onSaveProfile(toSave);
    onChange(toSave);
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 1800);
  };

  const canContinue = Boolean(recipient.name.trim());

  const agePlaceholder = activeExamples.ageOrStage[exampleIdx.ageOrStage];
  const interestsPlaceholder = activeExamples.interests[exampleIdx.interests];
  const jokesPlaceholder = activeExamples.insideJokes[exampleIdx.insideJokes];
  const sigPlaceholder = activeExamples.senderSignature[exampleIdx.senderSignature];

  return (
    <section className="space-y-6">
      {/* Saved Recipient Profile Switcher */}
      <div className="rounded-xl border border-neutral-200 bg-white p-5">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">
            <UserRound className="h-3.5 w-3.5" />
            Saved Recipient Profiles
          </div>
          <button
            type="button"
            onClick={() => {
              setExampleIdx({ ageOrStage: 0, interests: 0, insideJokes: 0, senderSignature: 0 });
              onChange({
                id: `profile-${Date.now()}`,
                name: '',
                relationship: 'Friend',
                ageOrStage: '',
                interests: '',
                insideJokes: '',
                senderSignature: recipient.senderSignature || '',
                updatedAt: new Date().toISOString(),
              });
            }}
            className="text-xs font-medium text-neutral-600 underline underline-offset-4 hover:text-neutral-950"
          >
            + New Recipient
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          {savedProfiles.map((profile) => {
            const isSelected = profile.id === recipient.id;
            return (
              <button
                key={profile.id}
                type="button"
                onClick={() => onChange(profile)}
                className={`rounded-lg px-3 py-1.5 text-xs transition-colors ${
                  isSelected
                    ? 'border-2 border-neutral-950 bg-white font-semibold text-neutral-950 shadow-xs'
                    : 'border border-neutral-200 bg-[#fbfbfd] font-medium text-neutral-700 hover:border-neutral-400'
                }`}
              >
                {profile.name} · {profile.relationship}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Recipient Form */}
      <div className="rounded-xl border border-neutral-200 bg-white p-5 sm:p-6 space-y-5">
        {/* Recipient Name + Relationship Chips first so examples immediately match the relationship */}
        <div>
          <label htmlFor="recipient-name" className="block text-xs font-semibold text-neutral-800">
            Recipient Name or Nickname
          </label>
          <input
            id="recipient-name"
            type="text"
            value={recipient.name}
            onChange={(e) => handleField('name', e.target.value)}
            placeholder={`e.g., ${recipient.relationship === 'Custom' ? 'Uncle Dave' : recipient.relationship}, Sarah, Marcus`}
            className="mt-1.5 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
          />
        </div>

        {/* Relationship Chips */}
        <div>
          <div className="flex items-center justify-between">
            <span className="block text-xs font-semibold text-neutral-800">Relationship</span>
            <span className="text-[11px] text-neutral-500">
              Examples tailored for <strong className="text-neutral-800">{recipient.relationship}</strong>
            </span>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {RELATIONSHIP_CHIPS.map((rel: RelationshipOption) => {
              const isSelected = recipient.relationship === rel;
              return (
                <button
                  key={rel}
                  type="button"
                  onClick={() => handleSelectRelationship(rel)}
                  className={`rounded-lg px-3 py-1.5 text-xs transition-colors ${
                    isSelected
                      ? 'border-2 border-neutral-950 bg-white font-semibold text-neutral-950 shadow-xs'
                      : 'border border-neutral-200 bg-white font-medium text-neutral-600 hover:border-neutral-400 hover:text-neutral-950'
                  }`}
                >
                  {rel}
                </button>
              );
            })}
          </div>
          {recipient.relationship === 'Custom' && (
            <input
              type="text"
              value={recipient.customRelationship || ''}
              onChange={(e) => handleField('customRelationship', e.target.value)}
              placeholder="Enter custom relationship (e.g., Neighbor, Coach, Aunt)"
              className="mt-2.5 w-full max-w-xs rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs text-neutral-950 focus:border-neutral-950 focus:outline-none"
            />
          )}
        </div>

        {/* Age / Life Stage with Example Stepper */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="recipient-age" className="block text-xs font-semibold text-neutral-800">
              Age or Life Stage
            </label>
            <PlaceholderStepper
              index={exampleIdx.ageOrStage}
              total={activeExamples.ageOrStage.length}
              onPrev={() => cycleExample('ageOrStage', -1)}
              onNext={() => cycleExample('ageOrStage', 1)}
              onUse={() => handleField('ageOrStage', agePlaceholder)}
            />
          </div>
          <input
            id="recipient-age"
            type="text"
            value={recipient.ageOrStage}
            onChange={(e) => handleField('ageOrStage', e.target.value)}
            placeholder={`e.g., ${agePlaceholder}`}
            className="mt-1.5 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
          />
        </div>

        {/* Interests & Hobbies with Example Stepper */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="recipient-interests" className="block text-xs font-semibold text-neutral-800">
              Interests, Hobbies & Quirks
            </label>
            <PlaceholderStepper
              index={exampleIdx.interests}
              total={activeExamples.interests.length}
              onPrev={() => cycleExample('interests', -1)}
              onNext={() => cycleExample('interests', 1)}
              onUse={() => handleField('interests', interestsPlaceholder)}
            />
          </div>
          <textarea
            id="recipient-interests"
            rows={2}
            value={recipient.interests}
            onChange={(e) => handleField('interests', e.target.value)}
            placeholder={`e.g., ${interestsPlaceholder}`}
            className="mt-1.5 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
          />
        </div>

        {/* Inside Jokes with Example Stepper */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="recipient-jokes" className="block text-xs font-semibold text-neutral-800">
              Inside Jokes or Specific Lore (Optional)
            </label>
            <PlaceholderStepper
              index={exampleIdx.insideJokes}
              total={activeExamples.insideJokes.length}
              onPrev={() => cycleExample('insideJokes', -1)}
              onNext={() => cycleExample('insideJokes', 1)}
              onUse={() => handleField('insideJokes', jokesPlaceholder)}
            />
          </div>
          <textarea
            id="recipient-jokes"
            rows={3}
            value={recipient.insideJokes}
            onChange={(e) => handleField('insideJokes', e.target.value)}
            placeholder={`e.g., ${jokesPlaceholder}`}
            className="mt-1.5 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
          />
        </div>

        {/* Signature with Example Stepper */}
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="sender-signature" className="block text-xs font-semibold text-neutral-800">
              Your Signature (Inside Right Footer)
            </label>
            <PlaceholderStepper
              index={exampleIdx.senderSignature}
              total={activeExamples.senderSignature.length}
              onPrev={() => cycleExample('senderSignature', -1)}
              onNext={() => cycleExample('senderSignature', 1)}
              onUse={() => handleField('senderSignature', sigPlaceholder)}
            />
          </div>
          <input
            id="sender-signature"
            type="text"
            value={recipient.senderSignature}
            onChange={(e) => handleField('senderSignature', e.target.value)}
            placeholder={`e.g., ${sigPlaceholder}`}
            className="mt-1.5 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
          />
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-4">
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3.5 py-2 text-xs font-medium text-neutral-800 hover:border-neutral-950"
          >
            {justSaved ? <Check className="h-3.5 w-3.5" /> : <BookmarkPlus className="h-3.5 w-3.5" />}
            {justSaved ? 'Profile Saved' : 'Save Recipient Profile'}
          </button>

          <button
            type="button"
            disabled={!canContinue}
            onClick={onNext}
            className="rounded-lg bg-neutral-950 px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-neutral-800 disabled:cursor-not-allowed disabled:bg-neutral-300"
          >
            Continue to Occasion & Vibe
          </button>
        </div>
      </div>
    </section>
  );
}
