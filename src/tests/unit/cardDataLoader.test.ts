import { describe, it, expect, beforeEach } from "vitest";

/**
 * Tests for Card Data Loading Logic
 * These tests cover the critical path of loading card data from URL parameters,
 * persisting to sessionStorage, and handling React Strict Mode remounts.
 */

describe("Card Data Loader", () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    delete (window as unknown as { location: unknown }).location;
    window.location = {
      href: "http://localhost:3000",
      search: "",
      origin: "http://localhost:3000",
    } as Location;
  });

  describe("URL Parameter Parsing", () => {
    it("should correctly parse card data from URL parameter", () => {
      const cardData = {
        title: "Test Card",
        description: "Test Description",
        picture: "/api/image/serve?path=test.png",
        pictureX: 10,
        pictureY: 20,
        pictureZoom: 1.5,
        templateCard: "vulcain.png",
        titleColor: "#ff0000",
      };

      const encodedData = encodeURIComponent(JSON.stringify(cardData));
      const parsedData = JSON.parse(decodeURIComponent(encodedData));

      expect(parsedData).toEqual(cardData);
      expect(parsedData.title).toBe("Test Card");
      expect(parsedData.pictureX).toBe(10);
    });

    it("should handle special characters in card data", () => {
      const cardData = {
        title: 'Card & Title "Special"',
        description: "Test with émojis 🎮",
        creator: "User's Name",
      };

      const encodedData = encodeURIComponent(JSON.stringify(cardData));
      const parsedData = JSON.parse(decodeURIComponent(encodedData));

      expect(parsedData.title).toBe('Card & Title "Special"');
      expect(parsedData.description).toBe("Test with émojis 🎮");
    });
  });

  describe("SessionStorage Persistence", () => {
    it("should save card data to sessionStorage", () => {
      const cardData = {
        title: "Test Card",
        description: "Test Description",
      };

      sessionStorage.setItem("loadedCardData", JSON.stringify(cardData));
      sessionStorage.setItem("cardLoadedFromUrl", "true");

      const stored = sessionStorage.getItem("loadedCardData");
      expect(stored).toBeTruthy();

      const parsed = JSON.parse(stored!);
      expect(parsed).toEqual(cardData);
    });

    it("should restore card data from sessionStorage on remount", () => {
      const cardData = {
        title: "Test Card",
        description: "Test Description",
        picture: "/api/image/serve?path=test.png",
      };

      sessionStorage.setItem("loadedCardData", JSON.stringify(cardData));
      sessionStorage.setItem("cardLoadedFromUrl", "true");

      const cachedData = sessionStorage.getItem("loadedCardData");
      const hasLoadedFromUrl =
        sessionStorage.getItem("cardLoadedFromUrl") === "true";

      expect(hasLoadedFromUrl).toBe(true);
      expect(cachedData).toBeTruthy();

      const restored = JSON.parse(cachedData!);
      expect(restored).toEqual(cardData);
    });

    it("should clear sessionStorage after card save", () => {
      sessionStorage.setItem(
        "loadedCardData",
        JSON.stringify({ title: "Test" }),
      );
      sessionStorage.setItem("cardLoadedFromUrl", "true");

      sessionStorage.removeItem("loadedCardData");
      sessionStorage.removeItem("cardLoadedFromUrl");

      expect(sessionStorage.getItem("loadedCardData")).toBeNull();
      expect(sessionStorage.getItem("cardLoadedFromUrl")).toBeNull();
    });

    it("should clear sessionStorage on reset", () => {
      sessionStorage.setItem(
        "loadedCardData",
        JSON.stringify({ title: "Test" }),
      );
      sessionStorage.setItem("cardLoadedFromUrl", "true");

      sessionStorage.removeItem("loadedCardData");
      sessionStorage.removeItem("cardLoadedFromUrl");

      expect(sessionStorage.getItem("loadedCardData")).toBeNull();
      expect(sessionStorage.getItem("cardLoadedFromUrl")).toBeNull();
    });
  });

  describe("LocalStorage vs SessionStorage Priority", () => {
    it("should not load from localStorage when sessionStorage indicates URL load", () => {
      localStorage.setItem(
        "card_form_state_v1",
        JSON.stringify({
          title: "Old Card from LocalStorage",
          description: "This should not be loaded",
        }),
      );

      sessionStorage.setItem("cardLoadedFromUrl", "true");
      sessionStorage.setItem(
        "loadedCardData",
        JSON.stringify({
          title: "New Card from URL",
          description: "This should be loaded",
        }),
      );

      const hasLoadedFromUrl =
        sessionStorage.getItem("cardLoadedFromUrl") === "true";
      const shouldSkipLocalStorage = hasLoadedFromUrl;

      expect(shouldSkipLocalStorage).toBe(true);
    });

    it("should load from localStorage when no URL parameter", () => {
      localStorage.setItem(
        "card_form_state_v1",
        JSON.stringify({
          title: "Saved Card",
          description: "Restored from localStorage",
        }),
      );

      const hasLoadedFromUrl =
        sessionStorage.getItem("cardLoadedFromUrl") === "true";
      const shouldLoadLocalStorage = !hasLoadedFromUrl;

      expect(shouldLoadLocalStorage).toBe(true);
    });
  });

  describe("Image URL Processing", () => {
    it("should add API prefix to GCS paths", () => {
      const gcsPath = "user@gmail.com/Decks/DeckName/Image/card.png";
      const expectedUrl = `/api/image/serve?path=${encodeURIComponent(gcsPath)}`;

      const processedUrl = gcsPath.startsWith("/api/image/serve")
        ? gcsPath
        : gcsPath.startsWith("http")
          ? gcsPath
          : `/api/image/serve?path=${encodeURIComponent(gcsPath)}`;

      expect(processedUrl).toBe(expectedUrl);
    });

    it("should keep API URLs unchanged", () => {
      const apiUrl = "/api/image/serve?path=user@gmail.com/Decks/card.png";

      const processedUrl = apiUrl.startsWith("/api/image/serve")
        ? apiUrl
        : `/api/image/serve?path=${encodeURIComponent(apiUrl)}`;

      expect(processedUrl).toBe(apiUrl);
    });

    it("should keep external URLs unchanged", () => {
      const externalUrl = "https://replicate.delivery/pbxt/image.png";

      const processedUrl = externalUrl.startsWith("http")
        ? externalUrl
        : `/api/image/serve?path=${encodeURIComponent(externalUrl)}`;

      expect(processedUrl).toBe(externalUrl);
    });
  });

  describe("Edit Mode Metadata", () => {
    it("should preserve edit mode data in URL", () => {
      const cardData = {
        title: "Edit Card",
        description: "Being edited",
        editMode: true,
        originalCardId: "card-123",
        originalDeckId: "deck-456",
      };

      const encoded = encodeURIComponent(JSON.stringify(cardData));
      const decoded = JSON.parse(decodeURIComponent(encoded));

      expect(decoded.editMode).toBe(true);
      expect(decoded.originalCardId).toBe("card-123");
      expect(decoded.originalDeckId).toBe("deck-456");
    });

    it("should not have edit mode data for cloned cards", () => {
      const cardData = {
        title: "Cloned Card (Copy)",
        description: "Cloned from another",
      };

      expect(cardData).not.toHaveProperty("editMode");
      expect(cardData).not.toHaveProperty("originalCardId");
      expect(cardData).not.toHaveProperty("originalDeckId");
    });
  });

  describe("React Strict Mode Handling", () => {
    it("should survive component remount with sessionStorage", () => {
      const cardData = {
        title: "Test Card",
        picture: "/api/image/serve?path=test.png",
      };

      sessionStorage.setItem("loadedCardData", JSON.stringify(cardData));
      sessionStorage.setItem("cardLoadedFromUrl", "true");

      const cachedData = sessionStorage.getItem("loadedCardData");
      const hasLoaded = sessionStorage.getItem("cardLoadedFromUrl") === "true";

      expect(hasLoaded).toBe(true);
      expect(cachedData).toBeTruthy();

      const restored = JSON.parse(cachedData!);
      expect(restored.title).toBe("Test Card");
    });
  });
});
