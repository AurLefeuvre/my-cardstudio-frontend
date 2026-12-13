"use client";

import { useState, useEffect } from "react";
import { CardFormData, CustomElement } from "@/types/card";

type FieldType =
  | "title"
  | "cardFamily"
  | "description"
  | "image"
  | "template"
  | "elements"
  | "editElement";

interface MobileFieldEditorProps {
  isOpen: boolean;
  field: FieldType;
  formData: CardFormData;
  onClose: () => void;
  onUpdate: (updates: Partial<CardFormData>) => void;
  onGenerateImage?: () => void;
  onImportFace?: () => void;
  onTakePicture?: () => void;
  templateCards?: string[];
  templateCardsLowRes?: Record<string, string>;
  elementCategories?: string[];
  categorizedElements?: Record<string, string[]>;
  onAddElement?: (element: CustomElement) => void;
  editingElementId?: string;
  onUpdateElement?: (
    elementId: string,
    updates: Partial<CustomElement>,
  ) => void;
  onDeleteElement?: (elementId: string) => void;
}

export default function MobileFieldEditor({
  isOpen,
  field,
  formData,
  onClose,
  onUpdate,
  onGenerateImage,
  onImportFace,
  onTakePicture,
  templateCards = [],
  templateCardsLowRes = {},
  elementCategories = [],
  categorizedElements = {},
  onAddElement,
  editingElementId,
  onUpdateElement,
  onDeleteElement,
}: MobileFieldEditorProps) {
  const [localValue, setLocalValue] = useState<Partial<CardFormData>>({});
  const [selectedCategory, setSelectedCategory] = useState<string>(
    elementCategories[0] || "Tokens",
  );
  const [selectedElement, setSelectedElement] = useState<string>("");
  const [localElementProps, setLocalElementProps] = useState<
    Partial<CustomElement>
  >({});

  useEffect(() => {
    if (isOpen) {
      setLocalValue({});
      setLocalElementProps({});
      if (field === "elements" && elementCategories.length > 0) {
        setSelectedCategory(elementCategories[0]);
        const firstCategoryElements =
          categorizedElements[elementCategories[0]] || [];
        setSelectedElement(firstCategoryElements[0] || "");
      }
      if (field === "editElement" && editingElementId) {
        const element = formData.customElements?.find(
          (el) => el.id === editingElementId,
        );
        if (element) {
          setLocalElementProps({ ...element });
        }
      }
    }
  }, [
    isOpen,
    field,
    elementCategories,
    categorizedElements,
    editingElementId,
    formData.customElements,
  ]);

  if (!isOpen) return null;

  const handleSave = () => {
    onUpdate(localValue);
    onClose();
  };

  const handleCancel = () => {
    setLocalValue({});
    onClose();
  };

  const getFieldTitle = () => {
    switch (field) {
      case "title":
        return "✏️ Title";
      case "cardFamily":
        return "🏷️ Card Family";
      case "description":
        return "📝 Description";
      case "image":
        return "🎨 Image";
      case "template":
        return "🃏 Template";
      case "elements":
        return "🎯 Add Element";
      case "editElement":
        return "⚙️ Edit Element";
      default:
        return "Edit";
    }
  };

  const renderField = () => {
    switch (field) {
      case "title":
        return (
          <div className="space-y-4">
            <label className="block">
              <span className="text-sm font-medium text-[#cfd7f2] mb-1 block">
                Title Text
              </span>
              <input
                type="text"
                className="w-full px-4 py-3 text-lg rounded-lg"
                value={localValue.title ?? formData.title ?? ""}
                onChange={(e) =>
                  setLocalValue({ ...localValue, title: e.target.value })
                }
                placeholder="Enter card title..."
                autoFocus
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-sm text-[#94a3b8] mb-1 block">
                  Font Size
                </span>
                <input
                  type="number"
                  min="20"
                  max="200"
                  step="2"
                  className="w-full px-3 py-2 rounded-lg"
                  value={
                    localValue.titleFontSize ?? formData.titleFontSize ?? 64
                  }
                  onChange={(e) =>
                    setLocalValue({
                      ...localValue,
                      titleFontSize: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="block">
                <span className="text-sm text-[#94a3b8] mb-1 block">Color</span>
                <div className="relative">
                  <input
                    type="color"
                    className="w-full h-10 rounded-lg cursor-pointer border border-[#28324a]"
                    value={
                      localValue.titleColor ?? formData.titleColor ?? "#000000"
                    }
                    onChange={(e) =>
                      setLocalValue({
                        ...localValue,
                        titleColor: e.target.value,
                      })
                    }
                  />
                </div>
              </label>
            </div>
          </div>
        );

      case "cardFamily":
        return (
          <div className="space-y-4">
            <label className="block">
              <span className="text-sm font-medium text-[#cfd7f2] mb-1 block">
                Card Family
              </span>
              <input
                type="text"
                className="w-full px-4 py-3 text-lg rounded-lg"
                value={localValue.cardFamily ?? formData.cardFamily ?? ""}
                onChange={(e) =>
                  setLocalValue({ ...localValue, cardFamily: e.target.value })
                }
                placeholder="Enter card family..."
                autoFocus
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-sm text-[#94a3b8] mb-1 block">
                  Font Size
                </span>
                <input
                  type="number"
                  min="20"
                  max="200"
                  step="2"
                  className="w-full px-3 py-2 rounded-lg"
                  value={
                    localValue.cardFamilyFontSize ??
                    formData.cardFamilyFontSize ??
                    64
                  }
                  onChange={(e) =>
                    setLocalValue({
                      ...localValue,
                      cardFamilyFontSize: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="block">
                <span className="text-sm text-[#94a3b8] mb-1 block">Color</span>
                <div className="relative">
                  <input
                    type="color"
                    className="w-full h-10 rounded-lg cursor-pointer border border-[#28324a]"
                    value={
                      localValue.cardFamilyColor ??
                      formData.cardFamilyColor ??
                      "#000000"
                    }
                    onChange={(e) =>
                      setLocalValue({
                        ...localValue,
                        cardFamilyColor: e.target.value,
                      })
                    }
                  />
                </div>
              </label>
            </div>
          </div>
        );

      case "description":
        return (
          <div className="space-y-4">
            <label className="block">
              <span className="text-sm font-medium text-[#cfd7f2] mb-1 block">
                Description
              </span>
              <textarea
                className="w-full px-4 py-3 text-base rounded-lg resize-none"
                rows={5}
                value={localValue.description ?? formData.description ?? ""}
                onChange={(e) =>
                  setLocalValue({ ...localValue, description: e.target.value })
                }
                placeholder="Enter card description..."
                autoFocus
              />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="text-sm text-[#94a3b8] mb-1 block">
                  Font Size
                </span>
                <input
                  type="number"
                  min="16"
                  max="120"
                  step="2"
                  className="w-full px-3 py-2 rounded-lg"
                  value={
                    localValue.descriptionFontSize ??
                    formData.descriptionFontSize ??
                    64
                  }
                  onChange={(e) =>
                    setLocalValue({
                      ...localValue,
                      descriptionFontSize: Number(e.target.value),
                    })
                  }
                />
              </label>
              <label className="block">
                <span className="text-sm text-[#94a3b8] mb-1 block">Color</span>
                <div className="relative">
                  <input
                    type="color"
                    className="w-full h-10 rounded-lg cursor-pointer border border-[#28324a]"
                    value={
                      localValue.textColor ?? formData.textColor ?? "#000000"
                    }
                    onChange={(e) =>
                      setLocalValue({
                        ...localValue,
                        textColor: e.target.value,
                      })
                    }
                  />
                </div>
              </label>
            </div>
          </div>
        );

      case "image":
        return (
          <div className="space-y-4">
            <p className="text-sm text-[#94a3b8] mb-4">
              Choose how to add an image to your card:
            </p>
            <div className="grid grid-cols-1 gap-3">
              <button
                onClick={() => {
                  onGenerateImage?.();
                  onClose();
                }}
                className="flex items-center gap-4 p-4 rounded-xl transition-all duration-300 border border-[#2a344a] hover:border-[#caa354]/50"
                style={{
                  background:
                    "linear-gradient(145deg, rgba(202,163,84,0.15), rgba(159,122,48,0.1))",
                }}
              >
                <span className="text-3xl">🎨</span>
                <div className="text-left">
                  <div className="font-medium text-[#caa354]">
                    Generate with AI
                  </div>
                  <div className="text-xs text-[#94a3b8]">
                    Create an image using AI
                  </div>
                </div>
              </button>
              <button
                onClick={() => {
                  onImportFace?.();
                  onClose();
                }}
                className="flex items-center gap-4 p-4 rounded-xl transition-all duration-300 border border-[#2a344a] hover:border-[#2a5db3]/50"
                style={{
                  background:
                    "linear-gradient(145deg, rgba(42,93,179,0.15), rgba(42,93,179,0.08))",
                }}
              >
                <span className="text-3xl">📷</span>
                <div className="text-left">
                  <div className="font-medium text-[#6b9fff]">Import Photo</div>
                  <div className="text-xs text-[#94a3b8]">
                    Upload from your device
                  </div>
                </div>
              </button>
              <button
                onClick={() => {
                  onTakePicture?.();
                  onClose();
                }}
                className="flex items-center gap-4 p-4 rounded-xl transition-all duration-300 border border-[#2a344a] hover:border-[#2f6f4f]/50"
                style={{
                  background:
                    "linear-gradient(145deg, rgba(47,111,79,0.15), rgba(47,111,79,0.08))",
                }}
              >
                <span className="text-3xl">📸</span>
                <div className="text-left">
                  <div className="font-medium text-[#5fba7d]">Take Selfie</div>
                  <div className="text-xs text-[#94a3b8]">Use your camera</div>
                </div>
              </button>
            </div>
          </div>
        );

      case "template":
        return (
          <div className="space-y-4">
            <p className="text-sm text-[#94a3b8] mb-2">
              Select a card template:
            </p>
            <div className="grid grid-cols-3 gap-2 max-h-[50vh] overflow-y-auto modern-scrollbar pr-1">
              {templateCards.map((template) => {
                const isSelected =
                  (localValue.templateCard ?? formData.templateCard) ===
                  template;
                const lowResUrl =
                  templateCardsLowRes[template] ||
                  `/card-resources/templates/low-res/${template}`;
                return (
                  <button
                    key={template}
                    onClick={() => {
                      setLocalValue({ ...localValue, templateCard: template });
                    }}
                    className={`relative aspect-[2/3] rounded-lg overflow-hidden border-2 transition-all duration-300 ${
                      isSelected
                        ? "border-[#caa354] ring-2 ring-[#caa354]/40 scale-[1.02]"
                        : "border-[#2a344a] hover:border-[#3a475f]"
                    }`}
                    style={{
                      boxShadow: isSelected
                        ? "0 4px 20px rgba(202,163,84,0.3), inset 0 0 20px rgba(202,163,84,0.1)"
                        : "0 4px 12px rgba(0,0,0,0.4)",
                    }}
                  >
                    <img
                      src={lowResUrl}
                      alt={template}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                    {isSelected && (
                      <div className="absolute inset-0 bg-[#caa354]/15 flex items-center justify-center">
                        <span className="text-2xl drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
                          ✓
                        </span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        );

      case "elements":
        const currentCategoryElements =
          categorizedElements[selectedCategory] || [];
        return (
          <div className="space-y-4">
            <div>
              <p className="text-sm text-[#94a3b8] mb-2">Category:</p>
              <div className="flex flex-wrap gap-2">
                {elementCategories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => {
                      setSelectedCategory(cat);
                      const catElements = categorizedElements[cat] || [];
                      setSelectedElement(catElements[0] || "");
                    }}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all duration-200 ${
                      selectedCategory === cat
                        ? "bg-[#22c55e]/20 border border-[#22c55e] text-[#6ee7b7]"
                        : "bg-[#1e293b] border border-[#334155] text-[#94a3b8] hover:border-[#475569]"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-sm text-[#94a3b8] mb-2">Select an element:</p>
              <div className="grid grid-cols-4 gap-2 max-h-[40vh] overflow-y-auto modern-scrollbar pr-1">
                {currentCategoryElements.map((element) => {
                  const isSelected = selectedElement === element;
                  return (
                    <button
                      key={element}
                      onClick={() => setSelectedElement(element)}
                      className={`relative aspect-square rounded-lg overflow-hidden border-2 transition-all duration-200 p-1 ${
                        isSelected
                          ? "border-[#22c55e] bg-[#22c55e]/10"
                          : "border-[#2a344a] hover:border-[#3a475f] bg-[#0f172a]"
                      }`}
                    >
                      <img
                        src={`/card-resources/elements/${element}`}
                        alt={element}
                        className="w-full h-full object-contain"
                        loading="lazy"
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <button
              onClick={() => {
                if (selectedElement && onAddElement) {
                  const newElement: CustomElement = {
                    id: Math.random().toString(36).slice(2, 9),
                    type: "image",
                    x: 250,
                    y: 1150,
                    src: `/card-resources/elements/${selectedElement}`,
                    scale: 1,
                    opacity: 1,
                    overlaySize: 90,
                    overlayColor: "#000000",
                    hueShift: 0,
                    saturationScale: 1,
                    category: selectedCategory,
                  };
                  onAddElement(newElement);
                  onClose();
                }
              }}
              disabled={!selectedElement}
              className={`w-full py-3 rounded-xl font-semibold transition-all duration-200 ${
                selectedElement
                  ? "bg-gradient-to-r from-[#22c55e] to-[#16a34a] text-white shadow-lg shadow-[#22c55e]/25 hover:shadow-[#22c55e]/40"
                  : "bg-[#1e293b] text-[#475569] cursor-not-allowed"
              }`}
            >
              + Add Element to Card
            </button>

            <p className="text-xs text-[#64748b] text-center mt-2 italic">
              💡 Double-tap on element to modify it
            </p>
          </div>
        );

      case "editElement": {
        const editingElement = formData.customElements?.find(
          (el) => el.id === editingElementId,
        );
        if (!editingElement)
          return <p className="text-[#94a3b8]">Element not found</p>;

        const isImageElement = editingElement.type === "image";

        const currentScale =
          localElementProps.scale ?? editingElement.scale ?? 1;
        const currentHueShift =
          localElementProps.hueShift ?? editingElement.hueShift ?? 0;
        const currentOverlayText =
          localElementProps.overlayText ?? editingElement.overlayText ?? "";
        const currentOverlayColor =
          localElementProps.overlayColor ??
          editingElement.overlayColor ??
          "#000000";
        const currentOverlaySize =
          localElementProps.overlaySize ?? editingElement.overlaySize ?? 90;

        return (
          <div className="space-y-4">
            {isImageElement && editingElement.src && (
              <div className="flex justify-center mb-4">
                <div className="w-24 h-24 rounded-lg bg-[#0f172a] border border-[#2a344a] p-2 flex items-center justify-center relative overflow-hidden">
                  <img
                    src={editingElement.src}
                    alt="Element"
                    className="max-w-full max-h-full object-contain transition-all duration-200"
                    style={{
                      transform: `scale(${Math.min(currentScale, 1.5)})`,
                      filter: `hue-rotate(${currentHueShift}deg)`,
                    }}
                  />
                  {currentOverlayText && (
                    <span
                      className="absolute font-bold pointer-events-none"
                      style={{
                        color: currentOverlayColor,
                        fontSize: `${Math.min(currentOverlaySize / 3, 24)}px`,
                        textShadow: "1px 1px 2px rgba(0,0,0,0.8)",
                      }}
                    >
                      {currentOverlayText}
                    </span>
                  )}
                </div>
              </div>
            )}

            {isImageElement && (
              <label className="block">
                <span className="text-sm text-[#94a3b8] mb-1 block">
                  Scale:{" "}
                  {(
                    localElementProps.scale ??
                    editingElement.scale ??
                    1
                  ).toFixed(2)}
                </span>
                <input
                  type="range"
                  min="0.2"
                  max="3"
                  step="0.1"
                  className="w-full h-2 bg-[#1e293b] rounded-lg appearance-none cursor-pointer accent-[#22c55e]"
                  value={localElementProps.scale ?? editingElement.scale ?? 1}
                  onChange={(e) =>
                    setLocalElementProps({
                      ...localElementProps,
                      scale: Number(e.target.value),
                    })
                  }
                />
              </label>
            )}

            {isImageElement && (
              <div className="space-y-3">
                <div className="flex gap-2 items-end">
                  <label className="flex-1">
                    <span className="text-sm text-[#94a3b8] mb-1 block">
                      Overlay Text
                    </span>
                    <input
                      type="text"
                      className="w-full px-3 py-2 rounded-lg"
                      value={currentOverlayText}
                      onChange={(e) =>
                        setLocalElementProps({
                          ...localElementProps,
                          overlayText: e.target.value,
                        })
                      }
                      placeholder="e.g. 3, +1, etc."
                    />
                  </label>
                  <label className="w-14">
                    <span className="text-sm text-[#94a3b8] mb-1 block">
                      Color
                    </span>
                    <input
                      type="color"
                      className="w-full h-10 rounded-lg cursor-pointer border border-[#28324a]"
                      value={currentOverlayColor}
                      onChange={(e) =>
                        setLocalElementProps({
                          ...localElementProps,
                          overlayColor: e.target.value,
                        })
                      }
                    />
                  </label>
                </div>
                {currentOverlayText && (
                  <div className="flex gap-2 items-end">
                    <label className="flex-1">
                      <span className="text-sm text-[#94a3b8] mb-1 block">
                        Text Size
                      </span>
                      <input
                        type="range"
                        min="20"
                        max="100"
                        step="5"
                        className="w-full h-2 bg-[#1e293b] rounded-lg appearance-none cursor-pointer accent-[#22c55e]"
                        value={currentOverlaySize}
                        onChange={(e) =>
                          setLocalElementProps({
                            ...localElementProps,
                            overlaySize: Number(e.target.value),
                          })
                        }
                      />
                    </label>
                    <input
                      type="number"
                      min="20"
                      max="100"
                      className="w-16 px-2 py-1 rounded-lg text-center text-sm"
                      value={currentOverlaySize}
                      onChange={(e) =>
                        setLocalElementProps({
                          ...localElementProps,
                          overlaySize: Math.min(
                            100,
                            Math.max(20, Number(e.target.value)),
                          ),
                        })
                      }
                    />
                  </div>
                )}
              </div>
            )}

            {isImageElement && (
              <label className="block">
                <span className="text-sm text-[#94a3b8] mb-1 block">
                  Hue Shift:{" "}
                  {localElementProps.hueShift ?? editingElement.hueShift ?? 0}°
                </span>
                <input
                  type="range"
                  min="0"
                  max="360"
                  step="1"
                  className="w-full h-2 bg-[#1e293b] rounded-lg appearance-none cursor-pointer accent-[#22c55e]"
                  value={
                    localElementProps.hueShift ?? editingElement.hueShift ?? 0
                  }
                  onChange={(e) =>
                    setLocalElementProps({
                      ...localElementProps,
                      hueShift: Number(e.target.value),
                    })
                  }
                />
              </label>
            )}

            {!isImageElement && (
              <>
                <label className="block">
                  <span className="text-sm text-[#94a3b8] mb-1 block">
                    Text
                  </span>
                  <input
                    type="text"
                    className="w-full px-3 py-2 rounded-lg"
                    value={localElementProps.text ?? editingElement.text ?? ""}
                    onChange={(e) =>
                      setLocalElementProps({
                        ...localElementProps,
                        text: e.target.value,
                      })
                    }
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-sm text-[#94a3b8] mb-1 block">
                      Font Size
                    </span>
                    <input
                      type="number"
                      min="12"
                      max="200"
                      className="w-full px-3 py-2 rounded-lg"
                      value={
                        localElementProps.fontSize ??
                        editingElement.fontSize ??
                        32
                      }
                      onChange={(e) =>
                        setLocalElementProps({
                          ...localElementProps,
                          fontSize: Number(e.target.value),
                        })
                      }
                    />
                  </label>
                  <label className="block">
                    <span className="text-sm text-[#94a3b8] mb-1 block">
                      Color
                    </span>
                    <input
                      type="color"
                      className="w-full h-10 rounded-lg cursor-pointer border border-[#28324a]"
                      value={
                        localElementProps.color ??
                        editingElement.color ??
                        "#000000"
                      }
                      onChange={(e) =>
                        setLocalElementProps({
                          ...localElementProps,
                          color: e.target.value,
                        })
                      }
                    />
                  </label>
                </div>
              </>
            )}

            <div className="flex gap-3 pt-2">
              <button
                onClick={() => {
                  if (onUpdateElement && editingElementId) {
                    onUpdateElement(editingElementId, localElementProps);
                    onClose();
                  }
                }}
                className="flex-1 py-3 rounded-xl font-semibold bg-gradient-to-r from-[#22c55e] to-[#16a34a] text-white shadow-lg shadow-[#22c55e]/25"
              >
                ✓ Save Changes
              </button>
              <button
                onClick={() => {
                  if (onDeleteElement && editingElementId) {
                    onDeleteElement(editingElementId);
                    onClose();
                  }
                }}
                className="px-4 py-3 rounded-xl font-semibold bg-gradient-to-r from-[#dc2626] to-[#b91c1c] text-white shadow-lg shadow-[#dc2626]/25"
              >
                🗑️
              </button>
            </div>
          </div>
        );
      }

      default:
        return null;
    }
  };

  // These fields have their own action buttons
  const showActionButtons =
    field !== "image" && field !== "elements" && field !== "editElement";

  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-end animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleCancel();
      }}
    >
      <div
        className="w-full rounded-t-2xl p-5 max-h-[85vh] overflow-y-auto animate-in slide-in-from-bottom duration-300 panel border-t-2 border-[#caa354]/30"
        style={{
          background:
            "linear-gradient(145deg, rgba(21,27,42,0.98), rgba(16,22,36,0.98))",
          boxShadow:
            "0 -10px 40px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.04), inset 0 0 30px rgba(202,163,84,0.08)",
        }}
      >
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-xl font-title text-[#caa354] drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]">
            {getFieldTitle()}
          </h3>
          <button
            onClick={handleCancel}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-[#3a475f] hover:bg-[#526382] text-slate-400 hover:text-white transition-all duration-200 border border-[#2a344a]"
          >
            ✕
          </button>
        </div>

        {renderField()}

        {showActionButtons && (
          <div className="flex gap-3 mt-6 pt-4 border-t border-[#2a344a]">
            <button
              onClick={handleSave}
              className="flex-1 btn btn-primary text-base py-3"
            >
              ✓ OK
            </button>
            <button onClick={handleCancel} className="btn text-base py-3 px-6">
              Cancel
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
