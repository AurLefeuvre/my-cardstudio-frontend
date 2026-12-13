"use client";

import CustomElementEditor from "./CustomElementEditor";
import type { CustomElement } from "@/types/card";

type Props = {
  customElements: CustomElement[];
  selectedCategory: string;
  setSelectedCategory: (category: string) => void;
  categorizedFiles: Record<string, string[]>;
  categories: string[];
  elementFiles: string[];
  addCustomElement: () => void;
  addTextCustomElement: () => void;
  updateCustomElement: (id: string, changes: Partial<CustomElement>) => void;
  removeCustomElement: (id: string) => void;
  copyCustomElement: (id: string) => void;
  nudgeCustomElement: (id: string, axis: "x" | "y", delta: number) => void;
};

/** The card's custom elements (tokens/images and free text labels): add buttons plus one editor per element. */
export default function CustomElementsSection({
  customElements,
  selectedCategory,
  setSelectedCategory,
  categorizedFiles,
  categories,
  elementFiles,
  addCustomElement,
  addTextCustomElement,
  updateCustomElement,
  removeCustomElement,
  copyCustomElement,
  nudgeCustomElement,
}: Props) {
  return (
    <div className="mt-6 border-t pt-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-base font-medium">Custom elements</span>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={addCustomElement}
            className="px-3 py-2 text-sm font-medium rounded-lg bg-gradient-to-r from-purple-500 to-purple-600 text-white cursor-pointer transition-all duration-300 ease-in-out hover:scale-110 hover:shadow-lg hover:shadow-purple-500/50 active:scale-95"
          >
            + Token
          </button>
          <button
            type="button"
            onClick={addTextCustomElement}
            className="px-3 py-2 text-sm font-medium rounded-lg bg-gradient-to-r from-blue-500 to-blue-600 text-white cursor-pointer transition-all duration-300 ease-in-out hover:scale-110 hover:shadow-lg hover:shadow-blue-500/50 active:scale-95"
          >
            + Text
          </button>
        </div>
      </div>
      <div className="space-y-3">
        {(customElements ?? []).map((el) => (
          <CustomElementEditor
            key={el.id}
            element={el}
            selectedCategory={selectedCategory}
            categorizedFiles={categorizedFiles}
            categories={categories}
            elementFiles={elementFiles}
            onUpdate={(changes) => updateCustomElement(el.id, changes)}
            onRemove={() => removeCustomElement(el.id)}
            onCopy={() => copyCustomElement(el.id)}
            onSelectCategory={setSelectedCategory}
            onNudge={(axis, delta) => nudgeCustomElement(el.id, axis, delta)}
          />
        ))}
      </div>
    </div>
  );
}
