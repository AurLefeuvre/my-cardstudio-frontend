import { describe, it, expect, vi } from "vitest";

// decks.ts transitively imports firebaseAdmin.ts, which imports `server-only` — that
// package throws as soon as it detects a browser-like (jsdom) global, which the test
// environment provides. Stub it out since none of the Firestore-backed code is exercised here.
vi.mock("server-only", () => ({}));

import { findEnrichedCardData, mergeTemporaryDeckMetadata } from "@/lib/decks";

describe("findEnrichedCardData", () => {
  it("returns undefined when there is no deck metadata", () => {
    expect(findEnrichedCardData(undefined, "My Card")).toBeUndefined();
  });

  it("returns undefined when the deck is not the temporary deck", () => {
    expect(
      findEnrichedCardData(
        {
          deck_id: "deck-1",
          card_metadata: [{ card_id: "c1", title: "My Card" } as never],
        },
        "My Card",
      ),
    ).toBeUndefined();
  });

  it("returns undefined when the temporary deck has no card_metadata", () => {
    expect(
      findEnrichedCardData({ deck_id: "temporary-deck" }, "My Card"),
    ).toBeUndefined();
  });

  it("finds the card flagged as the temporary card regardless of title", () => {
    const card = {
      card_id: "temporary-card",
      title: "Different Title",
    } as never;
    const result = findEnrichedCardData(
      { deck_id: "temporary-deck", card_metadata: [card] },
      "My Card",
    );
    expect(result).toBe(card);
  });

  it("falls back to matching by title when no card is flagged as temporary", () => {
    const card = { card_id: "c1", title: "My Card" } as never;
    const result = findEnrichedCardData(
      { deck_id: "temporary-deck", card_metadata: [card] },
      "My Card",
    );
    expect(result).toBe(card);
  });

  it("returns undefined when neither the temporary flag nor the title match", () => {
    const card = { card_id: "c1", title: "Other Card" } as never;
    expect(
      findEnrichedCardData(
        { deck_id: "temporary-deck", card_metadata: [card] },
        "My Card",
      ),
    ).toBeUndefined();
  });
});

describe("mergeTemporaryDeckMetadata", () => {
  it("does nothing when there is no deck metadata", () => {
    const updateData: Record<string, unknown> = { existing: true };
    mergeTemporaryDeckMetadata(updateData, undefined);
    expect(updateData).toEqual({ existing: true });
  });

  it("does nothing when the deck is not the temporary deck", () => {
    const updateData: Record<string, unknown> = {};
    mergeTemporaryDeckMetadata(updateData, {
      deck_id: "deck-1",
      rules: ["r1"] as never,
    });
    expect(updateData).toEqual({});
  });

  it("copies rules, mechanics and design_philosophy when present", () => {
    const updateData: Record<string, unknown> = {};
    mergeTemporaryDeckMetadata(updateData, {
      deck_id: "temporary-deck",
      rules: ["r1"] as never,
      mechanics: ["m1"] as never,
      design_philosophy: "epic",
    });
    expect(updateData).toEqual({
      rules: ["r1"],
      mechanics: ["m1"],
      design_philosophy: "epic",
    });
  });

  it("copies an empty-string design_philosophy (explicit clear), but not an empty-string description", () => {
    const updateData: Record<string, unknown> = {};
    mergeTemporaryDeckMetadata(updateData, {
      deck_id: "temporary-deck",
      design_philosophy: "",
      description: "",
    });
    expect(updateData).toEqual({ design_philosophy: "" });
  });

  it('ignores the placeholder name "Temporary Deck"', () => {
    const updateData: Record<string, unknown> = {};
    mergeTemporaryDeckMetadata(updateData, {
      deck_id: "temporary-deck",
      name: "Temporary Deck",
    });
    expect(updateData).toEqual({});
  });

  it("copies a real deck name and description", () => {
    const updateData: Record<string, unknown> = {};
    mergeTemporaryDeckMetadata(updateData, {
      deck_id: "temporary-deck",
      name: "My Deck",
      description: "desc",
    });
    expect(updateData).toEqual({ name: "My Deck", description: "desc" });
  });
});
