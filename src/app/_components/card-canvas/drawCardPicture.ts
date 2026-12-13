import type { LoadedImage } from "./useImage";
import type { HitRegion } from "./useCanvasDragAndDrop";

type PictureArea = { x: number; y: number; w: number; h: number };

/**
 * Draws the card's background picture, cover-fit and clipped to a rounded rect inside
 * `baseArea` (scaled by `pictureScale`), offset/zoomed by the picture's own adjustments.
 * Returns the region's hit box, or null if there's no picture to draw.
 */
export function drawCardPicture(
  ctx: CanvasRenderingContext2D,
  picture: LoadedImage | null,
  baseArea: PictureArea,
  pictureScale: number,
  pictureZoom: number,
  pictureX: number,
  pictureY: number,
): HitRegion | null {
  if (!picture || !picture.width || !picture.height) return null;

  const area = {
    x: baseArea.x,
    y: baseArea.y,
    w: baseArea.w * pictureScale,
    h: baseArea.h * pictureScale,
  };

  // Compute cover fit inside area
  const scaleX = area.w / picture.width;
  const scaleY = area.h / picture.height;
  const cover = Math.max(scaleX, scaleY) * pictureZoom;
  const dw = picture.width * cover;
  const dh = picture.height * cover;
  const dx = area.x - dw / 2 + (pictureX * (dw - area.w)) / 2;
  const dy = area.y - dh / 2 + (pictureY * (dh - area.h)) / 2;

  ctx.save();
  ctx.beginPath();
  // Rounded corners clip approximated to 30px (native high resolution)
  const rx = 30 * pictureScale;
  const ry = 30 * pictureScale;
  const ax = area.x - area.w / 2;
  const ay = area.y - area.h / 2;
  const aw = area.w;
  const ah = area.h;
  ctx.moveTo(ax + rx, ay);
  ctx.lineTo(ax + aw - rx, ay);
  ctx.quadraticCurveTo(ax + aw, ay, ax + aw, ay + ry);
  ctx.lineTo(ax + aw, ay + ah - ry);
  ctx.quadraticCurveTo(ax + aw, ay + ah, ax + aw - rx, ay + ah);
  ctx.lineTo(ax + rx, ay + ah);
  ctx.quadraticCurveTo(ax, ay + ah, ax, ay + ah - ry);
  ctx.lineTo(ax, ay + ry);
  ctx.quadraticCurveTo(ax, ay, ax + rx, ay);
  ctx.closePath();
  ctx.clip();
  ctx.drawImage(picture, dx, dy, dw, dh);
  ctx.restore();

  return {
    kind: "picture",
    x: ax,
    y: ay,
    w: aw,
    h: ah,
    centerX: area.x,
    centerY: area.y,
  };
}
