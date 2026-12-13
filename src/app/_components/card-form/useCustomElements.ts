import type { RefObject } from "react";
import type { CardFormData, CustomElement } from "@/types/card";
import type { TemplateConfig } from "@/lib/templateConfigs";
import { clampToCanvasBounds } from "../card-canvas/clampToCanvasBounds";

function newElementId(): string {
  return Math.random().toString(36).slice(2, 9);
}

function scrollToBottom(scrollContainerRef: RefObject<HTMLDivElement | null>) {
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      scrollContainerRef.current?.scrollTo({
        top: scrollContainerRef.current.scrollHeight,
        behavior: "smooth",
      });
    });
  });
}

type Params = {
  local: CardFormData;
  setLocal: (updater: (prev: CardFormData) => CardFormData) => void;
  onChange: (next: CardFormData) => void;
  apply: <K extends keyof CardFormData>(key: K, val: CardFormData[K]) => void;
  selectedCategory: string;
  currentTemplateConfig: TemplateConfig | null;
  elementFiles: string[];
  scrollContainerRef: RefObject<HTMLDivElement | null>;
};

/** Adding, editing, nudging, duplicating and removing a card's custom (token/text) elements. */
export function useCustomElements({
  local,
  setLocal,
  onChange,
  apply,
  selectedCategory,
  currentTemplateConfig,
  elementFiles,
  scrollContainerRef,
}: Params) {
  function scrollToElement(elementId: string) {
    const elementDiv = document.getElementById(`custom-el-${elementId}`);
    const scrollContainer = scrollContainerRef.current;
    if (!elementDiv || !scrollContainer) return;

    const elementRect = elementDiv.getBoundingClientRect();
    const containerRect = scrollContainer.getBoundingClientRect();
    const elementTop =
      elementRect.top - containerRect.top + scrollContainer.scrollTop;

    const containerHeight = scrollContainer.clientHeight;
    const elementHeight = elementDiv.offsetHeight;
    const targetScrollTop =
      elementTop - containerHeight / 2 + elementHeight / 2;

    const maxScrollTop =
      scrollContainer.scrollHeight - scrollContainer.clientHeight;
    const finalScrollTop = Math.max(0, Math.min(targetScrollTop, maxScrollTop));

    scrollContainer.scrollTo({ top: finalScrollTop, behavior: "smooth" });

    elementDiv.style.backgroundColor = "#3A4154";
    elementDiv.style.transition = "background-color 0.3s ease";
    setTimeout(() => {
      elementDiv.style.backgroundColor = "";
    }, 1000);
  }

  function addCustomElement() {
    const id = newElementId();
    const newElement = clampToCanvasBounds({
      id,
      type: "image",
      x: 250,
      y: 1150,
      src: elementFiles[0] ? `/card-resources/elements/${elementFiles[0]}` : "",
      scale: 1,
      opacity: 1,
      overlaySize: 90,
      overlayColor: "#000000",
      hueShift: 0,
      saturationScale: 1,
      category: selectedCategory,
    } as CustomElement);

    apply("customElements", [...(local.customElements ?? []), newElement]);
    scrollToBottom(scrollContainerRef);
  }

  function addTextCustomElement() {
    // Use textColor/position from the current template config, or sensible defaults.
    const textColor =
      currentTemplateConfig?.defaultColors?.textColor || "#000000";
    const descZone = currentTemplateConfig?.zones?.descriptionZone;
    const baseX = descZone?.baseX || 701;
    const baseY = descZone?.baseY || 1650;
    const offsetX = descZone?.offsetX || 0;
    const offsetY = (descZone?.offsetY || 0) + 50;

    const newElement = clampToCanvasBounds({
      id: newElementId(),
      type: "text",
      x: baseX + offsetX,
      y: baseY + offsetY,
      text: "",
      fontSize: 80,
      color: textColor,
      bold: false,
      textAlign: "center",
      opacity: 1,
    } as CustomElement);

    apply("customElements", [...(local.customElements ?? []), newElement]);
    scrollToBottom(scrollContainerRef);
  }

  function updateCustomElement(id: string, changes: Partial<CustomElement>) {
    const items = (local.customElements ?? []).map((el) => {
      if (el.id !== id) return el;
      const updated = { ...el, ...changes };
      // Apply bounds checking only if position is being changed.
      return changes.x !== undefined || changes.y !== undefined
        ? clampToCanvasBounds(updated)
        : updated;
    });
    apply("customElements", items);
  }

  function removeCustomElement(id: string) {
    apply(
      "customElements",
      (local.customElements ?? []).filter((el) => el.id !== id),
    );
  }

  function copyCustomElement(id: string) {
    const element = (local.customElements ?? []).find((el) => el.id === id);
    if (!element) return;

    const newId = newElementId();
    const copiedElement = clampToCanvasBounds({
      ...element,
      id: newId,
      x: element.x + 20,
      y: element.y + 20,
    });
    apply("customElements", [...(local.customElements ?? []), copiedElement]);

    setTimeout(() => scrollToElement(newId), 100);
  }

  // Interval-driven (click-and-hold), so it must read the latest state rather than a
  // snapshot closed over when the hold started.
  function nudgeCustomElement(id: string, axis: "x" | "y", delta: number) {
    setLocal((prev) => {
      const items = (prev.customElements ?? []).map((el) => {
        if (el.id !== id) return el;
        return clampToCanvasBounds({ ...el, [axis]: el[axis] + delta });
      });
      const next = { ...prev, customElements: items };
      setTimeout(() => onChange(next), 0);
      return next;
    });
  }

  return {
    scrollToElement,
    addCustomElement,
    addTextCustomElement,
    updateCustomElement,
    removeCustomElement,
    copyCustomElement,
    nudgeCustomElement,
  };
}
