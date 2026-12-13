import { useEffect, useState, type RefObject } from "react";
import type { CardFormData } from "@/types/card";

export type ColorField = "titleColor" | "cardFamilyColor" | "textColor";
export type PendingColors = Record<ColorField, string | undefined>;

type Params = {
  value: CardFormData; // external prop, to resync pending colors when the card changes
  local: CardFormData;
  setLocal: (next: CardFormData) => void;
  onChange: (next: CardFormData) => void;
  clickOutsideRef: RefObject<HTMLElement | null>;
};

/**
 * Title/card-family/description colors apply immediately for live preview, but stay
 * "pending" until the user clicks outside the properties panel - at which point the
 * change is committed as a single update (rather than one per color-picker drag tick).
 */
export function useColorFields({
  value,
  local,
  setLocal,
  onChange,
  clickOutsideRef,
}: Params) {
  const [pendingColors, setPendingColors] = useState<PendingColors>({
    titleColor: value.titleColor,
    cardFamilyColor: value.cardFamilyColor,
    textColor: value.textColor,
  });
  const [activeColorField, setActiveColorField] = useState<ColorField | null>(
    null,
  );

  // Resync when the external value changes (e.g. switching cards).
  useEffect(() => {
    setPendingColors({
      titleColor: value.titleColor,
      cardFamilyColor: value.cardFamilyColor,
      textColor: value.textColor,
    });
  }, [value]);

  // Auto-validate the pending color change when clicking outside the properties panel.
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        activeColorField &&
        clickOutsideRef.current &&
        !clickOutsideRef.current.contains(event.target as Node)
      ) {
        const next = {
          ...local,
          [activeColorField]: pendingColors[activeColorField],
        } as CardFormData;
        setLocal(next);
        onChange(next);
        setActiveColorField(null);
      }
    }

    if (activeColorField) {
      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [activeColorField, pendingColors, local, onChange, clickOutsideRef]);

  function applyColorChange(field: ColorField, val: string) {
    setPendingColors((prev) => ({ ...prev, [field]: val }));
    setActiveColorField(field);

    // Apply the change immediately for real-time preview.
    const next = { ...local, [field]: val } as CardFormData;
    setLocal(next);
    onChange(next);
  }

  return { pendingColors, setPendingColors, applyColorChange };
}
