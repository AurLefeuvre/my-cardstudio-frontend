import type { CustomElement } from "@/types/card";

const CANVAS_BOUNDS = {
  minX: 10, // Small margin from left edge
  maxX: 1390, // Small margin from right edge
  minY: 20, // Minimal margin from top
  maxY: 2130, // Minimal margin from bottom
};

export function clampToCanvasBounds(element: CustomElement): CustomElement {
  let elementWidth = 100;
  let elementHeight = 50;

  if (element.type === "image" && element.scale) {
    // Matches the natural image size used for hit-testing/resize in useCanvasDragAndDrop.ts
    elementWidth = 64 * element.scale;
    elementHeight = 64 * element.scale;
  } else if (element.type === "text" && element.fontSize) {
    elementWidth = (element.text?.length || 5) * element.fontSize * 0.6;
    elementHeight = element.fontSize * 1.2;
  }

  const clampedX = Math.max(
    CANVAS_BOUNDS.minX,
    Math.min(element.x, CANVAS_BOUNDS.maxX - elementWidth),
  );
  const clampedY = Math.max(
    CANVAS_BOUNDS.minY,
    Math.min(element.y, CANVAS_BOUNDS.maxY - elementHeight),
  );

  return { ...element, x: clampedX, y: clampedY };
}
