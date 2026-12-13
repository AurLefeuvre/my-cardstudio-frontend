import { useEffect, useRef, useState } from "react";
import type { CardFormData } from "@/types/card";
import { getTemplateConfig, type TemplateConfig } from "@/lib/templateConfigs";

export type EditModeData = {
  isEditing: boolean;
  originalCardId?: string;
  originalDeckId?: string;
};

const BLANK_CARD: CardFormData = {
  title: "",
  description: "",
  preview: "",
  creator: "",
  picture: "",
  pictureX: 0,
  pictureY: 0,
  pictureZoom: 1,
  pictureScale: 1,
  expansion: "",
  lastFaceDataUrl: "",
  customElements: [],
  canvasScale: 1,
};

function resolveBackgroundPictureUrl(picture: string | undefined): string {
  if (!picture) return "";
  if (picture.startsWith("/api/image/serve") || picture.startsWith("http")) {
    return picture;
  }
  try {
    const url = new URL(picture, window.location.origin);
    const pathParam = url.searchParams.get("path");
    return pathParam
      ? `/api/image/serve?path=${encodeURIComponent(pathParam)}`
      : picture;
  } catch {
    return picture;
  }
}

// Converts a Firestore card document (as passed via the `loadCard` URL param) into CardFormData
function parseLoadedCard(cardData: Record<string, unknown>): CardFormData {
  return {
    title: (cardData.title as string) || "",
    description: (cardData.description as string) || "",
    preview: "",
    creator: (cardData.creator as string) || "",
    picture: resolveBackgroundPictureUrl(
      cardData.picture as string | undefined,
    ),
    pictureX: (cardData.pictureX as number) || 0,
    pictureY: (cardData.pictureY as number) || 0,
    pictureZoom: (cardData.pictureZoom as number) || 1,
    pictureScale: (cardData.pictureScale as number) || 1,
    titleColor: (cardData.titleColor as string) || "#000000",
    textColor: (cardData.textColor as string) || "#000000",
    titleX: (cardData.titleX as number) || 0,
    titleY: (cardData.titleY as number) || 0,
    titleFontSize: (cardData.titleFontSize as number) || 64,
    cardFamily: (cardData.cardFamily as string) || "",
    cardFamilyColor: (cardData.cardFamilyColor as string) || "#000000",
    cardFamilyX: (cardData.cardFamilyX as number) || 0,
    cardFamilyY: (cardData.cardFamilyY as number) || 0,
    cardFamilyFontSize: (cardData.cardFamilyFontSize as number) || 64,
    descriptionX: (cardData.descriptionX as number) || 0,
    descriptionY: (cardData.descriptionY as number) || 0,
    descriptionFontSize: (cardData.descriptionFontSize as number) || 64,
    titleFormatting:
      (cardData.titleFormatting as CardFormData["titleFormatting"]) || [],
    cardFamilyFormatting:
      (cardData.cardFamilyFormatting as CardFormData["cardFamilyFormatting"]) ||
      [],
    descriptionFormatting:
      (cardData.descriptionFormatting as CardFormData["descriptionFormatting"]) ||
      [],
    templateCard: (cardData.templateCard as string) || "",
    hueShift: (cardData.hueShift as number) || 0,
    saturationScale: (cardData.saturationScale as number) || 1,
    expansion: "",
    lastFaceDataUrl: "",
    customElements:
      (cardData.customElements as CardFormData["customElements"]) || [],
    canvasScale: 1,
  };
}

/**
 * Owns the card-editor's form state: its initial load (template gallery selection,
 * a card passed via the `loadCard` URL param, or a previous session restored from
 * sessionStorage/localStorage) and its persistence back to localStorage.
 */
export function useCardForm() {
  const [form, setForm] = useState<CardFormData | null>(null);
  const [isLoadingCard, setIsLoadingCard] = useState(false);
  const [hasLoadedFromUrl, setHasLoadedFromUrl] = useState(false);
  const [editModeData, setEditModeData] = useState<EditModeData>({
    isEditing: false,
  });
  const [currentTemplateConfig, setCurrentTemplateConfig] =
    useState<TemplateConfig | null>(null);
  const hasLoadedFromUrlRef = useRef(false);

  // Load the card on mount: template selection > cached session data > `loadCard` URL param > blank card.
  useEffect(() => {
    if (typeof window === "undefined") return;

    const selectedTemplate = sessionStorage.getItem("selectedTemplate");
    const templateAlreadyApplied =
      sessionStorage.getItem("templateApplied") === "true";

    if (selectedTemplate && !templateAlreadyApplied) {
      sessionStorage.removeItem("loadedCardData");
      sessionStorage.removeItem("cardLoadedFromUrl");
      try {
        Object.keys(localStorage)
          .filter(
            (key) =>
              key.includes("card") ||
              key.includes("template") ||
              key.includes("form"),
          )
          .forEach((key) => localStorage.removeItem(key));
      } catch (e) {
        console.error("Error accessing localStorage:", e);
      }

      setForm({ ...BLANK_CARD, templateCard: selectedTemplate });
      sessionStorage.setItem("templateApplied", "true");
      setIsLoadingCard(false);

      // Clean up after a delay to survive React Strict Mode's double mount.
      setTimeout(() => {
        sessionStorage.removeItem("selectedTemplate");
        sessionStorage.removeItem("templateApplied");
      }, 500);
      return;
    }

    if (templateAlreadyApplied) {
      setIsLoadingCard(false);
      return;
    }

    const cachedCardData = sessionStorage.getItem("loadedCardData");
    if (
      cachedCardData &&
      sessionStorage.getItem("cardLoadedFromUrl") === "true"
    ) {
      try {
        setForm(JSON.parse(cachedCardData) as CardFormData);
        hasLoadedFromUrlRef.current = true;
        setHasLoadedFromUrl(true);
        setIsLoadingCard(false);
        return;
      } catch (error) {
        console.error(
          "Failed to restore card data from sessionStorage:",
          error,
        );
        sessionStorage.removeItem("loadedCardData");
      }
    }

    const params = new URLSearchParams(window.location.search);
    const loadCardParam = params.get("loadCard");
    if (loadCardParam) {
      setIsLoadingCard(true);
      try {
        const cardData = JSON.parse(decodeURIComponent(loadCardParam));
        const loadedForm = parseLoadedCard(cardData);

        hasLoadedFromUrlRef.current = true;
        setForm(loadedForm);
        setHasLoadedFromUrl(true);

        // Store in sessionStorage to survive Strict Mode remounts.
        sessionStorage.setItem("cardLoadedFromUrl", "true");
        sessionStorage.setItem("loadedCardData", JSON.stringify(loadedForm));

        if (
          cardData.editMode &&
          cardData.originalCardId &&
          cardData.originalDeckId
        ) {
          setEditModeData({
            isEditing: true,
            originalCardId: cardData.originalCardId,
            originalDeckId: cardData.originalDeckId,
          });
        }

        const newUrl = new URL(window.location.href);
        newUrl.searchParams.delete("loadCard");
        window.history.replaceState({}, "", newUrl.toString());
      } catch (error) {
        console.error("Failed to load card data from URL:", error);
      } finally {
        setIsLoadingCard(false);
      }
    } else {
      setIsLoadingCard(false);
      const hasLoadedBefore =
        hasLoadedFromUrlRef.current ||
        sessionStorage.getItem("cardLoadedFromUrl") === "true";
      if (!hasLoadedBefore) {
        setForm(BLANK_CARD);
      }
    }
  }, []);

  useEffect(() => {
    if (!form?.templateCard) {
      setCurrentTemplateConfig(null);
      return;
    }
    getTemplateConfig(form.templateCard).then(setCurrentTemplateConfig);
  }, [form?.templateCard]);

  // Restore the last local draft from localStorage, unless a card was loaded from a URL/session.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const hasLoadedBefore =
      hasLoadedFromUrl ||
      sessionStorage.getItem("cardLoadedFromUrl") === "true";
    if (params.get("loadCard") || hasLoadedBefore) return;

    try {
      const raw = localStorage.getItem("card_form_state_v1");
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<CardFormData>;
        setForm((prev) =>
          prev ? { ...prev, ...parsed } : ({ ...parsed } as CardFormData),
        );
      }
    } catch {
      // ignore parse errors
    }
  }, [hasLoadedFromUrl]);

  useEffect(() => {
    if (!form) return;
    const id = setTimeout(() => {
      try {
        localStorage.setItem("card_form_state_v1", JSON.stringify(form));
      } catch {
        // ignore quota errors
      }
    }, 50);
    return () => clearTimeout(id);
  }, [form]);

  function clearLoadedFromUrlFlags() {
    sessionStorage.removeItem("cardLoadedFromUrl");
    sessionStorage.removeItem("loadedCardData");
    hasLoadedFromUrlRef.current = false;
  }

  return {
    form,
    setForm,
    isLoadingCard,
    editModeData,
    setEditModeData,
    currentTemplateConfig,
    clearLoadedFromUrlFlags,
  };
}
