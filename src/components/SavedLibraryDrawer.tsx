/**
 * Saved Cards Library Drawer for CardCraft AI.
 *
 * Displays all greeting cards saved to Firestore (when signed in) or browser
 * localStorage (in Demo Mode), allowing instant re-editing or re-printing.
 */
import { Trash2, X } from 'lucide-react';
import type { CardDocument } from '../types/card';

interface SavedLibraryDrawerProps {
  cards: CardDocument[];
  activeCardId?: string;
  onSelectCard: (card: CardDocument) => void;
  onDeleteCard: (cardId: string) => void;
  onClose: () => void;
}

export function SavedLibraryDrawer({
  cards,
  activeCardId,
  onSelectCard,
  onDeleteCard,
  onClose,
}: SavedLibraryDrawerProps) {
  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-neutral-950/30 backdrop-blur-xs">
      <div className="flex h-full w-full max-w-md flex-col border-l border-neutral-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-neutral-200 px-5 py-4">
          <div>
            <h2 className="text-sm font-semibold text-neutral-950">Saved Cards Library</h2>
            <p className="text-xs text-neutral-500">Re-edit copy or re-print anytime.</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-950"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {cards.length === 0 ? (
            <div className="rounded-xl border border-dashed border-neutral-300 p-8 text-center text-xs text-neutral-500">
              No saved cards yet. Complete the wizard and click <strong>Save Card</strong> in the
              Studio Canvas.
            </div>
          ) : (
            cards.map((card) => {
              const isSelected = card.id === activeCardId;
              return (
                <div
                  key={card.id}
                  className={`flex items-center justify-between gap-3 rounded-xl p-3.5 ${
                    isSelected
                      ? 'border-2 border-neutral-950 bg-white'
                      : 'border border-neutral-200 bg-[#fbfbfd]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectCard(card);
                      onClose();
                    }}
                    className="flex-1 text-left"
                  >
                    <div className="text-xs font-semibold text-neutral-950">{card.title}</div>
                    <div className="mt-0.5 text-[11px] text-neutral-500">
                      {card.occasion} · {card.vibe} ·{' '}
                      {card.foldFormat === 'quarter-fold' ? 'Quarter-Fold' : 'Half-Fold'}
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteCard(card.id)}
                    className="rounded-md p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-red-600"
                    title="Delete saved card"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
