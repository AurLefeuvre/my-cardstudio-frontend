import { describe, it, expect } from "vitest";
import { recolorImageHSV } from "@/app/_components/card-canvas/colorRecolor";

/**
 * recolorImageHSV only touches ctx.canvas / getImageData / putImageData, so a
 * minimal fake context is enough to exercise it without a real <canvas>.
 */
function makeFakeContext(pixels: number[]) {
  const data = Uint8ClampedArray.from(pixels);
  let putData: Uint8ClampedArray | null = null;

  const ctx = {
    canvas: { width: data.length / 4, height: 1 },
    getImageData: () => ({ data, width: data.length / 4, height: 1 }),
    putImageData: (imageData: { data: Uint8ClampedArray }) => {
      putData = imageData.data;
    },
  } as unknown as CanvasRenderingContext2D;

  return { ctx, getPutData: () => putData };
}

describe("recolorImageHSV", () => {
  it("leaves fully transparent pixels untouched", () => {
    const { ctx, getPutData } = makeFakeContext([10, 20, 30, 0]);
    recolorImageHSV(ctx, 90, 1);
    expect(Array.from(getPutData()!)).toEqual([10, 20, 30, 0]);
  });

  it("preserves the original alpha channel for opaque pixels", () => {
    const { ctx, getPutData } = makeFakeContext([255, 0, 0, 200]);
    recolorImageHSV(ctx, 0, 1);
    expect(getPutData()![3]).toBe(200);
  });

  it("recoloring red by a 0 hue shift and scale 1 leaves it unchanged", () => {
    const { ctx, getPutData } = makeFakeContext([255, 0, 0, 255]);
    recolorImageHSV(ctx, 0, 1);
    const [r, g, b, a] = Array.from(getPutData()!);
    expect([r, g, b, a]).toEqual([255, 0, 0, 255]);
  });

  it("shifting pure red by 120deg turns it green", () => {
    const { ctx, getPutData } = makeFakeContext([255, 0, 0, 255]);
    recolorImageHSV(ctx, 120, 1);
    const [r, g, b] = Array.from(getPutData()!);
    expect(r).toBeLessThan(10);
    expect(g).toBeGreaterThan(245);
    expect(b).toBeLessThan(10);
  });

  it("clamps saturation at 1 once satScale pushes it past the max, instead of growing further", () => {
    const { ctx: ctxA, getPutData: getPutDataA } = makeFakeContext([
      200, 100, 100, 255,
    ]);
    recolorImageHSV(ctxA, 0, 10);

    // Both scales push saturation well past 1, so both should clamp to the exact same result.
    const { ctx: ctxB, getPutData: getPutDataB } = makeFakeContext([
      200, 100, 100, 255,
    ]);
    recolorImageHSV(ctxB, 0, 100);

    expect(Array.from(getPutDataA()!)).toEqual(Array.from(getPutDataB()!));
  });

  it("wraps hue shifts past 360 degrees", () => {
    const { ctx: ctxA, getPutData: getPutDataA } = makeFakeContext([
      255, 0, 0, 255,
    ]);
    recolorImageHSV(ctxA, 480, 1); // 480 % 360 === 120

    const { ctx: ctxB, getPutData: getPutDataB } = makeFakeContext([
      255, 0, 0, 255,
    ]);
    recolorImageHSV(ctxB, 120, 1);

    expect(Array.from(getPutDataA()!)).toEqual(Array.from(getPutDataB()!));
  });
});
