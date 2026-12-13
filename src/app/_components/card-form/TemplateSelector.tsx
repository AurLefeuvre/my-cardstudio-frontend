"use client";

import NextImage from "next/image";
import ModernSelect from "../ModernSelect";
import type { CardFormData } from "@/types/card";

type Props = {
  local: CardFormData;
  apply: <K extends keyof CardFormData>(key: K, val: CardFormData[K]) => void;
  templateCards: string[];
  templateCardsLowRes: Record<string, string>;
};

/** Template picker, plus the hue-shift and saturation sliders applied to the chosen template. */
export default function TemplateSelector({
  local,
  apply,
  templateCards,
  templateCardsLowRes,
}: Props) {
  return (
    <div className="space-y-3">
      <label className="text-base font-medium">
        <div className="flex items-center justify-between mb-1">
          <span>Template Card</span>
          <a
            href="/templates"
            className="text-sm text-amber-400 hover:text-amber-300 transition-colors cursor-pointer"
            title="Open template gallery"
          >
            Template gallery
          </a>
        </div>
        <div className="mt-1">
          <ModernSelect
            value={local.templateCard ?? ""}
            onChange={(v) => apply("templateCard", v || undefined)}
            options={templateCards.map((card) => ({
              value: card,
              label: (
                <div className="flex items-center gap-2">
                  <NextImage
                    alt={card}
                    className="h-12 w-20 object-contain border rounded"
                    src={
                      templateCardsLowRes[card] ||
                      `/card-resources/templates/${card}`
                    }
                    width={80}
                    height={48}
                    loading="lazy"
                  />
                  <span className="text-xs">
                    {card.replace(/\.[^.]+$/, "")}
                  </span>
                </div>
              ),
            }))}
            placeholder={
              <span className="text-xs opacity-70">Select template...</span>
            }
            className="w-full"
            onOpenChange={(open) => {
              if (open) {
                requestAnimationFrame(() => {
                  const pane = document.getElementById("properties-scroll");
                  if (pane)
                    pane.scrollTo({
                      top: pane.scrollHeight,
                      behavior: "smooth",
                    });
                });
              }
            }}
          />
        </div>
      </label>

      <div className="grid grid-cols-2 gap-3">
        <label className="text-sm">
          Template Color
          <div className="flex items-center gap-2">
            <input
              type="range"
              min="0"
              max="360"
              step="1"
              value={local.hueShift ?? 0}
              onChange={(e) => apply("hueShift", Number(e.target.value))}
              className="flex-1"
            />
          </div>
        </label>

        <label className="text-sm">
          Color intensity
          <div className="flex items-center gap-2">
            <input
              type="range"
              min="0.5"
              max="2.0"
              step="0.1"
              value={local.saturationScale ?? 1.0}
              onChange={(e) => apply("saturationScale", Number(e.target.value))}
              className="flex-1"
            />
            <span className="text-xs w-8 text-right">
              {(local.saturationScale ?? 1.0).toFixed(1)}
            </span>
          </div>
        </label>
      </div>
    </div>
  );
}
