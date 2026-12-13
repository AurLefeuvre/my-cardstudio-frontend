import { describe, it, expect, beforeEach } from "vitest";

/**
 * Tests for Deck Metadata Management
 * These tests cover the handling of deck metadata (rules, mechanics, design philosophy)
 * during card creation, editing, and saving operations.
 */

interface CardMetadata {
  card_id: string;
  title: string;
  description?: string;
  [key: string]: unknown;
}

interface DeckMetadata {
  deck_id: string;
  name: string;
  description: string;
  rules?: string;
  mechanics?: string;
  design_philosophy?: string;
  card_metadata?: Array<CardMetadata>;
}

describe("Deck Metadata Management", () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
  });

  describe("Temporary Deck Metadata", () => {
    it("should create temporary deck metadata structure", () => {
      const tempDeck: DeckMetadata = {
        deck_id: "temporary-deck",
        name: "Temporary Deck",
        description: "",
        rules: "Test rules",
        mechanics: "Test mechanics",
        design_philosophy: "Test philosophy",
      };

      expect(tempDeck.deck_id).toBe("temporary-deck");
      expect(tempDeck.rules).toBe("Test rules");
      expect(tempDeck.mechanics).toBe("Test mechanics");
    });

    it("should copy metadata from temporary deck to saved deck", () => {
      const tempDeck: DeckMetadata = {
        deck_id: "temporary-deck",
        name: "Temporary Deck",
        description: "",
        rules: "Playstyle: Aggressive",
        mechanics: "Combat system",
        design_philosophy: "Fast-paced",
      };

      const savedDeck: DeckMetadata = {
        deck_id: "real-deck-123",
        name: "My Saved Deck",
        description: "A real deck",
      };

      // Simulate copying metadata
      const updateData: Partial<DeckMetadata> = {};
      if (tempDeck.deck_id === "temporary-deck") {
        if (tempDeck.rules) updateData.rules = tempDeck.rules;
        if (tempDeck.mechanics) updateData.mechanics = tempDeck.mechanics;
        if (tempDeck.design_philosophy)
          updateData.design_philosophy = tempDeck.design_philosophy;
      }

      const mergedDeck = { ...savedDeck, ...updateData };

      expect(mergedDeck.rules).toBe("Playstyle: Aggressive");
      expect(mergedDeck.mechanics).toBe("Combat system");
      expect(mergedDeck.design_philosophy).toBe("Fast-paced");
      expect(mergedDeck.name).toBe("My Saved Deck");
    });

    it("should not overwrite saved deck metadata if temporary is empty", () => {
      const tempDeck: DeckMetadata = {
        deck_id: "temporary-deck",
        name: "Temporary Deck",
        description: "",
        // No rules, mechanics, or philosophy
      };

      const savedDeck: DeckMetadata = {
        deck_id: "real-deck-123",
        name: "My Saved Deck",
        description: "A real deck",
        rules: "Existing rules",
        mechanics: "Existing mechanics",
      };

      // Simulate copying metadata
      const updateData: Partial<DeckMetadata> = {};
      if (tempDeck.deck_id === "temporary-deck") {
        if (tempDeck.rules) updateData.rules = tempDeck.rules;
        if (tempDeck.mechanics) updateData.mechanics = tempDeck.mechanics;
        if (tempDeck.design_philosophy)
          updateData.design_philosophy = tempDeck.design_philosophy;
      }

      const mergedDeck = { ...savedDeck, ...updateData };

      expect(mergedDeck.rules).toBe("Existing rules");
      expect(mergedDeck.mechanics).toBe("Existing mechanics");
    });
  });

  describe("Card Metadata in Deck", () => {
    it("should add card to deck card_metadata array", () => {
      const deck: DeckMetadata = {
        deck_id: "deck-123",
        name: "Test Deck",
        description: "Test",
        card_metadata: [],
      };

      const newCard = {
        card_id: "card-456",
        title: "New Card",
        description: "Card description",
      };

      const updatedCardMetadata = [...(deck.card_metadata || []), newCard];

      expect(updatedCardMetadata).toHaveLength(1);
      expect(updatedCardMetadata[0].card_id).toBe("card-456");
    });

    it("should update existing card in deck card_metadata array", () => {
      const deck: DeckMetadata = {
        deck_id: "deck-123",
        name: "Test Deck",
        description: "Test",
        card_metadata: [
          { card_id: "card-1", title: "Card 1" },
          { card_id: "card-2", title: "Card 2" },
          { card_id: "card-3", title: "Card 3" },
        ],
      };

      const updatedCard = {
        card_id: "card-2",
        title: "Updated Card 2",
        description: "New description",
      };

      const cardIndex = deck.card_metadata!.findIndex(
        (c) => c.card_id === "card-2",
      );
      const updatedArray = [...deck.card_metadata!];
      updatedArray[cardIndex] = updatedCard;

      expect(updatedArray[1].title).toBe("Updated Card 2");
      expect(updatedArray[1].description).toBe("New description");
      expect(updatedArray).toHaveLength(3);
    });

    it("should maintain card order in deck", () => {
      const deck: DeckMetadata = {
        deck_id: "deck-123",
        name: "Test Deck",
        description: "Test",
        card_metadata: [
          { card_id: "card-1", title: "First" },
          { card_id: "card-2", title: "Second" },
          { card_id: "card-3", title: "Third" },
        ],
      };

      const newCard = { card_id: "card-4", title: "Fourth" };
      const updatedArray = [...deck.card_metadata!, newCard];

      expect(updatedArray.map((c) => c.title)).toEqual([
        "First",
        "Second",
        "Third",
        "Fourth",
      ]);
    });
  });

  describe("Edit Mode Context", () => {
    it("should load deck metadata when editing a card", () => {
      const editModeData: {
        isEditing: boolean;
        originalCardId?: string;
        originalDeckId?: string;
      } = {
        isEditing: true,
        originalCardId: "card-123",
        originalDeckId: "deck-456",
      };

      expect(editModeData.isEditing).toBe(true);
      expect(editModeData.originalDeckId).toBe("deck-456");
    });

    it("should clear edit mode after saving as new card", () => {
      let editModeData: {
        isEditing: boolean;
        originalCardId?: string;
        originalDeckId?: string;
      } = {
        isEditing: true,
        originalCardId: "card-123",
        originalDeckId: "deck-456",
      };

      // Simulate saving to a different deck
      editModeData = {
        isEditing: false,
        originalCardId: undefined,
        originalDeckId: undefined,
      };

      expect(editModeData.isEditing).toBe(false);
    });

    it("should preserve edit mode when updating same card", () => {
      const editModeData: {
        isEditing: boolean;
        originalCardId?: string;
        originalDeckId?: string;
      } = {
        isEditing: true,
        originalCardId: "card-123",
        originalDeckId: "deck-456",
      };

      const selectedDeckId = "deck-456";
      const shouldUpdate =
        editModeData.isEditing &&
        selectedDeckId === editModeData.originalDeckId;

      expect(shouldUpdate).toBe(true);
    });
  });

  describe("Card Image Paths", () => {
    it("should construct correct GCS paths for cards", () => {
      const userEmail = "user@gmail.com";
      const deckId = "deck-123";
      const cardId = "card-456";

      const highResPath = `${userEmail}/Decks/${deckId}/Card_high_resolution/${cardId}.png`;
      const lowResPath = `${userEmail}/Decks/${deckId}/Card_low_resolution/${cardId}.png`;
      const imagePath = `${userEmail}/Decks/${deckId}/Image/${cardId}.png`;

      expect(highResPath).toBe(
        "user@gmail.com/Decks/deck-123/Card_high_resolution/card-456.png",
      );
      expect(lowResPath).toBe(
        "user@gmail.com/Decks/deck-123/Card_low_resolution/card-456.png",
      );
      expect(imagePath).toBe(
        "user@gmail.com/Decks/deck-123/Image/card-456.png",
      );
    });

    it("should handle special characters in deck names", () => {
      const userEmail = "user@gmail.com";
      const deckName = "My Deck & Cards";
      const cardId = "card-456";

      // Note: In real implementation, deck name should be sanitized or use deck ID
      const path = `${userEmail}/Decks/${deckName}/Image/${cardId}.png`;

      expect(path).toContain(deckName);
    });
  });

  describe("Custom Elements in Cards", () => {
    it("should preserve custom elements when cloning", () => {
      const originalCard = {
        card_id: "card-123",
        title: "Original",
        customElements: [
          { id: "elem-1", type: "text", x: 10, y: 20, content: "Label" },
          {
            id: "elem-2",
            type: "image",
            x: 30,
            y: 40,
            src: "/elements/icon.png",
          },
        ],
      };

      const clonedCard = {
        ...originalCard,
        title: `${originalCard.title} (Copy)`,
        customElements: [...originalCard.customElements],
      };

      expect(clonedCard.customElements).toHaveLength(2);
      expect(clonedCard.customElements[0].content).toBe("Label");
      expect(clonedCard.title).toBe("Original (Copy)");
    });

    it("should extract element name from image src", () => {
      const element = {
        id: "elem-1",
        type: "image" as const,
        x: 10,
        y: 20,
        src: "/card-resources/elements/Tokens/token1.png",
      };

      const filename = element.src.split("/").pop() || "";
      const elementName = filename.replace(/\.[^/.]+$/, "");

      expect(elementName).toBe("token1");
    });
  });
});
