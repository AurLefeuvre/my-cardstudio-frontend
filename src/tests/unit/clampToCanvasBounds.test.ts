import { describe, it, expect } from "vitest";
import { clampToCanvasBounds } from "@/app/_components/card-canvas/clampToCanvasBounds";
import type { CustomElement } from "@/types/card";

const baseText: CustomElement = {
  id: "1",
  type: "text",
  x: 100,
  y: 100,
  text: "hello",
  fontSize: 20,
};

const baseImage: CustomElement = {
  id: "2",
  type: "image",
  x: 100,
  y: 100,
  src: "/card-resources/elements/Tokens/token1.png",
  scale: 1,
};

describe("clampToCanvasBounds", () => {
  it("leaves an element untouched when already within bounds", () => {
    const result = clampToCanvasBounds(baseText);
    expect(result.x).toBe(100);
    expect(result.y).toBe(100);
  });

  it("clamps a text element that overflows the left/top edge", () => {
    const result = clampToCanvasBounds({ ...baseText, x: -50, y: -50 });
    expect(result.x).toBe(10);
    expect(result.y).toBe(20);
  });

  it("clamps a text element that overflows the right/bottom edge based on its measured size", () => {
    const result = clampToCanvasBounds({
      ...baseText,
      x: 100000,
      y: 100000,
      text: "hello",
      fontSize: 20,
    });
    const expectedWidth = "hello".length * 20 * 0.6;
    const expectedHeight = 20 * 1.2;
    expect(result.x).toBe(1390 - expectedWidth);
    expect(result.y).toBe(2130 - expectedHeight);
  });

  it("falls back to a 5-character width estimate when text is empty", () => {
    const result = clampToCanvasBounds({ ...baseText, text: "", x: 100000 });
    const expectedWidth = 5 * 20 * 0.6;
    expect(result.x).toBe(1390 - expectedWidth);
  });

  it("uses the scaled 64px square for image elements", () => {
    const result = clampToCanvasBounds({
      ...baseImage,
      scale: 2,
      x: 100000,
      y: 100000,
    });
    expect(result.x).toBe(1390 - 128);
    expect(result.y).toBe(2130 - 128);
  });

  it("falls back to the default 100x50 box when an image has no scale", () => {
    const result = clampToCanvasBounds({
      ...baseImage,
      scale: undefined,
      x: 100000,
      y: 100000,
    });
    expect(result.x).toBe(1390 - 100);
    expect(result.y).toBe(2130 - 50);
  });

  it("preserves every other field on the element", () => {
    const result = clampToCanvasBounds(baseImage);
    expect(result).toMatchObject({
      id: "2",
      type: "image",
      src: baseImage.src,
      scale: 1,
    });
  });
});
