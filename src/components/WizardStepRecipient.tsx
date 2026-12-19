/**
 * Wizard Step 1: Recipient Profile Interview & Saved Profile Switcher.
 *
 * Allows one-click loading of saved recipient profiles (Mom, Dad, Grandma, etc.)
 * or creating/saving a new profile to Firestore / Demo localStorage.
 */
import { BookmarkPlus, Check, UserRound } from 'lucide-react';
import { useState } from 'react';
import { RELATIONSHIP_CHIPS } from '../data/presets';
import type { RecipientProfile, RelationshipOption } from '../types/card';

interface WizardStepRecipientProps {
  recipient: RecipientProfile;
  savedProfiles: RecipientProfile[];
  onChange: (updated: RecipientProfile) => void;
  onSaveProfile: (profile: RecipientProfile) => Promise<void>;
  onNext: () => void;
}

export function WizardStepRecipient({
  recipient,
  savedProfiles,
  onChange,
  onSaveProfile,
  onNext,
}: WizardStepRecipientProps) {
  const [justSaved, setJustSaved] = useState(false);

  const handleField = <K extends keyof RecipientProfile>(key: K, value: RecipientProfile[K]) => {
    onChange({ ...recipient, [key]: value, updatedAt: new Date().toISOString() });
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
            onClick={() =>
              onChange({
                id: `profile-${Date.now()}`,
                name: '',
                relationship: 'Friend',
                ageOrStage: '',
                interests: '',
                insideJokes: '',
                senderSignature: recipient.senderSignature || '',
                updatedAt: new Date().toISOString(),
              })
            }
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
      <div className="rounded-xl border border-neutral-200 bg-white p-6 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="recipient-name" className="block text-xs font-semibold text-neutral-800">
              Recipient Name or Nickname
            </label>
            <input
              id="recipient-name"
              type="text"
              value={recipient.name}
              onChange={(e) => handleField('name', e.target.value)}
              placeholder="e.g., Mom, Uncle Dave, Sarah"
              className="mt-1.5 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="recipient-age" className="block text-xs font-semibold text-neutral-800">
              Age or Life Stage
            </label>
            <input
              id="recipient-age"
              type="text"
              value={recipient.ageOrStage}
              onChange={(e) => handleField('ageOrStage', e.target.value)}
              placeholder="e.g., Turning 40, newly retired, college sophomore"
              className="mt-1.5 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
            />
          </div>
        </div>

        {/* Relationship Chips */}
        <div>
          <span className="block text-xs font-semibold text-neutral-800">Relationship</span>
          <div className="mt-2 flex flex-wrap gap-2">
            {RELATIONSHIP_CHIPS.map((rel: RelationshipOption) => {
              const isSelected = recipient.relationship === rel;
              return (
                <button
                  key={rel}
                  type="button"
                  onClick={() => handleField('relationship', rel)}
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
              placeholder="Enter custom relationship (e.g., Neighbor, Coach)"
              className="mt-2.5 w-full max-w-xs rounded-lg border border-neutral-300 bg-white px-3 py-1.5 text-xs text-neutral-950 focus:border-neutral-950 focus:outline-none"
            />
          )}
        </div>

        <div>
          <label htmlFor="recipient-interests" className="block text-xs font-semibold text-neutral-800">
            Interests, Hobbies & Quirks
          </label>
          <input
            id="recipient-interests"
            type="text"
            value={recipient.interests}
            onChange={(e) => handleField('interests', e.target.value)}
            placeholder="e.g., sourdough baking, pickleball, Costco samples, golden retrievers"
            className="mt-1.5 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
          />
        </div>

        <div>
          <label htmlFor="recipient-jokes" className="block text-xs font-semibold text-neutral-800">
            Inside Jokes or Specific Lore (Optional)
          </label>
          <textarea
            id="recipient-jokes"
            rows={2}
            value={recipient.insideJokes}
            onChange={(e) => handleField('insideJokes', e.target.value)}
            placeholder="e.g., Still defends the 2019 camping trip rainstorm as 'character building'"
            className="mt-1.5 w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm text-neutral-950 placeholder:text-neutral-400 focus:border-neutral-950 focus:outline-none"
          />
        </div>

        <div className="max-w-sm">
          <label htmlFor="sender-signature" className="block text-xs font-semibold text-neutral-800">
            Your Signature (Inside Right Footer)
          </label>
          <input
            id="sender-signature"
            type="text"
            value={recipient.senderSignature}
            onChange={(e) => handleField('senderSignature', e.target.value)}
            placeholder="e.g., Love, Jared"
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
