"use client";

import React, { useEffect, useRef, useState, useImperativeHandle } from "react";
import ImageGenerationModal from "./ImageGenerationModal";
import TemplateSelector from "./card-form/TemplateSelector";
import TitleField from "./card-form/TitleField";
import CardFamilyField from "./card-form/CardFamilyField";
import DescriptionField from "./card-form/DescriptionField";
import ImageSection from "./card-form/ImageSection";
import CustomElementsSection from "./card-form/CustomElementsSection";
import { useTemplateCatalog } from "./card-form/useTemplateCatalog";
import { useElementCatalog } from "./card-form/useElementCatalog";
import { useWordFormatting } from "./card-form/useWordFormatting";
import { useCustomElements } from "./card-form/useCustomElements";
import { useColorFields } from "./card-form/useColorFields";
import { useTemplateDefaults } from "./card-form/useTemplateDefaults";
import type { CardFormData } from "@/types/card";

type CardFormProps = {
  value: CardFormData;
  onChange: (next: CardFormData) => void;
  onGenerateImage?: (prompt: string) => void;
  onTakePicture?: () => void;
  onImageModalStateChange?: (isOpen: boolean) => void;
  isImageGenerationModalOpen?: boolean;
};

export type CardFormRef = {
  scrollToElement: (elementId: string) => void;
  executeReset: () => void;
};

const CardForm = React.forwardRef<CardFormRef, CardFormProps>(function CardForm(
  {
    value,
    onChange,
    onGenerateImage,
    onTakePicture,
    onImageModalStateChange,
    isImageGenerationModalOpen: externalModalOpen,
  },
  ref,
) {
  const [local, setLocal] = useState<CardFormData>(value);
  const isSyncingRef = useRef(false); // Flag to prevent circular updates
  const colorContainerRef = useRef<HTMLDivElement>(null);

  function apply<K extends keyof CardFormData>(key: K, val: CardFormData[K]) {
    if (isSyncingRef.current) return;
    const next = { ...local, [key]: val } as CardFormData;
    setLocal(next);
    onChange(next);
  }

  function applyMany(updates: Partial<CardFormData>) {
    if (isSyncingRef.current) return;
    const next = { ...local, ...updates } as CardFormData;
    setLocal(next);
    onChange(next);
  }

  const { templateCards, templateCardsLowRes } = useTemplateCatalog();
  const {
    elementFiles,
    categorizedFiles,
    categories,
    selectedCategory,
    setSelectedCategory,
  } = useElementCatalog();
  const {
    titleInputRef,
    cardFamilyInputRef,
    descriptionTextareaRef,
    handleFormat,
  } = useWordFormatting({ local, apply, applyMany });
  const { pendingColors, setPendingColors, applyColorChange } = useColorFields({
    value,
    local,
    setLocal,
    onChange,
    clickOutsideRef: colorContainerRef,
  });
  const { currentTemplateConfig } = useTemplateDefaults({
    local,
    setLocal,
    onChange,
    setPendingColors,
  });

  const {
    scrollToElement,
    addCustomElement,
    addTextCustomElement,
    updateCustomElement,
    removeCustomElement,
    copyCustomElement,
    nudgeCustomElement,
  } = useCustomElements({
    local,
    setLocal,
    onChange,
    apply,
    selectedCategory,
    currentTemplateConfig,
    elementFiles,
    scrollContainerRef: colorContainerRef,
  });

  const [isImageGenerationModalOpen, setIsImageGenerationModalOpen] =
    useState(false);
  const modalOpen =
    externalModalOpen !== undefined
      ? externalModalOpen
      : isImageGenerationModalOpen;

  const handleOpenGenerateModal = () => {
    if (onImageModalStateChange) {
      onImageModalStateChange(true);
    } else {
      setIsImageGenerationModalOpen(true);
    }
  };

  const handleGenerateFromModal = async (prompt: string) => {
    if (onGenerateImage) {
      onGenerateImage(prompt);
    }

    // Small delay to ensure message is processed
    await new Promise((resolve) => setTimeout(resolve, 200));

    if (onImageModalStateChange) {
      onImageModalStateChange(false);
    } else {
      setIsImageGenerationModalOpen(false);
    }
  };

  const handleCloseModal = () => {
    if (onImageModalStateChange) {
      onImageModalStateChange(false);
    } else {
      setIsImageGenerationModalOpen(false);
    }
  };

  useImperativeHandle(
    ref,
    () => ({
      scrollToElement,
      executeReset: () => confirmReset(),
    }),
    [],
  );

  useEffect(() => {
    setLocal(value);
  }, [value]);

  function nudge<K extends keyof CardFormData>(key: K, delta: number) {
    setLocal((prev) => {
      const prevVal = (prev[key] as unknown as number) ?? 0;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any -- generic key, arithmetic result assignment
      const next = { ...prev, [key]: (prevVal + delta) as any } as CardFormData;
      // Schedule parent update after render to avoid setState during render warnings
      setTimeout(() => onChange(next), 0);
      return next;
    });
  }

  function confirmReset() {
    const next: CardFormData = {
      ...local,
      // Keep template selection, reset content and adjustments
      title: "",
      cardFamily: "",
      description: "",
      preview: "",
      creator: "",
      picture: "",
      pictureX: 0,
      pictureY: 0,
      pictureZoom: 1,
      pictureScale: 1,
      expansion: "",
      isFace: false,
      lastFaceDataUrl: undefined,
      customElements: [],
      titleColor: undefined,
      cardFamilyColor: undefined,
      textColor: undefined,
      titleX: 0,
      titleY: 0,
      titleFontSize: 64,
      cardFamilyX: 0,
      cardFamilyY: 0,
      cardFamilyFontSize: 64,
      descriptionX: 0,
      descriptionY: 0,
      descriptionFontSize: 64,
      hueShift: 0,
      saturationScale: 1,
      canvasScale: 1,
    };
    setPendingColors({
      titleColor: undefined,
      cardFamilyColor: undefined,
      textColor: undefined,
    });
    setLocal(next);
    onChange(next);
  }

  // Synchronize local state when value prop changes (for template selection from gallery)
  useEffect(() => {
    if (value.templateCard && value.templateCard !== local.templateCard) {
      isSyncingRef.current = true;
      setLocal(value);
      // Don't call onChange here - we're syncing FROM parent
      setTimeout(() => {
        isSyncingRef.current = false;
      }, 100);
    }
  }, [value]);

  // Auto-select the first template card if none selected (but only for new cards)
  // Skip if value.templateCard is set (coming from gallery)
  useEffect(() => {
    if (
      !value.templateCard &&
      !local.templateCard &&
      !local.title &&
      !local.description &&
      templateCards.length > 0
    ) {
      apply("templateCard", templateCards[0]);
    }
  }, [
    templateCards,
    value.templateCard,
    local.templateCard,
    local.title,
    local.description,
  ]);

  return (
    <div
      ref={colorContainerRef}
      className="flex h-full flex-col gap-3 overflow-y-auto"
    >
      <div className="space-y-3">
        <TemplateSelector
          local={local}
          apply={apply}
          templateCards={templateCards}
          templateCardsLowRes={templateCardsLowRes}
        />

        <TitleField
          local={local}
          apply={apply}
          inputRef={titleInputRef}
          onFormat={(type, val) => handleFormat("title", type, val)}
          color={pendingColors.titleColor ?? "#000000"}
          onColorChange={(val) => applyColorChange("titleColor", val)}
          onNudge={(axis, delta) =>
            nudge(axis === "x" ? "titleX" : "titleY", delta)
          }
        />

        <CardFamilyField
          local={local}
          apply={apply}
          inputRef={cardFamilyInputRef}
          onFormat={(type, val) => handleFormat("cardFamily", type, val)}
          color={pendingColors.cardFamilyColor ?? "#000000"}
          onColorChange={(val) => applyColorChange("cardFamilyColor", val)}
          onNudge={(axis, delta) =>
            nudge(axis === "x" ? "cardFamilyX" : "cardFamilyY", delta)
          }
        />

        <DescriptionField
          local={local}
          apply={apply}
          inputRef={descriptionTextareaRef}
          onFormat={(type, val) => handleFormat("description", type, val)}
          color={pendingColors.textColor ?? "#000000"}
          onColorChange={(val) => applyColorChange("textColor", val)}
          onNudge={(axis, delta) =>
            nudge(axis === "x" ? "descriptionX" : "descriptionY", delta)
          }
        />

        <ImageSection
          local={local}
          apply={apply}
          onNudge={(axis, delta) =>
            nudge(axis === "x" ? "pictureX" : "pictureY", delta)
          }
          onOpenGenerateModal={handleOpenGenerateModal}
          onTakePicture={onTakePicture}
        />

        <CustomElementsSection
          customElements={local.customElements ?? []}
          selectedCategory={selectedCategory}
          setSelectedCategory={setSelectedCategory}
          categorizedFiles={categorizedFiles}
          categories={categories}
          elementFiles={elementFiles}
          addCustomElement={addCustomElement}
          addTextCustomElement={addTextCustomElement}
          updateCustomElement={updateCustomElement}
          removeCustomElement={removeCustomElement}
          copyCustomElement={copyCustomElement}
          nudgeCustomElement={nudgeCustomElement}
        />
      </div>

      <ImageGenerationModal
        isOpen={modalOpen}
        onClose={handleCloseModal}
        onGenerate={handleGenerateFromModal}
        cardTitle={local.title || "Untitled Card"}
      />
    </div>
  );
});

export default CardForm;
