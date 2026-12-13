import { describe, it, expect } from "vitest";
import { parseFormattedTextWithMetadata } from "@/app/_components/card-canvas/textRendering";
import type { WordFormatting } from "@/types/card";

describe("parseFormattedTextWithMetadata", () => {
  it("returns a single unformatted segment for empty/null/undefined text", () => {
    expect(parseFormattedTextWithMetadata("")).toEqual([
      { text: "", bold: false, italic: false },
    ]);
    expect(parseFormattedTextWithMetadata(null as unknown as string)).toEqual([
      { text: "", bold: false, italic: false },
    ]);
    expect(
      parseFormattedTextWithMetadata(undefined as unknown as string),
    ).toEqual([{ text: "", bold: false, italic: false }]);
  });

  it("returns a single unformatted segment when there is no formatting metadata", () => {
    expect(parseFormattedTextWithMetadata("hello world")).toEqual([
      { text: "hello world", bold: false, italic: false },
    ]);
  });

  it("applies bold/italic/color only to the word matching both index and text", () => {
    const formatting: WordFormatting[] = [
      {
        wordIndex: 1,
        text: "world",
        bold: true,
        italic: true,
        color: "#ff0000",
      },
    ];
    const segments = parseFormattedTextWithMetadata(
      "hello world today",
      formatting,
    );

    expect(segments).toEqual([
      { text: "hello ", bold: false, italic: false },
      { text: "world ", bold: true, italic: true, color: "#ff0000" },
      { text: "today", bold: false, italic: false },
    ]);
  });

  it("does not apply formatting when the index matches but the word text does not (stale metadata)", () => {
    const formatting: WordFormatting[] = [
      { wordIndex: 0, text: "goodbye", bold: true },
    ];
    const segments = parseFormattedTextWithMetadata("hello world", formatting);

    expect(segments[0]).toEqual({ text: "hello ", bold: false, italic: false });
  });

  it("offsets word indices using wordOffset, for text split across lines", () => {
    const formatting: WordFormatting[] = [
      { wordIndex: 5, text: "today", bold: true },
    ];
    const segments = parseFormattedTextWithMetadata(
      "today only",
      formatting,
      5,
    );

    expect(segments[0]).toEqual({
      text: "today ",
      bold: true,
      italic: false,
      color: undefined,
    });
  });

  it("collapses repeated whitespace between words once metadata is present", () => {
    // An empty/absent metadata array short-circuits to the raw text (see the test above);
    // the word-splitting path (and its whitespace collapsing) only runs once there is metadata to apply.
    const formatting: WordFormatting[] = [
      { wordIndex: 99, text: "unused", bold: true },
    ];
    const segments = parseFormattedTextWithMetadata(
      "hello   world",
      formatting,
    );
    expect(segments.map((s) => s.text).join("")).toBe("hello world");
  });
});
