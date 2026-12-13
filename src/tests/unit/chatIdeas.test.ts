import { describe, it, expect, afterEach, vi } from "vitest";
import {
  chatIntroMessages,
  cardIdeas,
  cardIdeaMessages,
  errorMessages,
  getRandomIntroMessage,
  getRandomCardIdeaMessage,
  getRandomErrorMessage,
  getRandomStarterIdeas,
} from "@/lib/chatIdeas";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("getRandomIntroMessage", () => {
  it("defaults to french", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    expect(getRandomIntroMessage()).toBe(chatIntroMessages.fr[0]);
  });

  it("picks from the english list when asked", () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    expect(getRandomIntroMessage("en")).toBe(chatIntroMessages.en[0]);
  });

  it("picks the last message when random is just under 1", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.999999);
    const lastIndex = chatIntroMessages.fr.length - 1;
    expect(getRandomIntroMessage("fr")).toBe(chatIntroMessages.fr[lastIndex]);
  });
});

describe("getRandomCardIdeaMessage", () => {
  it("returns a message from the requested language list", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const result = getRandomCardIdeaMessage("en");
    expect(cardIdeaMessages.en).toContain(result);
  });
});

describe("getRandomErrorMessage", () => {
  it("returns a message from the requested language list", () => {
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    const result = getRandomErrorMessage("fr");
    expect(errorMessages.fr).toContain(result);
  });
});

/**
 * getRandomStarterIdeas re-rolls internally until it finds non-duplicate items, so a
 * constant-value Math.random mock would spin forever. This cycles through widely spaced
 * values so every retry lands on a different array index, guaranteeing termination.
 */
function cyclicRandom(values: number[]) {
  let i = 0;
  return () => values[i++ % values.length];
}

describe("getRandomStarterIdeas", () => {
  it("returns 2 ideas + 1 image when the variant roll is below 0.5", () => {
    vi.spyOn(Math, "random").mockImplementation(
      cyclicRandom([0.1, 0.3, 0.5, 0.7, 0.9]),
    );

    const result = getRandomStarterIdeas("fr");

    expect(result).toHaveLength(3);
    expect(result[0].type).toBe("idea");
    expect(result[1].type).toBe("idea");
    expect(result[2].type).toBe("image");
  });

  it("returns 1 idea + 2 images when the variant roll is 0.5 or above", () => {
    vi.spyOn(Math, "random").mockImplementation(
      cyclicRandom([0.6, 0.1, 0.3, 0.5, 0.7, 0.9]),
    );

    const result = getRandomStarterIdeas("en");

    expect(result).toHaveLength(3);
    expect(result[0].type).toBe("idea");
    expect(result[1].type).toBe("image");
    expect(result[2].type).toBe("image");
  });

  it("never returns two duplicate ideas in the twoIdeasOneImage variant", () => {
    vi.spyOn(Math, "random").mockImplementation(
      cyclicRandom([0.1, 0.15, 0.35, 0.55, 0.75, 0.95]),
    );
    const result = getRandomStarterIdeas("fr");
    const ideaTexts = result
      .filter((b) => b.type === "idea")
      .map((b) => b.text);
    expect(new Set(ideaTexts).size).toBe(ideaTexts.length);
  });

  it("never returns two duplicate images in the oneIdeaTwoImages variant", () => {
    vi.spyOn(Math, "random").mockImplementation(
      cyclicRandom([0.9, 0.15, 0.35, 0.55, 0.75, 0.95]),
    );
    const result = getRandomStarterIdeas("fr");
    const imagePrompts = result
      .filter((b) => b.type === "image")
      .map((b) => b.text);
    expect(new Set(imagePrompts).size).toBe(imagePrompts.length);
  });

  it("only draws from the requested language", () => {
    vi.spyOn(Math, "random").mockImplementation(
      cyclicRandom([0.1, 0.15, 0.35, 0.55, 0.75, 0.95]),
    );
    const result = getRandomStarterIdeas("en");
    const ideaTexts = result
      .filter((b) => b.type === "idea")
      .map((b) => b.text);
    for (const text of ideaTexts) {
      expect(cardIdeas.en).toContain(text);
      expect(cardIdeas.fr).not.toContain(text);
    }
  });
});
