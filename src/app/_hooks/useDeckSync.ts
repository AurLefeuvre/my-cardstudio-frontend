import { useState } from "react";
import { signIn } from "next-auth/react";
import type { Session } from "next-auth";
import type { CardFormData, UserDeck } from "@/types/card";
import type { EditModeData } from "./useCardForm";
import { generateHighResolutionCard } from "../_components/CardCanvas";
import {
  getDeckCards,
  addCardToDeck,
  updateCardInDeck,
} from "@/lib/actions/decks";

export type SavingNotification = {
  show: boolean;
  message: string;
  type: "loading" | "success" | "error";
};

const HIDDEN_NOTIFICATION: SavingNotification = {
  show: false,
  message: "",
  type: "loading",
};

export function getCardDataWithoutSelfie(formData: CardFormData): CardFormData {
  return {
    ...formData,
    picture: formData.isFace ? "" : formData.picture,
    isFace: false,
  };
}

// Shape expected by the addCardToDeck/updateCardInDeck actions - never persists generated image URLs.
function buildCardPayload(form: CardFormData) {
  return {
    title: form.title || "Untitled Card",
    description: form.description || "",
    creator: form.creator || "",
    picture: "",
    pictureX: form.pictureX || 0,
    pictureY: form.pictureY || 0,
    pictureZoom: form.pictureZoom || 1,
    pictureScale: form.pictureScale || 1,
    titleColor: form.titleColor || "#000000",
    textColor: form.textColor || "#000000",
    titleX: form.titleX || 0,
    titleY: form.titleY || 0,
    titleFontSize: form.titleFontSize || 64,
    cardFamily: form.cardFamily || "",
    cardFamilyColor: form.cardFamilyColor || "#000000",
    cardFamilyX: form.cardFamilyX || 0,
    cardFamilyY: form.cardFamilyY || 0,
    cardFamilyFontSize: form.cardFamilyFontSize || 64,
    descriptionX: form.descriptionX || 0,
    descriptionY: form.descriptionY || 0,
    descriptionFontSize: form.descriptionFontSize || 64,
    titleFormatting: form.titleFormatting || [],
    cardFamilyFormatting: form.cardFamilyFormatting || [],
    descriptionFormatting: form.descriptionFormatting || [],
    templateCard: form.templateCard || "",
    hueShift: form.hueShift || 0,
    saturationScale: form.saturationScale || 1,
    customElements: (form.customElements || []).map((element) => {
      let elementName: string | undefined;
      if (element.type === "image" && element.src) {
        const filename = element.src.split("/").pop() || "";
        elementName = filename.replace(/\.[^/.]+$/, "");
      }
      return { ...element, elementName };
    }),
  };
}

type Params = {
  session: Session | null;
  form: CardFormData | null;
  setForm: (
    updater:
      | CardFormData
      | null
      | ((prev: CardFormData | null) => CardFormData | null),
  ) => void;
  editModeData: EditModeData;
  setEditModeData: (data: EditModeData) => void;
  clearLoadedFromUrlFlags: () => void;
};

/**
 * Owns saving/updating a card against a deck: the "Save to deck" modal, the deck
 * metadata used as chat context, and applying chatbot-driven modifications.
 */
export function useDeckSync({
  session,
  form,
  setForm,
  editModeData,
  setEditModeData,
  clearLoadedFromUrlFlags,
}: Params) {
  const [currentDeckMetadata, setCurrentDeckMetadata] =
    useState<UserDeck | null>(null);
  const [isSaveToDeckModalOpen, setIsSaveToDeckModalOpen] = useState(false);
  const [savingNotification, setSavingNotification] =
    useState<SavingNotification>(HIDDEN_NOTIFICATION);

  function showNotification(
    notification: SavingNotification,
    hideAfterMs: number,
  ) {
    setSavingNotification(notification);
    setTimeout(() => setSavingNotification(HIDDEN_NOTIFICATION), hideAfterMs);
  }

  async function loadDeckMetadata(deckId: string) {
    try {
      const { deck, cards } = await getDeckCards(deckId);
      setCurrentDeckMetadata({
        ...deck,
        card_metadata: cards || [],
        user_email: session?.user?.email || "",
        user_id: session?.user?.id || "",
        coverUrl: "",
        illustrationCardIndex: 0,
        rules: {
          setup: [],
          turn_structure: [],
          win_conditions: [],
          lose_conditions: [],
          special_rules: [],
        },
        mechanics: [],
        design_philosophy: "",
      });
    } catch (error) {
      console.error("Error loading deck metadata:", error);
    }
  }

  function handleSaveCard() {
    if (!session) {
      signIn();
      return;
    }
    setIsSaveToDeckModalOpen(true);
  }

  async function handleSaveToDeck(deckId: string) {
    if (!session) {
      await signIn();
      return;
    }
    if (!form) {
      throw new Error("No card data to save");
    }

    setIsSaveToDeckModalOpen(false);
    setSavingNotification({
      show: true,
      message: "Saving card...",
      type: "loading",
    });

    try {
      const filteredForm = getCardDataWithoutSelfie(form);
      setForm(filteredForm);
      await new Promise((resolve) => setTimeout(resolve, 100));
      const cardImageBase64 = await generateHighResolutionCard();
      setForm(form);

      await addCardToDeck(
        deckId,
        buildCardPayload(filteredForm),
        cardImageBase64,
        currentDeckMetadata,
      );

      setEditModeData({ isEditing: false });
      setCurrentDeckMetadata(null);
      clearLoadedFromUrlFlags();
      showNotification(
        { show: true, message: "Card saved!", type: "success" },
        3000,
      );
    } catch (error) {
      console.error("Error saving card to deck:", error);
      showNotification(
        {
          show: true,
          message:
            error instanceof Error ? error.message : "Failed to save card",
          type: "error",
        },
        5000,
      );
    }
  }

  async function handleUpdateCard(deckId: string, cardId: string) {
    if (!session) {
      await signIn();
      return;
    }
    if (!form) {
      throw new Error("No card data to update");
    }

    setIsSaveToDeckModalOpen(false);
    setSavingNotification({
      show: true,
      message: "Updating card...",
      type: "loading",
    });

    try {
      const cardImageBase64 = await generateHighResolutionCard();

      await updateCardInDeck(
        deckId,
        cardId,
        buildCardPayload(form),
        cardImageBase64,
        currentDeckMetadata,
      );

      clearLoadedFromUrlFlags();
      showNotification(
        { show: true, message: "Card updated!", type: "success" },
        3000,
      );
    } catch (error) {
      console.error("Error updating card:", error);
      showNotification(
        {
          show: true,
          message:
            error instanceof Error ? error.message : "Failed to update card",
          type: "error",
        },
        5000,
      );
    }
  }

  // Applies a chatbot-driven modification to the live form and, if editing an existing
  // deck card, persists it to Firestore too.
  async function handleApplyCardModification(
    cardMetadata: Record<string, unknown>,
  ) {
    if (!form) {
      console.error("No form data to modify");
      return;
    }

    setForm((prevForm) =>
      prevForm ? ({ ...prevForm, ...cardMetadata } as CardFormData) : null,
    );

    if (!(
      editModeData.isEditing &&
      editModeData.originalCardId &&
      editModeData.originalDeckId
    )) {
      return;
    }

    try {
      await new Promise((resolve) => setTimeout(resolve, 100));
      const updatedForm = { ...form, ...cardMetadata } as CardFormData;
      const cardImageBase64 = await generateHighResolutionCard();

      await updateCardInDeck(
        editModeData.originalDeckId,
        editModeData.originalCardId,
        buildCardPayload(updatedForm),
        cardImageBase64,
        currentDeckMetadata,
      );
    } catch (error) {
      // Don't revert - the canvas modification is still applied, only the persisted copy failed.
      console.error("Error saving card modification to Firestore:", error);
    }
  }

  return {
    currentDeckMetadata,
    setCurrentDeckMetadata,
    loadDeckMetadata,
    isSaveToDeckModalOpen,
    setIsSaveToDeckModalOpen,
    savingNotification,
    handleSaveCard,
    handleSaveToDeck,
    handleUpdateCard,
    handleApplyCardModification,
  };
}
