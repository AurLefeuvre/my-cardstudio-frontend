import { describe, it, expect } from "vitest";
import {
  cleanFormattingMetadata,
  getWordInfoFromSelection,
} from "@/app/_components/card-form/useWordFormatting";
import type { WordFormatting } from "@/types/card";

describe("cleanFormattingMetadata", () => {
  it("returns an empty array when there is no formatting to clean", () => {
    expect(cleanFormattingMetadata("hello world", undefined)).toEqual([]);
    expect(cleanFormattingMetadata("hello world", [])).toEqual([]);
  });

  it("keeps entries whose word still matches the text at that index", () => {
    const formatting: WordFormatting[] = [
      { wordIndex: 1, text: "world", bold: true },
    ];
    expect(cleanFormattingMetadata("hello world", formatting)).toEqual(
      formatting,
    );
  });

  it("drops entries whose word no longer matches (edited in place)", () => {
    const formatting: WordFormatting[] = [
      { wordIndex: 1, text: "world", bold: true },
    ];
    expect(cleanFormattingMetadata("hello planet", formatting)).toEqual([]);
  });

  it("drops entries whose index is now out of range (a preceding word was deleted)", () => {
    const formatting: WordFormatting[] = [
      { wordIndex: 2, text: "today", bold: true },
    ];
    expect(cleanFormattingMetadata("hello today", formatting)).toEqual([]);
  });

  it("collapses repeated whitespace the same way the renderer does before indexing", () => {
    const formatting: WordFormatting[] = [
      { wordIndex: 1, text: "world", italic: true },
    ];
    expect(cleanFormattingMetadata("hello    world", formatting)).toEqual(
      formatting,
    );
  });
});

describe("getWordInfoFromSelection", () => {
  it("returns -1 / empty text when the selection is collapsed outside any word", () => {
    const result = getWordInfoFromSelection("hello world", 5, 6); // the space between words
    expect(result.wordIndex).toBe(-1);
    expect(result.text).toBe("");
  });

  it("finds the single word a cursor selection sits inside", () => {
    const result = getWordInfoFromSelection("hello world", 1, 3); // inside "hello"
    expect(result).toEqual({ wordIndex: 0, text: "hello" });
  });

  it("finds a word at the start of the text", () => {
    const result = getWordInfoFromSelection("hello world", 0, 1);
    expect(result).toEqual({ wordIndex: 0, text: "hello" });
  });

  it("finds a word at the end of the text", () => {
    const result = getWordInfoFromSelection("hello world", 9, 11);
    expect(result).toEqual({ wordIndex: 1, text: "world" });
  });

  it("joins multiple words spanned by a range selection", () => {
    const result = getWordInfoFromSelection("hello world today", 2, 13); // spans all 3 words
    expect(result).toEqual({ wordIndex: 0, text: "hello world today" });
  });

  it("handles repeated whitespace between words without drifting the character offsets", () => {
    const result = getWordInfoFromSelection("hello    world", 10, 11); // inside "world", after the extra spaces
    expect(result).toEqual({ wordIndex: 1, text: "world" });
  });
});
