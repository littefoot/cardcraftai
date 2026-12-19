/**
 * Wizard Step 1: Recipient Profile Interview & Saved Profile Switcher.
 *
 * Includes a prebuilt relationship-specific example library (`RECIPIENT_EXAMPLES`)
 * with inline ‹ / › arrow steppers on every creative input field so users can
 * scroll through tailored placeholders for Mom, Dad, Brother, Sister, Grandma,
 * Partner, Coworker, etc., and optionally tap "Use" to drop an idea in to remix.
 */
import {
  BookmarkPlus,
  Check,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  FolderOpen,
  ImagePlus,
  KeyRound,
  UserRound,
  X,
} from 'lucide-react';
import { useRef, useState } from 'react';
import { RELATIONSHIP_CHIPS } from '../data/presets';
import { RECIPIENT_EXAMPLES, type FieldExampleSet } from '../data/recipientExamples';
import { compressImageFile } from '../lib/imageUtils';
import type { CardDocument, RecipientProfile, RelationshipOption } from '../types/card';

interface WizardStepRecipientProps {
  recipient: RecipientProfile;
  savedProfiles: RecipientProfile[];
  savedCards: CardDocument[];
  /** Currently saved client-side Gemini API key from BYOK Vault (empty string if unset). */
  geminiKey: string;
  /** Persists an updated Gemini API key directly from the inline Quick Start bar. */
  onSaveGeminiKey: (key: string) => void;
  onChange: (updated: RecipientProfile) => void;
  onSaveProfile: (profile: RecipientProfile) => Promise<void>;
  onOpenSavedCard: (card: CardDocument) => void;
  onStartNewCard: () => void;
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

const MAX_REFERENCE_PHOTOS = 5;

export function WizardStepRecipient({
  recipient,
  savedProfiles,
  savedCards,
  geminiKey,
  onSaveGeminiKey,
  onChange,
  onSaveProfile,
  onOpenSavedCard,
  onStartNewCard,
  onNext,
}: WizardStepRecipientProps) {
  const [justSaved, setJustSaved] = useState(false);
  // Local draft state for the inline Quick Start Gemini API Key bar
  const [editingKey, setEditingKey] = useState(false);
  const [draftKey, setDraftKey] = useState(geminiKey);
  const photoInputRef = useRef<HTMLInputElement>(null);

  // Filter saved cards matching the currently selected recipient (by ID or name)
  const recipientCards = savedCards.filter(
    (c) =>
      c.recipient?.id === recipient.id ||
      (recipient.name.trim() &&
        c.recipient?.name?.trim().toLowerCase() === recipient.name.trim().toLowerCase())
  );

  const referencePhotos = recipient.referencePhotos || [];

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const remaining = MAX_REFERENCE_PHOTOS - referencePhotos.length;
    if (remaining <= 0) return;
    const picked = files.slice(0, remaining);
    const compressed = await Promise.all(picked.map((f) => compressImageFile(f)));
    handleField('referencePhotos', [...referencePhotos, ...compressed].slice(0, MAX_REFERENCE_PHOTOS));
    if (photoInputRef.current) photoInputRef.current.value = '';
  };

  const handleRemovePhoto = (idx: number) => {
    handleField(
      'referencePhotos',
      referencePhotos.filter((_, i) => i !== idx)
    );
  };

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

  const hasSavedKey = Boolean(geminiKey.trim());

  const handleSaveInlineKey = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveGeminiKey(draftKey.trim());
    setEditingKey(false);
  };

  return (
    <section className="space-y-6">
      {/* Inline Quick Start — Gemini API Key Bar (collapses to 1-line pill once connected) */}
      {hasSavedKey && !editingKey ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5 text-xs text-emerald-900">
          <div className="flex items-center gap-2 font-medium">
            <KeyRound className="h-3.5 w-3.5 text-emerald-700" />
            <span>Gemini API Key Connected ✓</span>
          </div>
          <button
            type="button"
            onClick={() => {
              setDraftKey(geminiKey);
              setEditingKey(true);
            }}
            className="font-semibold text-emerald-800 underline underline-offset-4 hover:text-emerald-950"
          >
            Change
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSaveInlineKey}
          className="rounded-xl border border-neutral-200 bg-white p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-neutral-950">
              <KeyRound className="h-3.5 w-3.5 text-neutral-700" />
              <span>Quick Start — Gemini API Key</span>
            </div>
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-medium text-neutral-600 underline underline-offset-4 hover:text-neutral-950"
            >
              Get key at Google AI Studio
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <input
              type="password"
              value={draftKey}
              onChange={(e) => setDraftKey(e.target.value)}
              placeholder="AIza... or AQ...."
              aria-label="Gemini API Key"
              className="min-w-[200px] flex-1 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 font-mono text-xs text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-neutral-950 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-neutral-800"
            >
              Save Key
            </button>
            {editingKey && (
              <button
                type="button"
                onClick={() => setEditingKey(false)}
                className="rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-700 hover:border-neutral-950"
              >
                Cancel
              </button>
            )}
          </div>
          <p className="mt-1.5 text-[11px] text-neutral-500">
            Stored strictly in your browser&apos;s local storage — powers both joke writing and Nano Banana illustrations.
          </p>
        </form>
      )}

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
                relationship: 'Mom',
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

        {savedProfiles.length > 0 ? (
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
        ) : (
          <p className="text-xs text-neutral-500">
            No saved recipient profiles yet — fill out the details below and click{' '}
            <strong className="text-neutral-800">Save Recipient Profile</strong> to reuse them on future cards.
          </p>
        )}
      </div>

      {/* Saved Cards for Selected Recipient (always visible when a recipient is named) */}
      {(recipient.name.trim() || recipientCards.length > 0) && (
        <div className="rounded-xl border border-neutral-200 bg-white p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-neutral-500">
              <FolderOpen className="h-3.5 w-3.5" />
              Saved Cards for {recipient.name.trim() || recipient.relationship} ({recipientCards.length})
            </div>
            <button
              type="button"
              onClick={onStartNewCard}
              className="rounded-md border border-neutral-950 bg-white px-2.5 py-1 text-[11px] font-semibold text-neutral-950 hover:bg-neutral-50"
            >
              + New Card for {recipient.name.trim() || recipient.relationship}
            </button>
          </div>
          {recipientCards.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
              {recipientCards.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => onOpenSavedCard(card)}
                  className="group flex items-center gap-3 rounded-xl border border-neutral-200 bg-[#fbfbfd] p-2.5 text-left transition-colors hover:border-neutral-950 hover:bg-white"
                >
                  <div className="h-14 w-11 shrink-0 overflow-hidden rounded-md border border-neutral-200 bg-white">
                    {card.panels.front.artworkDataUrl ? (
                      <img
                        src={card.panels.front.artworkDataUrl}
                        alt={card.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-[9px] text-neutral-400">
                        Card
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-semibold text-neutral-950">
                      {card.title}
                    </div>
                    <div className="truncate text-[11px] text-neutral-600">
                      {card.panels.front.headline || card.occasion}
                    </div>
                    <div className="mt-0.5 text-[10px] text-neutral-400">
                      {card.occasion} · {card.vibe}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <p className="text-xs text-neutral-500">
              No saved cards for {recipient.name.trim() || recipient.relationship} yet. Tap{' '}
              <strong className="text-neutral-800">+ New Card</strong> above to jump straight to
              Occasion &amp; Vibe.
            </p>
          )}
        </div>
      )}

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
            <div className="flex items-center gap-2">
              <label htmlFor="recipient-interests" className="block text-xs font-semibold text-neutral-800">
                Interests, Hobbies &amp; Quirks
              </label>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                Recommended
              </span>
            </div>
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
            <div className="flex items-center gap-2">
              <label htmlFor="recipient-jokes" className="block text-xs font-semibold text-neutral-800">
                Inside Jokes or Specific Lore
              </label>
              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                Recommended
              </span>
            </div>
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

        {/* Optional Multiple Reference Photos of Recipient */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="block text-xs font-semibold text-neutral-800">
                Reference Photos of Recipient (Optional)
              </span>
              <p className="text-[11px] text-neutral-500">
                Upload up to {MAX_REFERENCE_PHOTOS} photos (person, family, or pets) so Nano Banana
                can draw a stylized likeness in your chosen art style.
              </p>
            </div>
            <button
              type="button"
              disabled={referencePhotos.length >= MAX_REFERENCE_PHOTOS}
              onClick={() => photoInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs font-medium text-neutral-800 hover:border-neutral-950 disabled:opacity-40"
            >
              <ImagePlus className="h-3.5 w-3.5" />
              Add Photos ({referencePhotos.length}/{MAX_REFERENCE_PHOTOS})
            </button>
            <input
              ref={photoInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handlePhotoUpload}
              className="hidden"
            />
          </div>

          {referencePhotos.length > 0 && (
            <div className="flex flex-wrap gap-2.5 pt-1">
              {referencePhotos.map((src, idx) => (
                <div
                  key={`ref-photo-${idx}`}
                  className="relative h-16 w-16 overflow-hidden rounded-lg border border-neutral-200 bg-[#fbfbfd]"
                >
                  <img
                    src={src}
                    alt={`Recipient reference ${idx + 1}`}
                    className="h-full w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(idx)}
                    aria-label="Remove photo"
                    className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-neutral-950/85 text-white hover:bg-red-600"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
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
