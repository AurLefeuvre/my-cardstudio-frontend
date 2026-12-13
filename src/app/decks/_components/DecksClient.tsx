"use client";

import { useState } from "react";
import { useNavigationRouter } from "@/hooks/useNavigationRouter";
import { Trash2 } from "lucide-react";
import Image from "next/image";
import type { UserDeck, CardMetadata } from "@/types/card";
import { createDeck, deleteDeck } from "@/lib/actions/decks";

type Props = {
  initialDecks: UserDeck[];
};

export default function DecksClient({ initialDecks }: Props) {
  const router = useNavigationRouter();
  const [decks, setDecks] = useState<UserDeck[]>(initialDecks);
  const [error, setError] = useState<string | null>(null);
  const [newDeckName, setNewDeckName] = useState("");
  const [newDeckDescription, setNewDeckDescription] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [deckToDelete, setDeckToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

  const getIllustrationCard = (deck: UserDeck): CardMetadata | null => {
    if (!deck.card_metadata || deck.card_metadata.length === 0) {
      return null;
    }
    const index = deck.illustrationCardIndex ?? 0;
    return deck.card_metadata[index] || deck.card_metadata[0];
  };

  // Placeholder card illustration generator
  const generateCardIllustration = (card: CardMetadata | null) => {
    if (!card) return null;

    // Prefer low_res_url for faster loading in galleries, fallback to image_url
    const finalImageUrl = card.low_res_url || card.image_url;

    if (finalImageUrl) {
      const secureUrl = `/api/image/serve?path=${encodeURIComponent(finalImageUrl)}`;
      return (
        <Image
          src={secureUrl}
          alt={card.title || "Card"}
          width={400}
          height={192}
          unoptimized
          className="w-full h-48 object-cover object-[center_35%] group-hover:scale-110 transition-transform duration-300"
        />
      );
    }

    return (
      <div className="w-full h-48 bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white font-bold text-center p-4">
        <div>
          <div className="text-lg mb-2">{card.title || "Untitled"}</div>
          <div className="text-sm opacity-75">
            {card.description?.substring(0, 50) || ""}...
          </div>
        </div>
      </div>
    );
  };

  const handleCreateDeck = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newDeckName.trim()) {
      setError("Deck name is required");
      return;
    }

    setIsCreating(true);
    setError(null);
    try {
      const newDeck = await createDeck(
        newDeckName.trim(),
        newDeckDescription.trim(),
      );
      setDecks((prev) => [newDeck, ...prev]);
      setNewDeckName("");
      setNewDeckDescription("");
      setIsCreateModalOpen(false);
    } catch (error) {
      console.error("Error creating deck:", error);
      setError(
        error instanceof Error ? error.message : "Failed to create deck",
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteDeck = async (deckId: string) => {
    setIsDeleting(true);
    setError(null);
    try {
      await deleteDeck(deckId);
      setDecks((prev) => prev.filter((deck) => deck.deck_id !== deckId));
      setDeckToDelete(null);
    } catch (error) {
      console.error("Error deleting deck:", error);
      setError(
        error instanceof Error ? error.message : "Failed to delete deck",
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDeleteClick = (deckId: string) => {
    setDeckToDelete(deckId);
  };

  const handleCancelDelete = () => {
    setDeckToDelete(null);
  };

  const handleConfirmDelete = () => {
    if (deckToDelete) {
      handleDeleteDeck(deckToDelete);
    }
  };

  const handleDeckClick = (deckId: string) => {
    router.push(`/decks/${deckId}`);
  };

  const handleCloseCreateModal = () => {
    setIsCreateModalOpen(false);
    setNewDeckName("");
    setNewDeckDescription("");
    setError(null);
  };

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header with title and Create button */}
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-3xl font-title text-slate-200">My Decks</h1>
          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-6 py-2 rounded-lg font-body transition-colors cursor-pointer flex items-center space-x-2"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4v16m8-8H4"
              />
            </svg>
            <span>Create New Deck</span>
          </button>
        </div>

        {error && (
          <div className="bg-red-900/50 border border-red-700 text-red-300 px-4 py-3 rounded-xl mb-6">
            {error}
          </div>
        )}

        {/* Decks Grid */}
        {decks.length === 0 ? (
          <div className="bg-surface border border-slate-700/60 rounded-xl p-12">
            <div className="text-center">
              <div className="text-slate-300 text-lg mb-4 font-title">
                No decks yet
              </div>
              <div className="text-slate-400 font-body">
                Create your first deck above to get started!
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {decks.map((deck) => {
              const illustrationCard = getIllustrationCard(deck);

              return (
                <div
                  key={deck.deck_id}
                  className="bg-surface border border-slate-700/60 rounded-xl overflow-hidden hover:border-slate-600 transition-all duration-300 cursor-pointer shadow-lg hover:shadow-2xl hover:scale-105 hover:-translate-y-2 group"
                  onClick={() => handleDeckClick(deck.deck_id)}
                >
                  {/* Deck illustration - either coverUrl or generated from first card */}
                  {deck.coverUrl ? (
                    <Image
                      src={deck.coverUrl}
                      alt={deck.name}
                      width={400}
                      height={192}
                      className="w-full h-48 object-cover object-[center_35%] group-hover:scale-110 transition-transform duration-300"
                    />
                  ) : illustrationCard ? (
                    generateCardIllustration(illustrationCard)
                  ) : (
                    <div className="w-full h-48 bg-slate-800 flex items-center justify-center text-slate-400 group-hover:bg-slate-700 transition-colors duration-300">
                      <div className="text-center group-hover:scale-110 transition-transform duration-300">
                        <div className="text-2xl mb-2">📋</div>
                        <div className="font-body">Empty Deck</div>
                      </div>
                    </div>
                  )}

                  <div className="p-4">
                    <div className="flex justify-between items-start mb-2">
                      <h3 className="text-lg font-title text-slate-200">
                        {deck.name}
                      </h3>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteClick(deck.deck_id);
                        }}
                        className="text-red-400 hover:text-red-300 p-1 rounded-md hover:bg-red-900/30 transition-colors cursor-pointer"
                        title="Delete deck"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    {deck.description && (
                      <p className="text-slate-400 text-sm mb-3 font-body">
                        {deck.description}
                      </p>
                    )}
                    <div className="flex justify-between items-center text-sm text-slate-500 font-body">
                      <span>{deck.card_metadata?.length || 0} cards</span>
                      <span>
                        {new Date(deck.date_creation).toLocaleDateString()}
                      </span>
                    </div>
                    {illustrationCard && (
                      <div className="mt-2 text-xs text-slate-500 font-body">
                        Featuring: {illustrationCard.title || "Untitled Card"}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Create New Deck Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface border border-slate-700/60 rounded-xl max-w-md w-full">
            <div className="p-6 border-b border-slate-700/60">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-title text-slate-200">
                  Create New Deck
                </h2>
                <button
                  onClick={handleCloseCreateModal}
                  className="text-slate-400 hover:text-slate-200 transition-colors p-2 cursor-pointer"
                  disabled={isCreating}
                >
                  <svg
                    width="20"
                    height="20"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
              </div>
              <p className="text-slate-400 mt-2 font-body">
                Create a new deck to organize your cards
              </p>
            </div>

            <div className="p-6">
              {error && (
                <div className="bg-red-900/50 border border-red-700 text-red-300 px-3 py-2 rounded mb-4">
                  {error}
                </div>
              )}

              <form onSubmit={handleCreateDeck} className="space-y-4">
                <div>
                  <label
                    htmlFor="modalDeckName"
                    className="block text-sm font-medium text-slate-300 mb-2"
                  >
                    Deck Name *
                  </label>
                  <input
                    type="text"
                    id="modalDeckName"
                    value={newDeckName}
                    onChange={(e) => setNewDeckName(e.target.value)}
                    className="w-full border border-slate-700/60 rounded-md px-3 py-2 bg-slate-800 text-slate-200 placeholder-slate-500 focus:border-slate-600 focus:outline-none transition-colors"
                    placeholder="Enter deck name"
                    required
                  />
                </div>
                <div>
                  <label
                    htmlFor="modalDeckDescription"
                    className="block text-sm font-medium text-slate-300 mb-2"
                  >
                    Description
                  </label>
                  <textarea
                    id="modalDeckDescription"
                    value={newDeckDescription}
                    onChange={(e) => setNewDeckDescription(e.target.value)}
                    className="w-full border border-slate-700/60 rounded-md px-3 py-2 bg-slate-800 text-slate-200 placeholder-slate-500 focus:border-slate-600 focus:outline-none transition-colors"
                    rows={3}
                    placeholder="Enter deck description"
                  />
                </div>
              </form>
            </div>

            <div className="p-6 border-t border-slate-700/60 flex justify-end space-x-3">
              <button
                type="button"
                onClick={handleCloseCreateModal}
                className="px-4 py-2 text-slate-400 hover:text-slate-200 transition-colors font-body cursor-pointer"
                disabled={isCreating}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleCreateDeck}
                disabled={isCreating || !newDeckName.trim()}
                className={`px-6 py-2 rounded-lg font-body transition-all ${
                  isCreating || !newDeckName.trim()
                    ? "bg-slate-700 text-slate-400 cursor-not-allowed"
                    : "bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                }`}
              >
                {isCreating ? "Creating..." : "Create Deck"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deckToDelete && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface border border-slate-700/60 rounded-xl max-w-md w-full">
            <div className="p-6 border-b border-slate-700/60">
              <h2 className="text-xl font-title text-red-400 mb-2">
                Delete Deck
              </h2>
              <p className="text-slate-400 font-body">
                Are you sure you want to delete this deck? This action cannot be
                undone.
              </p>
            </div>
            <div className="p-6 flex justify-end space-x-3">
              <button
                type="button"
                onClick={handleCancelDelete}
                className="px-4 py-2 text-slate-400 hover:text-slate-200 transition-colors font-body cursor-pointer"
                disabled={isDeleting}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className={`px-4 py-2 rounded-lg font-body transition-colors ${
                  isDeleting
                    ? "bg-red-700 text-red-300 cursor-not-allowed"
                    : "bg-red-600 text-white hover:bg-red-700 cursor-pointer"
                }`}
              >
                {isDeleting ? "Deleting..." : "Delete Deck"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
