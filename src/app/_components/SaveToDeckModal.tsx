"use client";

import { useState, useEffect } from "react";
import { useSession, signIn } from "next-auth/react";
import { listDecks, createDeck as createDeckAction } from "@/lib/actions/decks";

interface Deck {
  deck_id: string;
  name: string;
  description: string;
  coverUrl?: string;
  date_creation: string;
  card_metadata: Array<Record<string, unknown>>;
  illustrationCardIndex?: number; // Index of the card to use as illustration (default: 0)
  rules?: {
    setup: string[];
    turn_structure: string[];
    win_conditions: string[];
    lose_conditions: string[];
    special_rules: string[];
  };
  mechanics?: Array<{
    name: string;
    description: string;
    applies_to: string[];
  }>;
  design_philosophy?: string;
}

interface SaveToDeckModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (deckId: string) => Promise<void>;
  cardTitle: string;
  editMode?: boolean;
  originalCardId?: string;
  originalDeckId?: string;
  onUpdate?: (deckId: string, cardId: string) => Promise<void>;
}

export default function SaveToDeckModal({
  isOpen,
  onClose,
  onSave,
  cardTitle,
  editMode = false,
  originalCardId,
  originalDeckId,
  onUpdate,
}: SaveToDeckModalProps) {
  const { data: session } = useSession();
  const [decks, setDecks] = useState<Deck[]>([]);
  const [selectedDeckId, setSelectedDeckId] = useState<string>("");
  const [newDeckName, setNewDeckName] = useState("");
  const [newDeckDescription, setNewDeckDescription] = useState("");
  const [isCreatingNew, setIsCreatingNew] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showUpdateConfirmation, setShowUpdateConfirmation] = useState(false);

  useEffect(() => {
    if (isOpen && session) {
      setSelectedDeckId(editMode && originalDeckId ? originalDeckId : "");
      setNewDeckName("");
      setNewDeckDescription("");
      setIsCreatingNew(false);
      setError(null);
      setShowUpdateConfirmation(false);
      loadDecks();
    }
  }, [isOpen, session, editMode, originalDeckId]);

  useEffect(() => {
    if (decks.length === 0 && !isLoading) {
      setIsCreatingNew(true);
      setNewDeckName("");
    } else if (decks.length > 0 && isCreatingNew) {
      setIsCreatingNew(false);
    }
  }, [decks.length, isLoading]);

  const loadDecks = async () => {
    if (!session) {
      signIn();
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const userDecks = await listDecks();
      setDecks(userDecks);
    } catch (error) {
      console.error("Error loading decks:", error);
      // Don't show error for empty decks, only for real errors
      if (error instanceof Error && !error.message.includes("index")) {
        setError("Failed to load decks");
      }
      setDecks([]);
    } finally {
      setIsLoading(false);
    }
  };

  const createDeck = async () => {
    if (!session) {
      signIn();
      return;
    }

    if (!newDeckName.trim()) {
      setError("Deck name is required");
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const newDeck = await createDeckAction(
        newDeckName.trim(),
        newDeckDescription.trim(),
      );
      setDecks((prev) => [newDeck, ...prev]);
      setSelectedDeckId(newDeck.deck_id);

      // Auto-save the card to the new deck
      try {
        await onSave(newDeck.deck_id);
        // Don't close here, let the parent handle the redirect and close
      } catch (saveError) {
        console.error("Error saving card to new deck:", saveError);
        setError(
          saveError instanceof Error
            ? saveError.message
            : "Failed to save card to new deck",
        );
        // Keep the deck created but show error
        setNewDeckName("");
        setNewDeckDescription("");
        setIsCreatingNew(false);
      }
    } catch (error) {
      console.error("Error creating deck:", error);
      setError(
        error instanceof Error ? error.message : "Failed to create deck",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    if (isCreatingNew) {
      await createDeck();
      return; // createDeck will set the selectedDeckId automatically
    }

    if (!selectedDeckId) {
      setError("Please select a deck");
      return;
    }

    // In edit mode, check if we're updating the same card in the same deck (needs confirmation)
    if (editMode && originalCardId && selectedDeckId === originalDeckId) {
      setShowUpdateConfirmation(true);
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      if (editMode && originalCardId && onUpdate) {
        await onUpdate(selectedDeckId, originalCardId);
      } else {
        await onSave(selectedDeckId);
      }
      // Don't close here, let the parent handle the redirect and close
    } catch (error) {
      console.error("Error saving card:", error);
      setError(error instanceof Error ? error.message : "Failed to save card");
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmUpdate = async () => {
    if (!selectedDeckId || !originalCardId || !onUpdate) return;

    setIsSaving(true);
    setError(null);
    setShowUpdateConfirmation(false);
    try {
      await onUpdate(selectedDeckId, originalCardId);
      // Don't close here, let the parent handle the redirect and close
    } catch (error) {
      console.error("Error updating card:", error);
      setError(
        error instanceof Error ? error.message : "Failed to update card",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleClose = () => {
    setSelectedDeckId("");
    setNewDeckName("");
    setNewDeckDescription("");
    setIsCreatingNew(false);
    setError(null);
    setShowUpdateConfirmation(false);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-surface border border-slate-700/60 rounded-xl max-w-md w-full max-h-[80vh] overflow-y-auto">
        <div className="p-6 border-b border-slate-700/60">
          <h2 className="text-xl font-title text-slate-200 mb-2">
            {editMode ? "Update Card" : "Save Card"}
          </h2>
          <p className="text-slate-400 font-body">
            {editMode
              ? `Update "${cardTitle}" in your deck`
              : `Save "${cardTitle}" to one of your decks`}
          </p>
        </div>

        <div className="p-6">
          {decks.length === 0 && !isLoading && (
            <div className="bg-slate-800 border border-slate-700 text-slate-300 px-3 py-2 rounded mb-4">
              You don&apos;t have any decks yet. Let&apos;s create your first
              one!
            </div>
          )}

          {error && (
            <div className="bg-red-900/50 border border-red-700 text-red-300 px-3 py-2 rounded mb-4">
              {error}
            </div>
          )}

          {isLoading ? (
            <div className="text-center py-4 text-slate-400">
              Loading decks...
            </div>
          ) : (
            <>
              {decks.length > 0 && (
                <div className="mb-4">
                  <label className="block text-sm font-medium text-slate-300 mb-2">
                    Select Deck
                  </label>
                  <select
                    value={selectedDeckId}
                    onChange={(e) => setSelectedDeckId(e.target.value)}
                    className={`w-full border border-slate-700/60 rounded-md px-3 py-2 bg-slate-800 text-slate-200 ${
                      isCreatingNew
                        ? "opacity-50 cursor-not-allowed"
                        : "cursor-pointer hover:border-slate-600"
                    }`}
                    disabled={isCreatingNew}
                  >
                    <option value="">Choose a deck...</option>
                    {decks.map((deck) => (
                      <option key={deck.deck_id} value={deck.deck_id}>
                        {deck.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {decks.length > 0 && (
                <div className="mb-4">
                  <button
                    type="button"
                    onClick={() => setIsCreatingNew(!isCreatingNew)}
                    className="text-emerald-400 hover:text-emerald-300 text-sm font-medium cursor-pointer transition-colors"
                  >
                    {isCreatingNew ? "Cancel" : "Create New Deck"}
                  </button>
                </div>
              )}

              {isCreatingNew && (
                <div className="mb-4 p-4 bg-slate-800/50 border border-slate-700/60 rounded-md">
                  <div className="mb-3">
                    <label className="block text-sm font-medium text-slate-300 mb-1">
                      Deck Name *
                    </label>
                    <input
                      type="text"
                      value={newDeckName}
                      onChange={(e) => setNewDeckName(e.target.value)}
                      className="w-full border border-slate-700/60 rounded-md px-3 py-2 bg-slate-800 text-slate-200 placeholder-slate-500 focus:border-slate-600 focus:outline-none"
                      placeholder="Enter deck name"
                    />
                  </div>
                  <div className="mb-3">
                    <label className="block text-sm font-medium text-slate-300 mb-1">
                      Description
                    </label>
                    <textarea
                      value={newDeckDescription}
                      onChange={(e) => setNewDeckDescription(e.target.value)}
                      className="w-full border border-slate-700/60 rounded-md px-3 py-2 bg-slate-800 text-slate-200 placeholder-slate-500 focus:border-slate-600 focus:outline-none"
                      rows={3}
                      placeholder="Enter deck description"
                    />
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        <div className="p-6 border-t border-slate-700/60 flex justify-end space-x-3">
          <button
            type="button"
            onClick={handleClose}
            className="px-4 py-2 text-slate-400 hover:text-slate-200 transition-colors font-body cursor-pointer"
            disabled={isSaving}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={
              (!selectedDeckId && !isCreatingNew) || isSaving || isLoading
            }
            className={`px-6 py-2 rounded-lg font-body transition-all ${
              (!selectedDeckId && !isCreatingNew) || isSaving || isLoading
                ? "bg-slate-700 text-slate-400 cursor-not-allowed"
                : "bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
            }`}
          >
            {isSaving
              ? editMode
                ? "Updating..."
                : "Saving..."
              : isCreatingNew
                ? "Create Deck & Save Card"
                : editMode
                  ? "Update Card"
                  : "Save Card"}
          </button>
        </div>
      </div>

      {showUpdateConfirmation && (
        <div className="fixed inset-0 bg-black/90 backdrop-blur-sm z-60 flex items-center justify-center p-4">
          <div className="bg-surface border border-slate-700/60 rounded-xl max-w-md w-full">
            <div className="p-6 border-b border-slate-700/60">
              <h3 className="text-lg font-title text-orange-400 mb-2">
                Confirm Update
              </h3>
              <p className="text-slate-400 font-body">
                Are you sure you want to update this card? This will overwrite
                the existing card &quot;{cardTitle}&quot; with your current
                changes. This action cannot be undone.
              </p>
            </div>
            <div className="p-6 flex justify-end space-x-3">
              <button
                type="button"
                onClick={() => setShowUpdateConfirmation(false)}
                className="px-4 py-2 text-slate-400 hover:text-slate-200 transition-colors font-body cursor-pointer"
                disabled={isSaving}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmUpdate}
                disabled={isSaving}
                className={`px-6 py-2 rounded-lg font-body transition-all ${
                  isSaving
                    ? "bg-orange-700 text-orange-300 cursor-not-allowed"
                    : "bg-orange-600 hover:bg-orange-700 text-white cursor-pointer"
                }`}
              >
                {isSaving ? "Updating..." : "Yes, Update Card"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
