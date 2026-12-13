import { useEffect, useRef } from "react";
import type { CardFormData, WordFormatting } from "@/types/card";

export type FormattableField = "title" | "cardFamily" | "description";

const FIELD_KEY: Record<
  FormattableField,
  "titleFormatting" | "cardFamilyFormatting" | "descriptionFormatting"
> = {
  title: "titleFormatting",
  cardFamily: "cardFamilyFormatting",
  description: "descriptionFormatting",
};

/** Removes formatting entries whose word no longer matches the current text (word edited/removed). */
export function cleanFormattingMetadata(
  text: string,
  formattingArray: WordFormatting[] | undefined,
): WordFormatting[] {
  if (!formattingArray || formattingArray.length === 0) return [];
  const words = text.split(/\s+/).filter((w) => w);
  return formattingArray.filter(
    (f) =>
      f.wordIndex >= 0 &&
      f.wordIndex < words.length &&
      words[f.wordIndex] === f.text,
  );
}

/** Finds which word(s) a text selection spans, by index into the whitespace-split text. */
export function getWordInfoFromSelection(
  text: string,
  selectionStart: number,
  selectionEnd: number,
) {
  const words = text.split(/\s+/).filter((w) => w);
  let currentSearchPos = 0;
  let selectedWordIndex = -1;
  let selectedWordText = "";

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const wordStartPos = text.indexOf(word, currentSearchPos);
    const wordEndPos = wordStartPos + word.length;

    if (wordEndPos > selectionStart && wordStartPos < selectionEnd) {
      if (selectedWordIndex === -1) {
        selectedWordIndex = i;
        selectedWordText = word;
      } else {
        selectedWordText += " " + word;
      }
    }
    currentSearchPos = wordEndPos;
  }

  return { wordIndex: selectedWordIndex, text: selectedWordText };
}

type Params = {
  local: CardFormData;
  apply: <K extends keyof CardFormData>(key: K, val: CardFormData[K]) => void;
  applyMany: (updates: Partial<CardFormData>) => void;
};

/** Per-word bold/italic/color formatting for the title, card family and description fields. */
export function useWordFormatting({ local, apply, applyMany }: Params) {
  const titleInputRef = useRef<HTMLInputElement>(null);
  const cardFamilyInputRef = useRef<HTMLInputElement>(null);
  const descriptionTextareaRef = useRef<HTMLTextAreaElement>(null);

  function fieldFormatting(
    field: FormattableField,
  ): WordFormatting[] | undefined {
    if (field === "title") return local.titleFormatting;
    if (field === "cardFamily") return local.cardFamilyFormatting;
    return local.descriptionFormatting;
  }

  function fieldText(field: FormattableField): string {
    if (field === "title") return local.title;
    if (field === "cardFamily") return local.cardFamily || "";
    return local.description;
  }

  function updateWordFormatting(
    field: FormattableField,
    wordIndex: number,
    wordText: string,
    formats: { bold?: boolean; italic?: boolean; color?: string },
  ) {
    const formattingArray = fieldFormatting(field) || [];
    const existingIndex = formattingArray.findIndex(
      (f) => f.wordIndex === wordIndex && f.text === wordText,
    );
    const hasAnyFormat = formats.bold || formats.italic || formats.color;

    if (!hasAnyFormat) {
      if (existingIndex !== -1) {
        const next = [...formattingArray];
        next.splice(existingIndex, 1);
        apply(FIELD_KEY[field], next);
      }
      return;
    }

    const next = [...formattingArray];
    const wordFormatting: WordFormatting = {
      wordIndex,
      text: wordText,
      ...formats,
    };
    if (existingIndex !== -1) next[existingIndex] = wordFormatting;
    else next.push(wordFormatting);
    apply(FIELD_KEY[field], next);
  }

  function handleFormat(
    field: FormattableField,
    type: "bold" | "italic" | "color" | "clear",
    colorValue?: string,
  ) {
    const inputElement =
      field === "title"
        ? titleInputRef.current
        : field === "cardFamily"
          ? cardFamilyInputRef.current
          : descriptionTextareaRef.current;
    if (!inputElement) return;

    const start = inputElement.selectionStart || 0;
    const end = inputElement.selectionEnd || 0;
    const wordInfo = getWordInfoFromSelection(inputElement.value, start, end);
    if (wordInfo.wordIndex === -1 || !wordInfo.text) return;

    const current = fieldFormatting(field)?.find(
      (f) => f.wordIndex === wordInfo.wordIndex && f.text === wordInfo.text,
    );
    let newBold = current?.bold || false;
    let newItalic = current?.italic || false;
    let newColor = current?.color || undefined;

    if (type === "bold") newBold = !newBold;
    else if (type === "italic") newItalic = !newItalic;
    else if (type === "color" && colorValue) newColor = colorValue;
    else if (type === "clear") {
      newBold = false;
      newItalic = false;
      newColor = undefined;
    }

    updateWordFormatting(field, wordInfo.wordIndex, wordInfo.text, {
      bold: newBold || undefined,
      italic: newItalic || undefined,
      color: newColor,
    });

    // For color changes, maintain selection to keep the formatting popup open.
    setTimeout(() => {
      inputElement.focus();
      if (type === "color") inputElement.setSelectionRange(start, end);
      else inputElement.setSelectionRange(end, end);
    }, 0);
  }

  // Ctrl/Cmd+B and Ctrl/Cmd+I apply to whichever formattable field is focused.
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (!(e.ctrlKey || e.metaKey)) return;
      const activeElement = document.activeElement;
      let field: FormattableField | null = null;
      if (activeElement === titleInputRef.current) field = "title";
      else if (activeElement === cardFamilyInputRef.current)
        field = "cardFamily";
      else if (activeElement === descriptionTextareaRef.current)
        field = "description";
      if (!field) return;

      if (e.key === "b" || e.key === "B") {
        e.preventDefault();
        handleFormat(field, "bold");
      } else if (e.key === "i" || e.key === "I") {
        e.preventDefault();
        handleFormat(field, "italic");
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [local]); // Depend on local to have access to latest values

  // Strip formatting entries that no longer match the current text.
  useEffect(() => {
    const updates: Partial<CardFormData> = {};
    let needsUpdate = false;

    (["title", "cardFamily", "description"] as const).forEach((field) => {
      const current = fieldFormatting(field);
      if (!current || current.length === 0) return;
      const cleaned = cleanFormattingMetadata(fieldText(field), current);
      if (JSON.stringify(cleaned) !== JSON.stringify(current)) {
        updates[FIELD_KEY[field]] = cleaned;
        needsUpdate = true;
      }
    });

    if (needsUpdate) applyMany(updates);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [local.title, local.cardFamily, local.description]);

  return {
    titleInputRef,
    cardFamilyInputRef,
    descriptionTextareaRef,
    handleFormat,
  };
}
