import { useEffect, type RefObject } from "react";
import type { CardFormData } from "@/types/card";
import { clampToCanvasBounds } from "./clampToCanvasBounds";

export type HitRegion = {
  kind: "title" | "type" | "description" | "custom-text" | "picture";
  id?: string;
  x: number;
  y: number;
  w: number;
  h: number;
  centerX?: number;
  centerY?: number;
};

export type Drag =
  | {
      kind:
        "image" | "custom-text" | "title" | "type" | "description" | "picture";
      id?: string;
      offsetX: number;
      offsetY: number;
      regionW?: number;
      regionH?: number;
      baseCenterX?: number;
      baseCenterY?: number;
    }
  | {
      kind: "image-resize";
      id: string;
      corner: "tl" | "tr" | "bl" | "br";
      anchorX: number;
      anchorY: number;
      naturalW: number;
      naturalH: number;
      naturalDiag: number;
    };

type Params = {
  canvasRef: RefObject<HTMLCanvasElement | null>;
  data: CardFormData;
  templateTextZones: { cardFamilyBaseY: number };
  hitRegionsRef: RefObject<HitRegion[]>;
  elementImageSizesRef: RefObject<Map<string, { w: number; h: number }>>;
  draggingRef: RefObject<Drag | null>;
  onUpdateCustomElements?: (next: CardFormData["customElements"]) => void;
  onUpdateBuiltInTextOffsets?: (next: {
    titleX?: number;
    titleY?: number;
    cardFamilyX?: number;
    cardFamilyY?: number;
    descriptionX?: number;
    descriptionY?: number;
  }) => void;
  onUpdatePictureOffsets?: (next: {
    pictureX?: number;
    pictureY?: number;
  }) => void;
  onElementSelected?: (elementId: string) => void;
  onElementDoubleClick?: (elementId: string) => void;
};

/**
 * Wires up mouse/touch drag-to-move, image-corner resize, and double-click-to-edit
 * on the card canvas: picture, title, card family, description, and custom elements.
 */
export function useCanvasDragAndDrop({
  canvasRef,
  data,
  templateTextZones,
  hitRegionsRef,
  elementImageSizesRef,
  draggingRef,
  onUpdateCustomElements,
  onUpdateBuiltInTextOffsets,
  onUpdatePictureOffsets,
  onElementSelected,
  onElementDoubleClick,
}: Params) {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const getImageElementAt = (x: number, y: number) => {
      const els = (data.customElements ?? []).slice().reverse();
      for (const el of els) {
        if (el.type !== "image" || !el.src) continue;
        const scale = el.scale ?? 1;
        const size = elementImageSizesRef.current.get(el.src) || {
          w: 64,
          h: 64,
        };
        const w = size.w * scale;
        const h = size.h * scale;
        if (x >= el.x && x <= el.x + w && y >= el.y && y <= el.y + h) return el;
      }
      return null;
    };

    const getHitRegionAt = (x: number, y: number) => {
      const regions = hitRegionsRef.current.slice().reverse();
      for (const r of regions) {
        if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r;
      }
      return null;
    };

    const getImageResizeCornerAt = (x: number, y: number) => {
      const hitPad = 16;
      const els = (data.customElements ?? []).slice().reverse();
      for (const el of els) {
        if (el.type !== "image" || !el.src) continue;
        const scale = el.scale ?? 1;
        const size = elementImageSizesRef.current.get(el.src) || {
          w: 64,
          h: 64,
        };
        const w = size.w * scale;
        const h = size.h * scale;
        const corners = [
          { name: "tl" as const, cx: el.x, cy: el.y },
          { name: "tr" as const, cx: el.x + w, cy: el.y },
          { name: "bl" as const, cx: el.x, cy: el.y + h },
          { name: "br" as const, cx: el.x + w, cy: el.y + h },
        ];
        for (const c of corners) {
          if (Math.abs(x - c.cx) <= hitPad && Math.abs(y - c.cy) <= hitPad) {
            return { el, corner: c.name };
          }
        }
      }
      return null;
    };

    function toCanvasCoords(evt: MouseEvent | TouchEvent) {
      const c = canvasRef.current;
      if (!c) return { x: 0, y: 0 };
      const rect = c.getBoundingClientRect();
      const scaleX = c.width / rect.width;
      const scaleY = c.height / rect.height;

      let clientX: number, clientY: number;
      if ("touches" in evt && evt.touches.length > 0) {
        clientX = evt.touches[0].clientX;
        clientY = evt.touches[0].clientY;
      } else if ("changedTouches" in evt && evt.changedTouches.length > 0) {
        clientX = evt.changedTouches[0].clientX;
        clientY = evt.changedTouches[0].clientY;
      } else {
        clientX = (evt as MouseEvent).clientX;
        clientY = (evt as MouseEvent).clientY;
      }

      return {
        x: (clientX - rect.left) * scaleX,
        y: (clientY - rect.top) * scaleY,
      };
    }

    function onMouseDown(e: MouseEvent) {
      const { x, y } = toCanvasCoords(e);
      // Priority: image resize corners > images > custom text > built-in texts
      const corner = getImageResizeCornerAt(x, y);
      if (corner && onUpdateCustomElements) {
        const { el, corner: name } = corner;
        const size = elementImageSizesRef.current.get(el.src!) || {
          w: 64,
          h: 64,
        };
        const naturalW = size.w;
        const naturalH = size.h;
        const currentW = naturalW * (el.scale ?? 1);
        const currentH = naturalH * (el.scale ?? 1);
        const anchorX = name === "tr" || name === "br" ? el.x : el.x + currentW;
        const anchorY = name === "bl" || name === "br" ? el.y : el.y + currentH;
        const naturalDiag = Math.hypot(naturalW, naturalH);
        draggingRef.current = {
          kind: "image-resize",
          id: el.id,
          corner: name,
          anchorX,
          anchorY,
          naturalW,
          naturalH,
          naturalDiag,
        };
      } else {
        const img = getImageElementAt(x, y);
        if (img && onUpdateCustomElements) {
          draggingRef.current = {
            kind: "image",
            id: img.id,
            offsetX: x - img.x,
            offsetY: y - img.y,
          };
          if (onElementSelected) onElementSelected(img.id);
        } else {
          const region = getHitRegionAt(x, y);
          if (region) {
            if (region.kind === "custom-text" && onUpdateCustomElements) {
              const el = (data.customElements ?? []).find(
                (e) => e.id === region.id,
              );
              if (el) {
                draggingRef.current = {
                  kind: "custom-text",
                  id: el.id,
                  offsetX: x - el.x,
                  offsetY: y - el.y,
                };
                if (onElementSelected) onElementSelected(el.id);
              }
            } else if (region.kind === "title" && onUpdateBuiltInTextOffsets) {
              const baseCenterX = 701;
              const baseCenterY = 215;
              draggingRef.current = {
                kind: "title",
                offsetX: x - (region.centerX ?? region.x + region.w / 2),
                offsetY: y - (region.centerY ?? region.y + region.h / 2),
                regionW: region.w,
                regionH: region.h,
                baseCenterX,
                baseCenterY,
              };
            } else if (
              region.kind === "description" &&
              onUpdateBuiltInTextOffsets
            ) {
              const baseCenterX = 701;
              const baseCenterY = 1500;
              draggingRef.current = {
                kind: "description",
                offsetX: x - (region.centerX ?? region.x + region.w / 2),
                offsetY: y - (region.centerY ?? region.y + region.h / 2),
                regionW: region.w,
                regionH: region.h,
                baseCenterX,
                baseCenterY,
              };
            } else if (region.kind === "picture" && onUpdatePictureOffsets) {
              const baseCenterX = 704;
              const baseCenterY = 706;
              draggingRef.current = {
                kind: "picture",
                offsetX: x - (region.centerX ?? region.x + region.w / 2),
                offsetY: y - (region.centerY ?? region.y + region.h / 2),
                regionW: region.w,
                regionH: region.h,
                baseCenterX,
                baseCenterY,
              };
            } else if (region.kind === "type" && onUpdateBuiltInTextOffsets) {
              const baseCenterX = 701; // fixed base centers for horizontal alignment
              const baseCenterY = templateTextZones.cardFamilyBaseY; // Card Family baseline center Y
              draggingRef.current = {
                kind: region.kind,
                offsetX: x - (region.centerX ?? region.x + region.w / 2),
                offsetY: y - (region.centerY ?? region.y + region.h / 2),
                regionW: region.w,
                regionH: region.h,
                baseCenterX,
                baseCenterY,
              };
            }
          }
        }
      }
      if (!draggingRef.current) return;
      const c = canvasRef.current;
      if (c) c.style.cursor = "grabbing";
      e.preventDefault();
    }

    function onMouseMove(e: MouseEvent) {
      const drag = draggingRef.current;
      if (!drag) return;
      const { x, y } = toCanvasCoords(e);

      if (drag.kind === "image-resize" && onUpdateCustomElements) {
        const ir = drag;
        const diag = Math.hypot(x - ir.anchorX, y - ir.anchorY);
        const scale = Math.max(0.05, Math.min(3, diag / ir.naturalDiag));
        const items = (data.customElements ?? []).map((el) => {
          if (el.id !== ir.id) return el;
          const w = ir.naturalW * scale;
          const h = ir.naturalH * scale;
          let nx = el.x;
          let ny = el.y;
          if (ir.corner === "tl") {
            nx = ir.anchorX - w;
            ny = ir.anchorY - h;
          }
          if (ir.corner === "tr") {
            nx = ir.anchorX;
            ny = ir.anchorY - h;
          }
          if (ir.corner === "bl") {
            nx = ir.anchorX - w;
            ny = ir.anchorY;
          }
          if (ir.corner === "br") {
            nx = ir.anchorX;
            ny = ir.anchorY;
          }
          return clampToCanvasBounds({
            ...el,
            x: Math.round(nx),
            y: Math.round(ny),
            scale,
          });
        });
        onUpdateCustomElements(items);
        const c = canvasRef.current;
        if (c) c.style.cursor = "nwse-resize";
        e.preventDefault();
        return;
      }

      if (
        (drag.kind === "image" || drag.kind === "custom-text") &&
        onUpdateCustomElements
      ) {
        const items = (data.customElements ?? []).map((el) => {
          if (el.id === drag.id) {
            return clampToCanvasBounds({
              ...el,
              x: Math.round(x - drag.offsetX),
              y: Math.round(y - drag.offsetY),
            });
          }
          return el;
        });
        onUpdateCustomElements(items);
        const c = canvasRef.current;
        if (c) c.style.cursor = "grabbing";
        e.preventDefault();
        return;
      } else if (drag.kind === "title" && onUpdateBuiltInTextOffsets) {
        const currentCenterX = x - drag.offsetX;
        const currentCenterY = y - drag.offsetY;
        const deltaX = Math.round(
          currentCenterX - (drag.baseCenterX ?? currentCenterX),
        );
        const deltaY = Math.round(
          currentCenterY - (drag.baseCenterY ?? currentCenterY),
        );
        onUpdateBuiltInTextOffsets({ titleX: deltaX, titleY: deltaY });
        const c = canvasRef.current;
        if (c) c.style.cursor = "grabbing";
        e.preventDefault();
        return;
      } else if (drag.kind === "description" && onUpdateBuiltInTextOffsets) {
        const currentCenterX = x - drag.offsetX;
        const currentCenterY = y - drag.offsetY;
        const deltaX = Math.round(
          currentCenterX - (drag.baseCenterX ?? currentCenterX),
        );
        const deltaY = Math.round(
          currentCenterY - (drag.baseCenterY ?? currentCenterY),
        );
        onUpdateBuiltInTextOffsets({
          descriptionX: deltaX,
          descriptionY: deltaY,
        });
        const c = canvasRef.current;
        if (c) c.style.cursor = "grabbing";
        e.preventDefault();
        return;
      } else if (drag.kind === "picture" && onUpdatePictureOffsets) {
        // pictureX/pictureY are normalized between -1 and 1, so convert the pixel delta.
        const currentCenterX = x - drag.offsetX;
        const currentCenterY = y - drag.offsetY;
        const deltaX = Math.round(
          currentCenterX - (drag.baseCenterX ?? currentCenterX),
        );
        const deltaY = Math.round(
          currentCenterY - (drag.baseCenterY ?? currentCenterY),
        );

        const baseArea = { w: 1150, h: 835 };
        const pictureScale = data.pictureScale ?? 1;
        const area = {
          w: baseArea.w * pictureScale,
          h: baseArea.h * pictureScale,
        };

        const normalizedX = (deltaX / area.w) * 2; // *2 because range is -1 to 1
        const normalizedY = (deltaY / area.h) * 2;

        onUpdatePictureOffsets({
          pictureX: normalizedX,
          pictureY: normalizedY,
        });
        const c = canvasRef.current;
        if (c) c.style.cursor = "grabbing";
        e.preventDefault();
        return;
      } else if (drag.kind === "type" && onUpdateBuiltInTextOffsets) {
        // Move Card Family on both axes: compute new offsets from base centers.
        const currentCenterX = x - drag.offsetX;
        const currentCenterY = y - drag.offsetY;
        const deltaX = Math.round(
          currentCenterX - (drag.baseCenterX ?? currentCenterX),
        );
        const deltaY = Math.round(
          currentCenterY - (drag.baseCenterY ?? currentCenterY),
        );
        onUpdateBuiltInTextOffsets({
          cardFamilyX: deltaX,
          cardFamilyY: deltaY,
        });
        const c = canvasRef.current;
        if (c) c.style.cursor = "grabbing";
        e.preventDefault();
        return;
      }
      const c = canvasRef.current;
      if (c) c.style.cursor = "grabbing";
      e.preventDefault();
    }

    function onMouseUp(e: MouseEvent) {
      draggingRef.current = null;
      const c = canvasRef.current;
      if (c) {
        const { x, y } = toCanvasCoords(e);
        const overImage = getImageElementAt(x, y);
        const overRegion = getHitRegionAt(x, y);
        c.style.cursor = overImage || overRegion ? "grab" : "default";
      }
    }

    function onHoverMove(e: MouseEvent) {
      if (draggingRef.current) return;
      const c = canvasRef.current;
      if (!c) return;
      const { x, y } = toCanvasCoords(e);
      const overCorner = getImageResizeCornerAt(x, y);
      if (overCorner) {
        c.style.cursor = "nwse-resize";
        return;
      }
      const overImage = getImageElementAt(x, y);
      const overRegion = getHitRegionAt(x, y);
      c.style.cursor = overImage || overRegion ? "grab" : "default";
    }

    function onTouchStart(e: TouchEvent) {
      onMouseDown(e as unknown as MouseEvent);
    }

    function onTouchMove(e: TouchEvent) {
      if (draggingRef.current) onMouseMove(e as unknown as MouseEvent);
    }

    function onTouchEnd(e: TouchEvent) {
      onMouseUp(e as unknown as MouseEvent);
    }

    let lastTapTime = 0;

    function onDoubleClick(e: MouseEvent) {
      const { x, y } = toCanvasCoords(e);
      const img = getImageElementAt(x, y);
      if (img && onElementDoubleClick) {
        onElementDoubleClick(img.id);
        return;
      }
      const region = getHitRegionAt(x, y);
      if (
        region &&
        region.kind === "custom-text" &&
        region.id &&
        onElementDoubleClick
      ) {
        onElementDoubleClick(region.id);
      }
    }

    function onDoubleTap(e: TouchEvent) {
      const currentTime = new Date().getTime();
      const tapLength = currentTime - lastTapTime;
      if (tapLength < 300 && tapLength > 0) {
        e.preventDefault();
        const { x, y } = toCanvasCoords(e);
        const img = getImageElementAt(x, y);
        if (img && onElementDoubleClick) {
          onElementDoubleClick(img.id);
          return;
        }
        const region = getHitRegionAt(x, y);
        if (
          region &&
          region.kind === "custom-text" &&
          region.id &&
          onElementDoubleClick
        ) {
          onElementDoubleClick(region.id);
        }
      }
      lastTapTime = currentTime;
    }

    canvas.addEventListener("mousedown", onMouseDown);
    canvas.addEventListener("mousemove", onHoverMove);
    canvas.addEventListener("dblclick", onDoubleClick);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);

    canvas.addEventListener("touchstart", onTouchStart, { passive: false });
    canvas.addEventListener("touchmove", onTouchMove, { passive: false });
    canvas.addEventListener("touchend", onTouchEnd);
    canvas.addEventListener("touchend", onDoubleTap);

    return () => {
      canvas.removeEventListener("mousedown", onMouseDown);
      canvas.removeEventListener("mousemove", onHoverMove);
      canvas.removeEventListener("dblclick", onDoubleClick);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);

      canvas.removeEventListener("touchstart", onTouchStart);
      canvas.removeEventListener("touchmove", onTouchMove);
      canvas.removeEventListener("touchend", onTouchEnd);
      canvas.removeEventListener("touchend", onDoubleTap);
    };
  }, [
    canvasRef,
    data.customElements,
    data.titleX,
    data.titleY,
    data.cardFamilyX,
    data.cardFamilyY,
    data.descriptionX,
    data.descriptionY,
    data.pictureScale,
    templateTextZones.cardFamilyBaseY,
    hitRegionsRef,
    elementImageSizesRef,
    draggingRef,
    onUpdateCustomElements,
    onUpdateBuiltInTextOffsets,
    onUpdatePictureOffsets,
    onElementSelected,
    onElementDoubleClick,
  ]);
}
