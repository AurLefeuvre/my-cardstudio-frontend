/**
 * Server-side image utilities using sharp
 * These utilities work only on the server (Node.js environment)
 */

import sharp from "sharp";

/** Resizes a base64 image using sharp (server-side only). */
export async function resizeBase64Image(
  base64Image: string,
  maxSize: number = 768,
): Promise<string> {
  try {
    const base64Data = base64Image.includes(",")
      ? base64Image.split(",")[1]
      : base64Image;

    const imageBuffer = Buffer.from(base64Data, "base64");

    const metadata = await sharp(imageBuffer).metadata();
    const { width = 1, height = 1 } = metadata;

    const maxDimension = Math.max(width, height);
    const scale = maxDimension > maxSize ? maxSize / maxDimension : 1;
    const newWidth = Math.round(width * scale);
    const newHeight = Math.round(height * scale);

    const resizedBuffer = await sharp(imageBuffer)
      .resize(newWidth, newHeight, {
        fit: "inside",
        withoutEnlargement: true,
        kernel: sharp.kernel.lanczos3, // high-quality resampling filter
      })
      .webp({ quality: 80 }) // WebP: better compression than JPEG (30-60 KB target)
      .toBuffer();

    return resizedBuffer.toString("base64");
  } catch (error) {
    console.error("Error resizing image:", error);
    return base64Image.includes(",") ? base64Image.split(",")[1] : base64Image;
  }
}
