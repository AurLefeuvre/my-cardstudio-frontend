import type { WordFormatting } from "@/types/card";
import {
  drawFormattedText,
  drawWrappedText,
  parseFormattedTextWithMetadata,
} from "./textRendering";
import type { HitRegion } from "./useCanvasDragAndDrop";

function measureSegmentsWidth(
  ctx: CanvasRenderingContext2D,
  segments: Array<{ text: string; bold?: boolean; italic?: boolean }>,
  size: number,
): number {
  let width = 0;
  for (const seg of segments) {
    const weight = seg.bold ? "bold " : "";
    const style = seg.italic ? "italic " : "";
    ctx.font = `${style}${weight}${size}pt myTitle`;
    width += ctx.measureText(seg.text).width;
  }
  return width;
}

/**
 * Draws the title or card family: centered text whose font size shrinks until it fits
 * `maxWidth`. Both fields share this exact layout, just with different text/position.
 */
export function drawAdaptiveCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  formatting: WordFormatting[] | undefined,
  fontSize: number,
  color: string,
  centerX: number,
  centerY: number,
  maxWidth: number,
  hitKind: "title" | "type",
): HitRegion {
  ctx.fillStyle = color;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  const segments = parseFormattedTextWithMetadata(text, formatting);
  let size = fontSize;
  let measuredWidth = measureSegmentsWidth(ctx, segments, size);
  while (measuredWidth > maxWidth && size > 12) {
    size -= 2;
    measuredWidth = measureSegmentsWidth(ctx, segments, size);
  }

  drawFormattedText(
    ctx,
    text,
    centerX,
    centerY - size * 0.6,
    size,
    color,
    "myTitle",
    "center",
    formatting,
  );

  const height = size * 1.2;
  return {
    kind: hitKind,
    x: centerX - measuredWidth / 2,
    y: centerY - height / 2,
    w: measuredWidth,
    h: height,
    centerX,
    centerY,
  };
}

/** Draws the (multi-line, wrapping) description text. Returns its hit box, or null if there's no description. */
export function drawCardDescription(
  ctx: CanvasRenderingContext2D,
  description: string | undefined,
  formatting: WordFormatting[] | undefined,
  fontSize: number,
  color: string,
  centerX: number,
  centerY: number,
  maxWidth: number,
  maxHeight: number,
): HitRegion | null {
  if (!description) return null;

  ctx.fillStyle = color;
  drawWrappedText(
    ctx,
    description,
    centerX,
    centerY,
    maxWidth,
    maxHeight,
    fontSize,
    "myText",
    1,
    formatting,
  );

  return {
    kind: "description",
    x: centerX - maxWidth / 2,
    y: centerY - maxHeight / 2,
    w: maxWidth,
    h: maxHeight,
    centerX,
    centerY,
  };
}
