import { useEffect, useRef, useState } from "react";
import type { CardFormData } from "@/types/card";
import { getTemplateConfig, type TemplateConfig } from "@/lib/templateConfigs";
import type { PendingColors } from "./useColorFields";

type Params = {
  local: CardFormData;
  setLocal: (next: CardFormData) => void;
  onChange: (next: CardFormData) => void;
  setPendingColors: (updater: (prev: PendingColors) => PendingColors) => void;
};

/**
 * Applies a template's default colors, text-zone offsets and picture zone whenever the
 * selected template actually changes (not on initial load with no prior template).
 */
export function useTemplateDefaults({
  local,
  setLocal,
  onChange,
  setPendingColors,
}: Params) {
  const [currentTemplateConfig, setCurrentTemplateConfig] =
    useState<TemplateConfig | null>(null);
  const previousTemplateRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    const loadTemplateConfig = async () => {
      if (!local.templateCard) {
        setCurrentTemplateConfig(null);
        return;
      }

      const templateChanged =
        local.templateCard !== previousTemplateRef.current;
      const config = await getTemplateConfig(local.templateCard);
      setCurrentTemplateConfig(config);
      previousTemplateRef.current = local.templateCard;

      if (!config || !templateChanged) return;

      const updates: Partial<CardFormData> = {};

      if (config.defaultColors.titleColor)
        updates.titleColor = config.defaultColors.titleColor;
      if (config.defaultColors.secondaryTextColor)
        updates.cardFamilyColor = config.defaultColors.secondaryTextColor;
      if (config.defaultColors.textColor)
        updates.textColor = config.defaultColors.textColor;

      // Apply zone offsets for text elements (base positions live in CardCanvas).
      if (config.zones.titleZone) {
        if (config.zones.titleZone.offsetY !== undefined)
          updates.titleY = config.zones.titleZone.offsetY;
        if (config.zones.titleZone.offsetX !== undefined)
          updates.titleX = config.zones.titleZone.offsetX;
      }
      if (config.zones.secondaryTextZone) {
        if (config.zones.secondaryTextZone.offsetY !== undefined)
          updates.cardFamilyY = config.zones.secondaryTextZone.offsetY;
        if (config.zones.secondaryTextZone.offsetX !== undefined)
          updates.cardFamilyX = config.zones.secondaryTextZone.offsetX;
      }
      if (config.zones.descriptionZone) {
        if (config.zones.descriptionZone.offsetY !== undefined)
          updates.descriptionY = config.zones.descriptionZone.offsetY;
        if (config.zones.descriptionZone.offsetX !== undefined)
          updates.descriptionX = config.zones.descriptionZone.offsetX;
      }

      if (config.zones.imageZone) {
        updates.pictureX = 0;
        updates.pictureY = 0;
        updates.pictureZoom = 1;
        updates.pictureScale = 1.2;
      }

      // Re-color and re-position any custom text elements to match the new template.
      if (
        local.customElements &&
        (config.defaultColors.textColor || config.zones.descriptionZone)
      ) {
        const descZone = config.zones.descriptionZone;
        const baseX = descZone?.baseX || 701;
        const baseY = descZone?.baseY || 1650;
        const finalX = baseX + (descZone?.offsetX || 0);
        const finalY = baseY + (descZone?.offsetY || 0) + 50;

        updates.customElements = local.customElements.map((el) =>
          el.type === "text"
            ? {
                ...el,
                color: config.defaultColors.textColor || el.color,
                x: finalX,
                y: finalY,
              }
            : el,
        );
      }

      if (Object.keys(updates).length === 0) return;

      const next = { ...local, ...updates } as CardFormData;
      setLocal(next);
      onChange(next);
      setPendingColors((prev) => ({
        titleColor:
          updates.titleColor !== undefined
            ? updates.titleColor
            : prev.titleColor,
        cardFamilyColor:
          updates.cardFamilyColor !== undefined
            ? updates.cardFamilyColor
            : prev.cardFamilyColor,
        textColor:
          updates.textColor !== undefined ? updates.textColor : prev.textColor,
      }));
    };

    loadTemplateConfig();
    // Only react to the template itself changing - local/setLocal/onChange/setPendingColors
    // are read via closure, matching the original effect's dependency list.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [local.templateCard]);

  return { currentTemplateConfig };
}
