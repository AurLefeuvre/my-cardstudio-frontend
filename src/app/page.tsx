"use client";

import { useEffect, useRef, useState } from "react";
import { useSession, signIn } from "next-auth/react";
import CardForm, { type CardFormRef } from "./_components/CardForm";
import CardCanvas, {
  generateHighResolutionCard,
} from "./_components/CardCanvas";
import ImageChoiceDialog from "./_components/ImageChoiceDialog";
import FaceImportModal from "./_components/FaceImportModal";
import SaveToDeckModal from "./_components/SaveToDeckModal";
import FantasyActionBar from "./_components/FantasyActionBar";
import ChatPanel from "@/components/ChatPanel";
import ChatClearButton from "@/components/ChatClearButton";
import MobileFieldEditor from "./_components/MobileFieldEditor";
import ModernSelect from "./_components/ModernSelect";
import type { CardFormData } from "@/types/card";
import { useAssistant } from "@/contexts/AssistantContext";
import { useCardForm } from "./_hooks/useCardForm";
import { useDeckSync, getCardDataWithoutSelfie } from "./_hooks/useDeckSync";
import { useImageGeneration } from "./_hooks/useImageGeneration";
import { useMobileEditor } from "./_hooks/useMobileEditor";
import { useUserMemory } from "./_hooks/useUserMemory";

export default function Home() {
  const { data: session } = useSession();
  const { setCardData, setOnApplySuggestion, setOnGenerateImageRequest } =
    useAssistant();
  const cardFormRef = useRef<CardFormRef>(null);

  const {
    form,
    setForm,
    isLoadingCard,
    editModeData,
    setEditModeData,
    currentTemplateConfig,
    clearLoadedFromUrlFlags,
  } = useCardForm();
  const deckSync = useDeckSync({
    session,
    form,
    setForm,
    editModeData,
    setEditModeData,
    clearLoadedFromUrlFlags,
  });
  const imageGen = useImageGeneration({ session, setForm });
  const mobileEditor = useMobileEditor();
  const { userMemory, setUserMemory } = useUserMemory(session);

  const [isGeneratingHighRes, setIsGeneratingHighRes] = useState(false);
  const [showResetConfirmation, setShowResetConfirmation] = useState(false);

  // Load the deck's metadata (used as chat context) once we know we're editing one of its cards.
  useEffect(() => {
    if (editModeData.isEditing && editModeData.originalDeckId) {
      deckSync.loadDeckMetadata(editModeData.originalDeckId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editModeData.originalDeckId]);

  const { setIsFaceModalOpen } = imageGen;
  useEffect(() => {
    if (form) {
      setCardData(form);
      setOnApplySuggestion(() => (partial: Partial<CardFormData>) => {
        setForm((f) => (f ? { ...f, ...partial } : null));
      });
      setOnGenerateImageRequest(() => () => {
        setIsFaceModalOpen(true);
      });
    }
  }, [
    form,
    setCardData,
    setOnApplySuggestion,
    setOnGenerateImageRequest,
    setForm,
    setIsFaceModalOpen,
  ]);

  function handleElementSelected(elementId: string) {
    cardFormRef.current?.scrollToElement(elementId);
  }

  async function handleDownloadCard() {
    if (!session) {
      await signIn();
      return;
    }
    if (isGeneratingHighRes) return;
    if (!form) {
      console.error("No card data available for download");
      return;
    }

    setIsGeneratingHighRes(true);
    try {
      const filteredForm = getCardDataWithoutSelfie(form);
      const originalForm = form;
      setForm(filteredForm);
      await new Promise((resolve) => setTimeout(resolve, 100));

      const highResUrl = await generateHighResolutionCard();
      setForm(originalForm);

      const link = document.createElement("a");
      const title = form.title?.trim() || "card";
      const creator = form.creator?.trim() || "";
      let fileName = title || "card";
      if (creator) fileName += "_" + creator.split(" ")[0];
      fileName = fileName.replace(/\s+/g, "_") + ".png";
      link.download = fileName;
      link.href = highResUrl;
      link.click();
    } catch (error) {
      console.error("Error generating high-res card:", error);
    } finally {
      setIsGeneratingHighRes(false);
    }
  }

  async function getCardAsBase64(): Promise<string> {
    const canvas = document.querySelector(
      "[data-card-canvas]",
    ) as HTMLCanvasElement;
    if (!canvas) throw new Error("Canvas not found");

    const tempCanvas = document.createElement("canvas");
    const tempCtx = tempCanvas.getContext("2d");
    if (!tempCtx) throw new Error("Canvas not found");

    // Lower resolution version for chat (reduce size by 50%)
    tempCanvas.width = canvas.width * 0.5;
    tempCanvas.height = canvas.height * 0.5;
    tempCtx.drawImage(canvas, 0, 0, tempCanvas.width, tempCanvas.height);
    return tempCanvas.toDataURL("image/png");
  }

  function handleReset() {
    setShowResetConfirmation(true);
  }

  function confirmReset() {
    cardFormRef.current?.executeReset();
    setEditModeData({ isEditing: false });
    deckSync.setCurrentDeckMetadata(null);
    clearLoadedFromUrlFlags();
    setShowResetConfirmation(false);
  }

  // Scroll to show newly-added content.
  useEffect(() => {
    if (!form) return;
    const pane = document.getElementById("properties-scroll");
    if (!pane) return;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        pane.scrollTo({ top: pane.scrollHeight, behavior: "smooth" });
      });
    });
  }, [form?.customElements?.length]);

  // Ensure the canvas area is scrolled into view when adding elements
  useEffect(() => {
    const canvasPanel = document.getElementById("canvas-panel");
    if (!canvasPanel) return;
    requestAnimationFrame(() => {
      canvasPanel.scrollTo({
        top: canvasPanel.scrollHeight,
        behavior: "smooth",
      });
    });
  }, [form?.customElements?.length]);

  return (
    <div className="min-h-screen">
      <div
        className={`grid grid-cols-1 gap-4 ${imageGen.isImageGenerationModalOpen ? "lg:grid-cols-7" : "lg:grid-cols-11"}`}
      >
        <div className="hidden lg:block order-3 lg:order-1 lg:col-span-4 h-[80vh] panel p-4">
          <h2 className="text-lg font-title mb-3">Properties</h2>
          <div
            id="properties-scroll"
            className="h-[calc(100%-2rem)] overflow-y-auto overflow-x-hidden modern-scrollbar"
          >
            {isLoadingCard || !form ? (
              <div className="flex items-center justify-center h-64">
                <div className="text-slate-400">
                  {isLoadingCard ? "Loading card data..." : "Initializing..."}
                </div>
              </div>
            ) : (
              <CardForm
                key={form.templateCard || "no-template"} // Force remount when template changes
                ref={cardFormRef}
                value={form}
                onChange={(newForm) => setForm(newForm)}
                onGenerateImage={imageGen.handleGenerateFromCardForm}
                onTakePicture={imageGen.handleTakePictureFromCardForm}
                onImageModalStateChange={imageGen.handleImageModalStateChange}
                isImageGenerationModalOpen={imageGen.isImageGenerationModalOpen}
              />
            )}
          </div>
        </div>

        <div
          className={`order-1 lg:order-2 min-h-[55vh] flex flex-col gap-3 relative ${imageGen.isImageGenerationModalOpen ? "lg:col-span-3" : "lg:col-span-3"}`}
        >
          <div className="lg:hidden mobile-template-selector">
            <div className="flex gap-3 items-end">
              <label className="flex-1 text-sm font-medium text-[#cfd7f2]">
                <span className="mb-1 block px-1">Template</span>
                <ModernSelect
                  value={form?.templateCard ?? ""}
                  onChange={(v) =>
                    setForm((f) =>
                      f ? { ...f, templateCard: v || undefined } : null,
                    )
                  }
                  options={mobileEditor.templateCards.map((card) => ({
                    value: card,
                    label: (
                      <div className="flex items-center gap-2">
                        <img
                          alt={card}
                          className="h-12 w-20 object-contain border border-[#2a344a] rounded"
                          src={
                            mobileEditor.templateCardsLowRes[card] ||
                            `/card-resources/templates/${card}`
                          }
                          loading="lazy"
                        />
                        <span className="text-xs">
                          {card.replace(/\.[^.]+$/, "")}
                        </span>
                      </div>
                    ),
                  }))}
                  placeholder={
                    <span className="text-xs opacity-70">Select...</span>
                  }
                  className="w-full"
                />
              </label>
              <div className="flex flex-col gap-1 w-24">
                <label className="text-sm font-medium text-[#cfd7f2]">
                  <span className="block px-1 text-xs text-center">Color</span>
                  <input
                    type="range"
                    min="0"
                    max="360"
                    step="5"
                    className="w-full h-2 bg-[#1e293b] rounded-lg appearance-none cursor-pointer accent-[#22c55e]"
                    value={form?.hueShift ?? 0}
                    onChange={(e) =>
                      setForm((f) =>
                        f ? { ...f, hueShift: Number(e.target.value) } : null,
                      )
                    }
                  />
                </label>
                <label className="text-sm font-medium text-[#cfd7f2]">
                  <span className="block px-1 text-xs text-center">
                    Intensity
                  </span>
                  <input
                    type="range"
                    min="0.5"
                    max="2.0"
                    step="0.1"
                    className="w-full h-2 bg-[#1e293b] rounded-lg appearance-none cursor-pointer accent-[#22c55e]"
                    value={form?.saturationScale ?? 1.0}
                    onChange={(e) =>
                      setForm((f) =>
                        f
                          ? { ...f, saturationScale: Number(e.target.value) }
                          : null,
                      )
                    }
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="lg:hidden absolute left-0 top-[55%] -translate-y-1/2 flex flex-col gap-1 z-20">
            <button
              onClick={() => mobileEditor.openMobileEditor("title")}
              className={`mobile-edit-btn ${mobileEditor.lastActiveField === "title" ? "mobile-edit-btn-active" : ""}`}
              title="Edit Title"
            >
              ✏️
            </button>
            <button
              onClick={() => mobileEditor.openMobileEditor("cardFamily")}
              className={`mobile-edit-btn ${mobileEditor.lastActiveField === "cardFamily" ? "mobile-edit-btn-active" : ""}`}
              title="Edit Family"
            >
              🏷️
            </button>
            <button
              onClick={() => mobileEditor.openMobileEditor("description")}
              className={`mobile-edit-btn ${mobileEditor.lastActiveField === "description" ? "mobile-edit-btn-active" : ""}`}
              title="Edit Description"
            >
              📝
            </button>
            <button
              onClick={() => mobileEditor.openMobileEditor("elements")}
              className={`mobile-edit-btn ${mobileEditor.lastActiveField === "elements" ? "mobile-edit-btn-active" : ""}`}
              title="Add Elements"
            >
              🎯
            </button>
            <button
              onClick={() => mobileEditor.openMobileEditor("image")}
              className={`mobile-edit-btn ${mobileEditor.lastActiveField === "image" ? "mobile-edit-btn-active" : ""}`}
              title="Generate Image"
            >
              ✨
            </button>
            <button
              onClick={() =>
                document
                  .getElementById("ai-assistant-panel")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
              className="mobile-edit-btn mt-4"
              title="Go to AI Assistant"
            >
              <img
                src="/assets/assistant.png"
                alt="AI"
                className="w-6 h-6 object-contain"
              />
            </button>
          </div>

          <div
            id="canvas-panel"
            className="card-frame p-2 flex-1 flex items-center justify-center overflow-auto"
          >
            <div className="w-fit flex items-center justify-center">
              {form ? (
                <CardCanvas
                  data={form}
                  canvasMode={form.canvasMode}
                  onUpdateCustomElements={(next) =>
                    setForm((f) =>
                      f ? { ...f, customElements: next ?? [] } : null,
                    )
                  }
                  onUpdateBuiltInTextOffsets={(next) =>
                    setForm((f) => (f ? { ...f, ...next } : null))
                  }
                  onUpdatePictureOffsets={(next) =>
                    setForm((f) =>
                      f
                        ? {
                            ...f,
                            pictureX: (f.pictureX ?? 0) + (next.pictureX ?? 0),
                            pictureY: (f.pictureY ?? 0) + (next.pictureY ?? 0),
                          }
                        : null,
                    )
                  }
                  onElementSelected={handleElementSelected}
                  onElementDoubleClick={mobileEditor.editElement}
                  onGenerateImageFromSelfie={
                    imageGen.handleOpenImageGenerationModal
                  }
                />
              ) : (
                <div className="text-slate-400">Initializing canvas...</div>
              )}
            </div>
          </div>
          <FantasyActionBar
            onReset={handleReset}
            onSaveCard={deckSync.handleSaveCard}
            onDownload={handleDownloadCard}
            disabledDownload={isGeneratingHighRes}
          />
        </div>

        {!imageGen.isImageGenerationModalOpen && (
          <div
            id="ai-assistant-panel"
            className="order-2 lg:order-3 lg:col-span-4 h-[80vh] panel p-4 relative"
          >
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-title">AI Assistant</h2>
              <ChatClearButton />
            </div>

            <div className="lg:hidden absolute left-0 top-16 z-20">
              <button
                onClick={() =>
                  document
                    .querySelector(".mobile-template-selector")
                    ?.scrollIntoView({ behavior: "smooth" })
                }
                className="mobile-edit-btn"
                title="Go to Card"
              >
                ⬆️
              </button>
            </div>
            <div className="h-[calc(100%-2rem)] overflow-y-auto modern-scrollbar">
              {form ? (
                <ChatPanel
                  onApplySuggestion={(partial) =>
                    setForm((f) =>
                      f
                        ? { ...f, ...(partial as Partial<CardFormData>) }
                        : null,
                    )
                  }
                  onGenerateImageRequest={imageGen.handleGenerateFromFace}
                  cardData={form}
                  context="card-creator"
                  externalMessage={imageGen.externalMessageForChat}
                  onExternalMessageProcessed={
                    imageGen.handleExternalMessageProcessed
                  }
                  currentCardId={editModeData.originalCardId}
                  currentDeckMetadata={deckSync.currentDeckMetadata}
                  imageGenerationSource={imageGen.imageGenerationSource}
                  messageRunButton={imageGen.messageRunButton}
                  userMemory={userMemory}
                  onUserMemoryUpdate={setUserMemory}
                  onGetCardBase64={getCardAsBase64}
                  onApplyCardModification={deckSync.handleApplyCardModification}
                  currentTemplateConfig={currentTemplateConfig}
                />
              ) : (
                <div className="text-slate-400 p-4">
                  Initializing assistant...
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <ImageChoiceDialog
        open={imageGen.dialogOpen}
        images={imageGen.choices}
        onSelect={(url) => {
          setForm((f) => (f ? { ...f, picture: url, isFace: false } : null));
          imageGen.setDialogOpen(false);
        }}
        onOpenChange={imageGen.setDialogOpen}
      />
      <FaceImportModal
        open={imageGen.isFaceModalOpen}
        onOpenChange={imageGen.setIsFaceModalOpen}
        onSelectFile={(file) => imageGen.handleUploadLocal(file, true)}
      />

      <SaveToDeckModal
        isOpen={deckSync.isSaveToDeckModalOpen}
        onClose={() => deckSync.setIsSaveToDeckModalOpen(false)}
        onSave={deckSync.handleSaveToDeck}
        onUpdate={deckSync.handleUpdateCard}
        cardTitle={form?.title || "Untitled Card"}
        editMode={editModeData.isEditing}
        originalCardId={editModeData.originalCardId}
        originalDeckId={editModeData.originalDeckId}
      />

      {/* Reset Confirmation Modal - rendered at top level for mobile visibility */}
      {showResetConfirmation && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
          <div
            className="rounded-lg p-6 max-w-sm mx-4 shadow-xl border"
            style={{ backgroundColor: "#3A4154" }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-semibold mb-3 text-white">
              Confirm Reset
            </h3>
            <p className="text-gray-300 mb-6">
              Are you sure you want to reset the template? This will clear all
              your current settings and create a new card.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={() => setShowResetConfirmation(false)}
                className="px-4 py-2 text-sm rounded border border-gray-500 text-gray-300 hover:bg-gray-600 hover:text-white transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmReset}
                className="px-4 py-2 text-sm rounded bg-red-600 text-white hover:bg-red-700 transition-colors cursor-pointer"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {deckSync.savingNotification.show && (
        <div className="fixed bottom-4 right-4 z-50 animate-in slide-in-from-bottom-5">
          <div
            className={`
            px-3 py-2 rounded-md shadow-lg border flex items-center gap-2 text-sm
            ${deckSync.savingNotification.type === "loading" ? "bg-blue-900/95 border-blue-700 text-blue-100" : ""}
            ${deckSync.savingNotification.type === "success" ? "bg-emerald-900/95 border-emerald-700 text-emerald-100" : ""}
            ${deckSync.savingNotification.type === "error" ? "bg-red-900/95 border-red-700 text-red-100" : ""}
          `}
          >
            {deckSync.savingNotification.type === "loading" && (
              <svg
                className="animate-spin h-4 w-4"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
            )}
            {deckSync.savingNotification.type === "success" && (
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 13l4 4L19 7"
                />
              </svg>
            )}
            {deckSync.savingNotification.type === "error" && (
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            )}
            <span className="font-medium">
              {deckSync.savingNotification.message}
            </span>
          </div>
        </div>
      )}

      <MobileFieldEditor
        isOpen={mobileEditor.mobileEditorOpen}
        field={mobileEditor.mobileEditField}
        formData={form || ({} as CardFormData)}
        onClose={() => {
          mobileEditor.setMobileEditorOpen(false);
          mobileEditor.setEditingElementId(undefined);
        }}
        onUpdate={(updates) => {
          setForm((f) => (f ? { ...f, ...updates } : null));
          mobileEditor.setMobileEditorOpen(false);
        }}
        onGenerateImage={() => {
          mobileEditor.setMobileEditorOpen(false);
          imageGen.setIsImageGenerationModalOpen(true);
        }}
        onImportFace={() => {
          mobileEditor.setMobileEditorOpen(false);
          imageGen.setIsFaceModalOpen(true);
        }}
        onTakePicture={() => {
          mobileEditor.setMobileEditorOpen(false);
          imageGen.handleTakePictureFromCardForm();
        }}
        templateCards={mobileEditor.templateCards}
        templateCardsLowRes={mobileEditor.templateCardsLowRes}
        elementCategories={mobileEditor.elementCategories}
        categorizedElements={mobileEditor.categorizedElements}
        onAddElement={(newElement) => {
          setForm((f) =>
            f
              ? {
                  ...f,
                  customElements: [...(f.customElements || []), newElement],
                }
              : null,
          );
        }}
        editingElementId={mobileEditor.editingElementId}
        onUpdateElement={(elementId, updates) => {
          setForm((f) => {
            if (!f) return null;
            const updatedElements = (f.customElements || []).map((el) =>
              el.id === elementId ? { ...el, ...updates } : el,
            );
            return { ...f, customElements: updatedElements };
          });
        }}
        onDeleteElement={(elementId) => {
          setForm((f) => {
            if (!f) return null;
            const filteredElements = (f.customElements || []).filter(
              (el) => el.id !== elementId,
            );
            return { ...f, customElements: filteredElements };
          });
        }}
      />
    </div>
  );
}
