import { useState } from "react";
import { signIn } from "next-auth/react";
import type { Session } from "next-auth";
import type { CardFormData } from "@/types/card";

export type ImageGenerationSource =
  "canvas-image-button" | "canvas-selfie-button" | "chat-message";

type Params = {
  session: Session | null;
  setForm: (
    updater:
      | CardFormData
      | null
      | ((prev: CardFormData | null) => CardFormData | null),
  ) => void;
};

/**
 * Owns the card-editor's image flows: generating from a selfie/prompt (via the chat
 * panel), uploading a local image, and the face-import / image-generation modals.
 */
export function useImageGeneration({ session, setForm }: Params) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [choices, setChoices] = useState<string[]>([]);
  const [isFaceModalOpen, setIsFaceModalOpen] = useState(false);
  const [isImageGenerationModalOpen, setIsImageGenerationModalOpen] =
    useState(false);
  const [imageGenerationSource, setImageGenerationSource] =
    useState<ImageGenerationSource>("chat-message");
  const [messageRunButton, setMessageRunButton] = useState<string>("chat-send");
  const [externalMessageForChat, setExternalMessageForChat] =
    useState<string>("");

  async function handleGenerateFromFace(prompt: string) {
    if (!session) {
      await signIn();
      return;
    }
    setImageGenerationSource("canvas-selfie-button");
    const res = await fetch("/api/image", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt }),
    });
    const data = await res.json();
    setChoices(data.urls ?? []);
    setDialogOpen(true);
  }

  async function handleUploadLocal(file: File, isFace: boolean = false) {
    if (!session) {
      await signIn();
      return;
    }

    if (!isFace) {
      const reader = new FileReader();
      reader.onload = () =>
        setForm((f) =>
          f ? { ...f, picture: String(reader.result), isFace: false } : null,
        );
      reader.readAsDataURL(file);
      return;
    }

    try {
      const { resizeImageToBase64 } = await import("../../utils/imageUtils");
      const resizedBase64 = await resizeImageToBase64(file, 512);
      setForm((f) =>
        f
          ? {
              ...f,
              picture: resizedBase64,
              isFace: true,
              lastFaceDataUrl: resizedBase64,
              pictureX: 0,
              pictureY: 0,
              pictureZoom: 1,
              pictureScale: 1,
            }
          : null,
      );
    } catch (error) {
      console.error("Erreur lors du redimensionnement de l'image:", error);
      const reader = new FileReader();
      reader.onload = () =>
        setForm((f) =>
          f
            ? {
                ...f,
                picture: String(reader.result),
                isFace: true,
                lastFaceDataUrl: String(reader.result),
                pictureX: 0,
                pictureY: 0,
                pictureZoom: 1,
                pictureScale: 1,
              }
            : null,
        );
      reader.readAsDataURL(file);
    }
  }

  // Triggered after the user fills in card details in CardForm: hands the prompt to the
  // chat panel as if the user had typed it, so the usual chat-driven generation flow runs.
  function handleGenerateFromCardForm(prompt: string) {
    if (!session) {
      signIn();
      return;
    }
    setImageGenerationSource("canvas-image-button");
    setMessageRunButton("canvas-image-button");
    setExternalMessageForChat("");
    setTimeout(() => setExternalMessageForChat(prompt), 10);
  }

  // Opens the generation modal directly (CardCanvas already validated the title is set).
  function handleOpenImageGenerationModal() {
    if (!session) {
      signIn();
      return;
    }
    setImageGenerationSource("canvas-selfie-button");
    setMessageRunButton("canvas-selfie-button");
    setIsImageGenerationModalOpen(true);
  }

  function handleImageModalStateChange(isOpen: boolean) {
    if (isOpen && !session) {
      signIn();
      return;
    }
    setIsImageGenerationModalOpen(isOpen);
  }

  function handleTakePictureFromCardForm() {
    if (!session) {
      signIn();
      return;
    }
    setIsFaceModalOpen(true);
  }

  function handleExternalMessageProcessed() {
    setExternalMessageForChat("");
    setImageGenerationSource("chat-message");
    setMessageRunButton("chat-send");
  }

  return {
    dialogOpen,
    setDialogOpen,
    choices,
    isFaceModalOpen,
    setIsFaceModalOpen,
    isImageGenerationModalOpen,
    setIsImageGenerationModalOpen,
    imageGenerationSource,
    messageRunButton,
    externalMessageForChat,
    handleGenerateFromFace,
    handleUploadLocal,
    handleGenerateFromCardForm,
    handleOpenImageGenerationModal,
    handleImageModalStateChange,
    handleTakePictureFromCardForm,
    handleExternalMessageProcessed,
  };
}
