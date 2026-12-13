"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import NextImage from "next/image";

import "../fonts/font-title.css";
import "../fonts/font-text.css";
import "../fonts/font-specials.css";

import type { CardFormData } from "@/types/card";
import { getTemplateConfig } from "@/lib/templateConfigs";
import { recolorImageHSV } from "./card-canvas/colorRecolor";
import { useImage } from "./card-canvas/useImage";
import {
  useCanvasDragAndDrop,
  type HitRegion,
  type Drag,
} from "./card-canvas/useCanvasDragAndDrop";
import { drawCardPicture } from "./card-canvas/drawCardPicture";
import {
  drawAdaptiveCenteredText,
  drawCardDescription,
} from "./card-canvas/drawCardText";
import { drawCustomElements } from "./card-canvas/drawCustomElements";

type CardCanvasProps = {
  data: CardFormData;
  onRequestImageChoices?: (generatedUrls: string[]) => void;
  canvasMode?: "fit-width" | "fit-height" | "fit-both";
  highResolutionMode?: boolean;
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
  onElementDoubleClick?: (elementId: string) => void; // for editing on mobile
  onGenerateImageFromSelfie?: () => void;
};

// Canvas is now always rendered in high resolution, so this just grabs the current canvas.
export function generateHighResolutionCard(): Promise<string> {
  return new Promise((resolve, reject) => {
    const canvas = document.querySelector(
      "[data-card-canvas]",
    ) as HTMLCanvasElement;
    if (canvas) {
      const dataUrl = canvas.toDataURL("image/png");
      resolve(dataUrl);
    } else {
      reject(new Error("Canvas not found"));
    }
  });
}

export default function CardCanvas({
  data,
  canvasMode = "fit-both",
  highResolutionMode = false,
  onUpdateCustomElements,
  onUpdateBuiltInTextOffsets,
  onUpdatePictureOffsets,
  onElementSelected,
  onElementDoubleClick,
  onGenerateImageFromSelfie,
}: CardCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [canvasSizeTick, setCanvasSizeTick] = useState(0);
  const [titleError, setTitleError] = useState<string>("");
  const draggingRef = useRef<Drag | null>(null);
  const elementImageSizesRef = useRef<Map<string, { w: number; h: number }>>(
    new Map(),
  );
  const hitRegionsRef = useRef<HitRegion[]>([]);

  const [templateImageZone, setTemplateImageZone] = useState({
    x: 704,
    y: 706,
    w: 1150,
    h: 835,
  });

  const [templateTextZones, setTemplateTextZones] = useState({
    titleBaseY: 215,
    cardFamilyBaseY: 1175,
    descriptionBaseY: 1500,
  });

  const getHighResolutionImage = (): string | null => {
    if (!canvasRef.current) return null;

    if (highResolutionMode) {
      return canvasRef.current.toDataURL("image/png");
    }

    // Otherwise, we'd need to temporarily render in high-res mode.
    // For now, return current canvas (this could be improved).
    return canvasRef.current.toDataURL("image/png");
  };

  if (canvasRef.current) {
    (
      canvasRef.current as unknown as {
        getHighResolutionImage: () => string | null;
      }
    ).getHighResolutionImage = getHighResolutionImage;
  }

  // Legacy template dimensions used for positioning
  const base = useMemo(() => ({ w: 1403, h: 2151 }), []);

  const templateImg = useImage(
    data.templateCard
      ? `/card-resources/templates/${encodeURIComponent(data.templateCard)}`
      : undefined,
  );
  // Use original data for images to avoid timing issues
  const picture = useImage(data.picture || undefined);
  const expansion = useImage(data.expansion || undefined);

  const recoloredTemplateCanvas = useMemo(() => {
    if (!templateImg) return null;
    const hue = data.hueShift ?? 0;
    const sat = data.saturationScale ?? 1.0;
    const normalizedHue = ((hue % 360) + 360) % 360;
    if (normalizedHue === 0 && sat === 1.0) return null;

    const tempCanvas = document.createElement("canvas");
    tempCanvas.width = templateImg.width;
    tempCanvas.height = templateImg.height;
    const tempCtx = tempCanvas.getContext("2d");
    if (!tempCtx) return null;

    tempCtx.drawImage(templateImg, 0, 0);
    recolorImageHSV(tempCtx, hue, sat);
    return tempCanvas;
  }, [templateImg, data.hueShift, data.saturationScale]);

  useEffect(() => {
    const loadImageZone = async () => {
      if (data.templateCard) {
        const config = await getTemplateConfig(data.templateCard);
        if (config?.zones?.imageZone) {
          setTemplateImageZone({
            x: config.zones.imageZone.x || 704,
            y: config.zones.imageZone.y || 706,
            w: config.zones.imageZone.width || 1150,
            h: config.zones.imageZone.height || 835,
          });
        }
        setTemplateTextZones({
          titleBaseY: config?.zones?.titleZone?.baseY || 215,
          cardFamilyBaseY: config?.zones?.secondaryTextZone?.baseY || 1175,
          descriptionBaseY: config?.zones?.descriptionZone?.baseY || 1500,
        });
      } else {
        setTemplateImageZone({ x: 704, y: 706, w: 1150, h: 835 });
        setTemplateTextZones({
          titleBaseY: 215,
          cardFamilyBaseY: 1175,
          descriptionBaseY: 1500,
        });
      }
    };
    loadImageZone();
  }, [data.templateCard]);

  useEffect(() => {
    if (!containerRef.current || !canvasRef.current) return;
    const container = containerRef.current;
    const ro = new ResizeObserver(() => {
      const rect = container.getBoundingClientRect();
      const baseRatio = base.h / base.w; // ~1.533

      let targetW: number, targetH: number;

      switch (canvasMode) {
        case "fit-width":
          targetW = Math.max(1, rect.width);
          targetH = targetW * baseRatio;
          break;
        case "fit-height":
          targetH = Math.max(1, rect.height || 600);
          targetW = targetH / baseRatio;
          break;
        case "fit-both":
        default:
          targetW = Math.max(1, rect.width);
          targetH = targetW * baseRatio;
          if (rect.height && targetH > rect.height) {
            targetH = rect.height;
            targetW = targetH / baseRatio;
          }
          break;
      }

      const canvas = canvasRef.current;
      if (!canvas) return;
      const scale = Math.max(0.5, Math.min(2, data.canvasScale ?? 1));
      canvas.style.width = `${targetW * scale}px`;
      canvas.style.height = `${targetH * scale}px`;

      // Always use high resolution (1403x2151) for consistent quality
      canvas.width = base.w;
      canvas.height = base.h;

      // Changing canvas width/height clears its contents. Force redraw.
      setCanvasSizeTick((t) => t + 1);
    });
    ro.observe(container);
    return () => ro.disconnect();
  }, [base.h, base.w, canvasMode, highResolutionMode, data.canvasScale]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    // Clear and add black background to fill transparent areas of template
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw the card picture first so it appears behind the template layers.
    // (Native resolution: 1:1 scale, no further scaling needed.)
    const pictureArea = {
      x: templateImageZone.x,
      y: templateImageZone.y,
      w: templateImageZone.w,
      h: templateImageZone.h,
    };
    drawCardPicture(
      ctx,
      picture,
      pictureArea,
      data.pictureScale ?? 1,
      data.pictureZoom ?? 1,
      data.pictureX ?? 0,
      data.pictureY ?? 0,
    );
    // Note: this region is intentionally not hit-tested - see the reset below.

    if (templateImg) {
      if (recoloredTemplateCanvas) {
        ctx.drawImage(recoloredTemplateCanvas, 0, 0, base.w, base.h);
      } else {
        ctx.drawImage(templateImg, 0, 0, base.w, base.h);
      }
    }

    const regions: HitRegion[] = [];

    const chosenTitleColor = data.titleColor || "#000000";
    const titleCenterX = 701 + (data.titleX ?? 0);
    const titleCenterY = templateTextZones.titleBaseY + (data.titleY ?? 0);
    regions.push(
      drawAdaptiveCenteredText(
        ctx,
        data.title || "",
        data.titleFormatting,
        data.titleFontSize ?? 64,
        chosenTitleColor,
        titleCenterX,
        titleCenterY,
        1180,
        "title",
      ),
    );

    // Card Family (uses secondaryTextZone positioning)
    if (data.cardFamily) {
      const chosenCardFamilyColor = data.cardFamilyColor || "#000000";
      const cardFamilyCenterX = 701 + (data.cardFamilyX ?? 0);
      const cardFamilyCenterY =
        templateTextZones.cardFamilyBaseY + 55 + (data.cardFamilyY ?? 0);
      regions.push(
        drawAdaptiveCenteredText(
          ctx,
          data.cardFamily,
          data.cardFamilyFormatting,
          data.cardFamilyFontSize ?? 64,
          chosenCardFamilyColor,
          cardFamilyCenterX,
          cardFamilyCenterY,
          1180,
          "type",
        ),
      );
    }

    // Description: fixed position/size, adaptive (shrink-to-fit height) wrapping
    const descriptionRegion = drawCardDescription(
      ctx,
      data.description,
      data.descriptionFormatting,
      data.descriptionFontSize ?? 64,
      data.textColor || "#000000",
      701 + (data.descriptionX ?? 0),
      templateTextZones.descriptionBaseY + (data.descriptionY ?? 0),
      960,
      660,
    );
    if (descriptionRegion) regions.push(descriptionRegion);

    if (expansion && expansion.width) {
      const cx = 1230;
      const cy = 1920;
      const iw = 80;
      const ih = 80;
      ctx.drawImage(expansion, cx - iw / 2, cy - ih / 2, iw, ih);
    }

    regions.push(
      ...drawCustomElements(
        ctx,
        data.customElements ?? [],
        elementImageSizesRef,
      ),
    );

    hitRegionsRef.current = regions;
  }, [
    picture,
    expansion,
    templateImg,
    data.templateCard,
    data.hueShift,
    data.saturationScale,
    data.title,
    data.titleColor,
    data.titleX,
    data.titleY,
    data.titleFontSize,
    JSON.stringify(data.titleFormatting),
    data.cardFamily,
    data.cardFamilyColor,
    data.cardFamilyX,
    data.cardFamilyY,
    data.cardFamilyFontSize,
    JSON.stringify(data.cardFamilyFormatting),
    data.picture,
    data.pictureX,
    data.pictureY,
    data.pictureZoom,
    data.pictureScale,
    data.expansion,
    data.description,
    JSON.stringify(data.descriptionFormatting),
    data.textColor,
    data.descriptionX,
    data.descriptionY,
    data.descriptionFontSize,
    data.customElements,
    base,
    base.w,
    base.h,
    highResolutionMode,
    canvasSizeTick,
    templateImageZone,
    templateTextZones,
  ]);

  useCanvasDragAndDrop({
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
  });

  return (
    <div className="h-full w-full flex flex-col gap-2" data-card-container>
      <div
        ref={containerRef}
        className="w-full h-full min-h-[400px] flex items-center justify-center relative"
      >
        <canvas
          ref={canvasRef}
          className="border rounded bg-background"
          data-card-canvas
        />

        {data.picture && data.isFace && (
          <div className="absolute top-34.5 left-7 pointer-events-none">
            <div
              className="bg-black/20 backdrop-blur-sm rounded-lg p-2 border border-white/20 shadow-lg pointer-events-auto cursor-pointer hover:bg-black/30 transition-all duration-300 group"
              onClick={() => {
                // Same title check as in CardForm
                if (!data.title || data.title.trim() === "") {
                  setTitleError("Please fill title before generate image");
                  setTimeout(() => setTitleError(""), 3000);
                  return;
                }
                setTitleError("");
                onGenerateImageFromSelfie?.();
              }}
            >
              <div className="flex flex-col items-center gap-1">
                <NextImage
                  src="/assets/assistant_generate.png"
                  alt="Generate Image"
                  className="w-8 h-8 drop-shadow-lg group-hover:scale-110 transition-transform duration-300"
                  width={32}
                  height={32}
                  priority
                />
                <span className="text-white text-xs font-medium text-center group-hover:text-yellow-200 transition-colors duration-300">
                  Generate Image
                </span>
              </div>
            </div>

            {titleError && (
              <div className="mt-2 bg-purple-600/80 backdrop-blur-sm rounded-lg p-2 border border-purple-400/40 shadow-lg pointer-events-none">
                <div className="flex flex-col items-center gap-1">
                  <NextImage
                    src="/assets/please.png"
                    alt="Please fill title"
                    className="w-6 h-6 drop-shadow-lg"
                    width={24}
                    height={24}
                  />
                  <span className="text-white text-xs font-medium text-center">
                    {titleError}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
