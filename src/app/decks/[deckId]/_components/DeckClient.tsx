"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useNavigationRouter } from "@/hooks/useNavigationRouter";
import {
  ArrowLeft,
  Trash2,
  Download,
  Edit3,
  Copy,
  Edit,
  Check,
  X,
} from "lucide-react";
import Image from "next/image";
import type { CardMetadata, UserDeck } from "@/types/card";
import {
  getDeckCards,
  updateDeck,
  deleteCardFromDeck,
} from "@/lib/actions/decks";

type Card = CardMetadata;
type Deck = Pick<
  UserDeck,
  "deck_id" | "name" | "description" | "date_creation"
>;

// Resolves a card's background image to a URL the Card Creator can load directly.
function resolveBackgroundPictureUrl(bgUrl: string): string {
  if (!bgUrl) return bgUrl;
  if (bgUrl.startsWith("/api/image/serve")) {
    return bgUrl;
  }
  if (bgUrl.includes("?path=")) {
    try {
      const url = new URL(bgUrl, window.location.origin);
      const pathParam = url.searchParams.get("path");
      return pathParam
        ? `/api/image/serve?path=${encodeURIComponent(pathParam)}`
        : bgUrl;
    } catch {
      return bgUrl;
    }
  }
  if (bgUrl.startsWith("http")) {
    return bgUrl; // External URL (Replicate, etc.)
  }
  // Assume it's a GCS path without the API prefix, add it
  return `/api/image/serve?path=${encodeURIComponent(bgUrl)}`;
}

// Shared shape for handing a card off to the Card Creator, either to edit it in place
// or to clone it into a new card. `overrides` lets each caller adjust title/editMode/etc.
function buildCardCreatorPayload(
  card: Card,
  picture: string,
  overrides: Record<string, unknown>,
) {
  return {
    title: card.title || "",
    description: card.description || "",
    creator: card.creator || "",
    picture,
    pictureX: card.pictureX || 0,
    pictureY: card.pictureY || 0,
    pictureZoom: card.pictureZoom || 1,
    pictureScale: card.pictureScale || 1,
    // Text styling
    titleColor: card.titleColor,
    textColor: card.textColor,
    titleX: card.titleX || 0,
    titleY: card.titleY || 0,
    titleFontSize: card.titleFontSize || 64,
    cardFamily: card.cardFamily || "",
    cardFamilyColor: card.cardFamilyColor,
    cardFamilyX: card.cardFamilyX || 0,
    cardFamilyY: card.cardFamilyY || 0,
    cardFamilyFontSize: card.cardFamilyFontSize || 64,
    descriptionX: card.descriptionX || 0,
    descriptionY: card.descriptionY || 0,
    descriptionFontSize: card.descriptionFontSize || 64,
    // Template and color effects
    templateCard: card.templateCard,
    hueShift: card.hueShift || 0,
    saturationScale: card.saturationScale || 1,
    customElements: card.customElements || [],
    // Card image for gallery display (use high-res, fallback to legacy)
    image_url: card.high_res_url || card.image_url,
    ...overrides,
  };
}

type Props = {
  deckId: string;
  initialDeck: Deck;
  initialCards: Card[];
};

export default function DeckClient({
  deckId,
  initialDeck,
  initialCards,
}: Props) {
  const { status } = useSession();
  const router = useNavigationRouter();

  const [deck, setDeck] = useState<Deck>(initialDeck);
  const [cards, setCards] = useState<Card[]>(initialCards);
  const [error, setError] = useState<string | null>(null);
  const [selectedCard, setSelectedCard] = useState<Card | null>(null);
  const [cardToDelete, setCardToDelete] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [isEditingDeck, setIsEditingDeck] = useState(false);
  const [editDeckName, setEditDeckName] = useState(initialDeck.name);
  const [editDeckDescription, setEditDeckDescription] = useState(
    initialDeck.description || "",
  );
  const [isSavingDeck, setIsSavingDeck] = useState(false);

  // Refresh cards when returning to the page (e.g., after editing one in the Card Creator)
  useEffect(() => {
    const refreshDeckCards = async () => {
      try {
        const { deck, cards } = await getDeckCards(deckId);
        setDeck(deck);
        setCards(cards || []);
      } catch (error) {
        console.error("Error refreshing deck cards:", error);
      }
    };

    const handleFocus = () => {
      if (status === "authenticated") refreshDeckCards();
    };

    const handleVisibilityChange = () => {
      if (!document.hidden && status === "authenticated") refreshDeckCards();
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [deckId, status]);

  const handleCardClick = (card: Card) => {
    setSelectedCard(card);
  };

  const handleCloseModal = () => {
    setSelectedCard(null);
  };

  const handleEditCard = (card: Card) => {
    const picture = resolveBackgroundPictureUrl(
      card.background_image_url || "",
    );
    const cardData = encodeURIComponent(
      JSON.stringify(
        buildCardCreatorPayload(card, picture, {
          // Identify this as an edit operation so the Card Creator updates the existing card.
          editMode: true,
          originalCardId: card.card_id,
          originalDeckId: deckId,
        }),
      ),
    );

    router.push(`/?loadCard=${cardData}`);
  };

  const handleEditDeck = () => {
    setIsEditingDeck(true);
  };

  const handleCancelEditDeck = () => {
    setIsEditingDeck(false);
    setEditDeckName(deck.name);
    setEditDeckDescription(deck.description || "");
  };

  const handleSaveDeck = async () => {
    setIsSavingDeck(true);
    try {
      await updateDeck(deckId, {
        name: editDeckName.trim() || "Untitled Deck",
        description: editDeckDescription.trim(),
      });

      setDeck({
        ...deck,
        name: editDeckName.trim() || "Untitled Deck",
        description: editDeckDescription.trim(),
      });

      setIsEditingDeck(false);
    } catch (error) {
      console.error("Error updating deck:", error);
      setError(
        error instanceof Error ? error.message : "Failed to update deck",
      );
    } finally {
      setIsSavingDeck(false);
    }
  };

  const handleCloneCard = (card: Card) => {
    const picture = resolveBackgroundPictureUrl(
      card.background_image_url || card.picture || "",
    );
    // Same payload as edit, but with "(Copy)" in the title and no editMode metadata
    const cardData = encodeURIComponent(
      JSON.stringify(
        buildCardCreatorPayload(card, picture, {
          title: `${card.title || "Untitled Card"} (Copy)`,
        }),
      ),
    );

    router.push(`/?loadCard=${cardData}`);
  };

  const handleCancelDelete = () => {
    setCardToDelete(null);
  };

  const handleConfirmDelete = async () => {
    if (!cardToDelete) return;

    setIsDeleting(true);
    try {
      await deleteCardFromDeck(deckId, cardToDelete);

      setCards((prev) => prev.filter((card) => card.card_id !== cardToDelete));
      setCardToDelete(null);
    } catch (error) {
      console.error("Error deleting card:", error);
      setError("Failed to delete card");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleDownload = async (card: Card, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      const imageUrl = card.high_res_url || card.image_url; // Use high-res for download
      if (!imageUrl) {
        throw new Error("No image URL available");
      }
      const url = new URL(imageUrl, window.location.origin);
      const filePath = url.searchParams.get("path");

      if (!filePath) {
        throw new Error("Invalid file path");
      }

      const filename = `${(card.title || "card").replace(/[^a-zA-Z0-9]/g, "_")}.png`;
      const downloadUrl = `/api/image/download?path=${encodeURIComponent(filePath)}&filename=${encodeURIComponent(filename)}`;

      const response = await fetch(downloadUrl, {
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error(`Failed to download: ${response.status}`);
      }

      const blob = await response.blob();
      const blobUrl = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = blobUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(blobUrl);
      document.body.removeChild(a);
    } catch (error) {
      console.error("Error downloading card:", error);
      setError("Failed to download card. Please try again.");
    }
  };

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="text-red-600 text-lg mb-4">{error}</div>
          <button
            onClick={() => router.push("/decks")}
            className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700"
          >
            Back to Decks
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center">
            <button
              onClick={() => router.push("/decks")}
              className="mr-4 p-2 hover:bg-gray-700 rounded-md transition-colors text-gray-200 hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <div className="flex-1">
              {isEditingDeck ? (
                <div className="space-y-3">
                  <div className="flex items-center space-x-3">
                    <input
                      type="text"
                      value={editDeckName}
                      onChange={(e) => setEditDeckName(e.target.value)}
                      className="text-3xl font-bold bg-slate-800 text-white border border-slate-600 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500 flex-1"
                      placeholder="Deck name"
                      maxLength={100}
                    />
                    <div className="flex space-x-2">
                      <button
                        onClick={handleSaveDeck}
                        disabled={isSavingDeck}
                        className="p-2 bg-green-600 hover:bg-green-700 disabled:bg-green-800 text-white rounded-lg transition-colors cursor-pointer"
                        title="Save changes"
                      >
                        <Check className="w-5 h-5" />
                      </button>
                      <button
                        onClick={handleCancelEditDeck}
                        disabled={isSavingDeck}
                        className="p-2 bg-red-600 hover:bg-red-700 disabled:bg-red-800 text-white rounded-lg transition-colors cursor-pointer"
                        title="Cancel"
                      >
                        <X className="w-5 h-5" />
                      </button>
                    </div>
                  </div>
                  <textarea
                    value={editDeckDescription}
                    onChange={(e) => setEditDeckDescription(e.target.value)}
                    className="w-full bg-slate-800 text-gray-200 border border-slate-600 rounded-lg px-3 py-2 focus:outline-none focus:border-blue-500 resize-none"
                    placeholder="Deck description (optional)"
                    rows={2}
                    maxLength={500}
                  />
                </div>
              ) : (
                <div className="flex items-start space-x-3">
                  <div className="flex-1">
                    <h1 className="text-3xl font-bold text-white">
                      {deck.name}
                    </h1>
                    {deck.description && (
                      <p className="text-gray-200 mt-1">{deck.description}</p>
                    )}
                  </div>
                  <button
                    onClick={handleEditDeck}
                    className="p-2 hover:bg-gray-700 rounded-lg transition-colors text-gray-400 hover:text-white cursor-pointer mt-1"
                    title="Edit deck"
                  >
                    <Edit className="w-5 h-5" />
                  </button>
                </div>
              )}
            </div>
          </div>
          <div className="text-sm text-gray-200">
            {cards.length} card{cards.length !== 1 ? "s" : ""}
          </div>
        </div>

        {/* Cards Grid */}
        {cards.length === 0 ? (
          <div className="text-center py-12">
            <div className="text-gray-200 text-lg mb-4">
              No cards in this deck yet
            </div>
            <div className="text-gray-300">
              Cards you save to this deck will appear here!
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4">
            {cards.map((card) => (
              <div
                key={card.card_id}
                className="magic-card relative aspect-[2.5/3.5] transition-all duration-300 ease-out cursor-pointer"
                onClick={() => handleCardClick(card)}
              >
                {/* Animated glow effect, placed before the image for stacking order */}
                <div className="magic-glow absolute -inset-1 rounded-xl opacity-0 transition-opacity duration-400 pointer-events-none z-0" />

                <div className="relative rounded-xl overflow-hidden shadow-md bg-white z-10">
                  <Image
                    src={`/api/image/serve?path=${encodeURIComponent(card.low_res_url || card.image_url || "")}&t=${card.date_updated || card.date_created}`}
                    alt={card.title || "Card"}
                    width={250}
                    height={350}
                    unoptimized
                    className="w-full h-full aspect-[2.5/3.5] object-cover"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.src =
                        "data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAwIiBoZWlnaHQ9IjI4MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iMTAwJSIgaGVpZ2h0PSIxMDAlIiBmaWxsPSIjZjNmNGY2Ii8+PHRleHQgeD0iNTAlIiB5PSI1MCUiIGZvbnQtZmFtaWx5PSJBcmlhbCwgc2Fucy1zZXJpZiIgZm9udC1zaXplPSIxNCIgZmlsbD0iIzk3YTNiNCIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkNhcmQgSW1hZ2U8L3RleHQ+PC9zdmc+";
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Card Detail Modal */}
      {selectedCard && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface border border-slate-700/60 rounded-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center p-6 border-b border-slate-700/60">
              <h2 className="text-2xl font-title text-slate-200">
                {selectedCard.title || "Untitled Card"}
              </h2>
              <button
                onClick={handleCloseModal}
                className="text-slate-400 hover:text-slate-200 transition-colors p-2 cursor-pointer"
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

            <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Card Image */}
              <div className="flex justify-center">
                <Image
                  src={`/api/image/serve?path=${encodeURIComponent(selectedCard.high_res_url || selectedCard.image_url || "")}&t=${selectedCard.date_updated || selectedCard.date_created}`}
                  alt={selectedCard.title || "Card"}
                  width={500}
                  height={700}
                  unoptimized
                  className="max-w-full h-auto rounded-lg shadow-md"
                />
              </div>

              {/* Card Details */}
              <div className="space-y-4">
                {selectedCard.description && (
                  <div>
                    <h3 className="font-semibold text-slate-300 mb-2">
                      Description
                    </h3>
                    <p className="text-slate-400">{selectedCard.description}</p>
                  </div>
                )}

                {selectedCard.creator && (
                  <div>
                    <h3 className="font-semibold text-slate-300 mb-2">
                      Creator
                    </h3>
                    <p className="text-slate-400">{selectedCard.creator}</p>
                  </div>
                )}

                <div>
                  <h3 className="font-semibold text-slate-300 mb-2">Created</h3>
                  <p className="text-slate-400">
                    {new Date(selectedCard.date_created).toLocaleString()}
                  </p>
                </div>

                <div className="pt-4 grid grid-cols-2 gap-3">
                  <button
                    onClick={() => handleEditCard(selectedCard)}
                    className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-3 rounded-lg transition-colors flex items-center justify-center space-x-2 cursor-pointer"
                  >
                    <Edit3 className="w-4 h-4" />
                    <span>Edit</span>
                  </button>
                  <button
                    onClick={() => handleCloneCard(selectedCard)}
                    className="bg-green-600 hover:bg-green-700 text-white px-3 py-3 rounded-lg transition-colors flex items-center justify-center space-x-2 cursor-pointer"
                  >
                    <Copy className="w-4 h-4" />
                    <span>Clone</span>
                  </button>
                  <button
                    onClick={(e) => handleDownload(selectedCard, e)}
                    className="bg-slate-700 hover:bg-slate-600 text-slate-200 px-3 py-3 rounded-lg transition-colors flex items-center justify-center space-x-2 cursor-pointer"
                  >
                    <Download className="w-4 h-4" />
                    <span>Download</span>
                  </button>
                  <button
                    onClick={() => {
                      setSelectedCard(null);
                      setCardToDelete(selectedCard.card_id);
                    }}
                    className="bg-red-600 hover:bg-red-700 text-white px-3 py-3 rounded-lg transition-colors flex items-center justify-center space-x-2 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {cardToDelete && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-surface border border-slate-700/60 rounded-xl max-w-md w-full">
            <div className="p-6 border-b border-slate-700/60">
              <h2 className="text-xl font-title text-red-400 mb-2">
                Are you sure?
              </h2>
              <p className="text-slate-400 font-body">
                Do you really want to delete this card? This action cannot be
                undone and the card will be permanently removed from your deck.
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
                {isDeleting ? "Deleting..." : "Yes, Delete Card"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
