import type { RefObject } from "react";
import type { CustomElement } from "@/types/card";
import { recolorImageHSV } from "./colorRecolor";
import {
  drawFormattedText,
  parseFormattedTextWithMetadata,
} from "./textRendering";
import type { HitRegion } from "./useCanvasDragAndDrop";

/**
 * Draws every custom element (free text labels and image tokens) placed on the card.
 * Text elements draw synchronously and return a hit box; image elements load and draw
 * asynchronously (their hit-testing instead relies on `elementImageSizesRef`, cached here
 * once each image's natural size is known).
 */
export function drawCustomElements(
  ctx: CanvasRenderingContext2D,
  elements: CustomElement[],
  elementImageSizesRef: RefObject<Map<string, { w: number; h: number }>>,
): HitRegion[] {
  const hitRegions: HitRegion[] = [];

  for (const el of elements) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, el.opacity ?? 1));

    if (el.type === "text" && el.text) {
      ctx.fillStyle = el.color ?? "#000000";
      const fontSize = Math.max(6, Math.min(300, el.fontSize ?? 64));
      const textAlign = el.textAlign ?? "left";

      // Note: Custom elements don't have their own formatting metadata yet
      drawFormattedText(
        ctx,
        el.text,
        el.x,
        el.y,
        fontSize,
        el.color ?? "#000000",
        "myText",
        textAlign,
        [],
      );

      const segments = parseFormattedTextWithMetadata(el.text, []);
      let textWidth = 0;
      for (const seg of segments) {
        const weight = seg.bold || el.bold ? "bold " : "";
        const style = seg.italic ? "italic " : "";
        ctx.font = `${style}${weight}${fontSize}pt myText`;
        textWidth += ctx.measureText(seg.text).width;
      }
      const textHeight = fontSize * 1.2;
      if (textWidth > 0 && textHeight > 0) {
        let hitX = el.x;
        if (textAlign === "center") {
          hitX = el.x - textWidth / 2;
        } else if (textAlign === "right") {
          hitX = el.x - textWidth;
        }
        hitRegions.push({
          kind: "custom-text",
          id: el.id,
          x: hitX,
          y: el.y,
          w: textWidth,
          h: textHeight,
        });
      }
    } else if (el.type === "image" && el.src) {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        // Cache natural size for accurate hit-testing
        try {
          if (img.width && img.height) {
            elementImageSizesRef.current.set(el.src!, {
              w: img.width,
              h: img.height,
            });
          }
        } catch {}
        ctx.save();
        ctx.translate(el.x, el.y);
        const s = el.scale ?? 1.2;
        ctx.scale(s, s);

        if (
          (el.hueShift && el.hueShift !== 0) ||
          (el.saturationScale && el.saturationScale !== 1)
        ) {
          const tempCanvas = document.createElement("canvas");
          tempCanvas.width = img.width;
          tempCanvas.height = img.height;
          const tempCtx = tempCanvas.getContext("2d")!;
          tempCtx.drawImage(img, 0, 0);

          recolorImageHSV(tempCtx, el.hueShift ?? 0, el.saturationScale ?? 1);
          ctx.drawImage(tempCanvas, 0, 0);
        } else {
          ctx.drawImage(img, 0, 0);
        }
        if (el.overlayText && el.overlayText.length > 0) {
          const iw = img.width;
          const ih = img.height;
          const size = Math.max(6, Math.min(300, el.overlaySize ?? 48));
          // Use alphabetic baseline and text metrics to better center vertically
          ctx.textAlign = "center";
          ctx.textBaseline = "alphabetic";
          ctx.font = `${el.overlayBold ? "bold " : ""}${size}pt myTitle`;
          ctx.fillStyle = el.overlayColor ?? "#000000";
          const m = ctx.measureText(el.overlayText);
          const ascent = m.actualBoundingBoxAscent ?? size * 0.7;
          const descent = m.actualBoundingBoxDescent ?? size * 0.3;
          const cx = iw / 2;
          const cy = ih / 2;
          const baselineY = cy + (ascent - descent) / 2;
          if (el.overlayBold) {
            // Synthesize thicker bold if font doesn't support
            const offsets = [
              [0, 0],
              [0.6, 0],
              [-0.6, 0],
              [0, 0.6],
              [0, -0.6],
            ] as const;
            for (const [dx, dy] of offsets)
              ctx.fillText(el.overlayText, cx + dx, baselineY + dy);
          } else {
            ctx.fillText(el.overlayText, cx, baselineY);
          }
        }
        ctx.restore();
      };
      img.src = el.src;
    }
    ctx.restore();
  }

  return hitRegions;
}
