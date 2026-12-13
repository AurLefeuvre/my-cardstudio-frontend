import { describe, it, expect } from "vitest";
import sharp from "sharp";
import { resizeBase64Image } from "@/lib/imageServerUtils";

async function makeBase64Png(width: number, height: number): Promise<string> {
  const buffer = await sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 200, g: 50, b: 50 },
    },
  })
    .png()
    .toBuffer();
  return buffer.toString("base64");
}

describe("resizeBase64Image", () => {
  it("downscales an oversized image to fit within maxSize and outputs webp", async () => {
    const base64 = await makeBase64Png(1000, 500);
    const result = await resizeBase64Image(base64, 100);

    const metadata = await sharp(Buffer.from(result, "base64")).metadata();
    expect(metadata.format).toBe("webp");
    expect(metadata.width).toBe(100);
    expect(metadata.height).toBe(50);
  });

  it("does not upscale an image already smaller than maxSize", async () => {
    const base64 = await makeBase64Png(50, 40);
    const result = await resizeBase64Image(base64, 768);

    const metadata = await sharp(Buffer.from(result, "base64")).metadata();
    expect(metadata.width).toBe(50);
    expect(metadata.height).toBe(40);
  });

  it("accepts a data URL prefix and strips it before decoding", async () => {
    const base64 = await makeBase64Png(20, 20);
    const result = await resizeBase64Image(
      `data:image/png;base64,${base64}`,
      768,
    );

    const metadata = await sharp(Buffer.from(result, "base64")).metadata();
    expect(metadata.format).toBe("webp");
    expect(metadata.width).toBe(20);
  });

  it("falls back to returning the (stripped) input unchanged on invalid image data", async () => {
    const result = await resizeBase64Image(
      "data:image/png;base64,not-a-real-image",
      768,
    );
    expect(result).toBe("not-a-real-image");
  });
});
