"use client";

import React, { useEffect, useState, useRef } from "react";
import type { WordFormatting } from "@/types/card";
import { getWordInfoFromSelection } from "./card-form/useWordFormatting";

interface TextFormattingPopupProps {
  textareaRef: React.RefObject<HTMLTextAreaElement | HTMLInputElement | null>;
  onFormat: (
    type: "bold" | "italic" | "color" | "clear",
    value?: string,
  ) => void;
  formattingMetadata?: WordFormatting[];
}

export default function TextFormattingPopup({
  textareaRef,
  onFormat,
  formattingMetadata = [],
}: TextFormattingPopupProps) {
  const [show, setShow] = useState(false);
  const [position, setPosition] = useState({ top: 0, left: 0 });
  const [currentColor, setCurrentColor] = useState("#000000");
  const [currentBold, setCurrentBold] = useState(false);
  const [currentItalic, setCurrentItalic] = useState(false);
  const popupRef = useRef<HTMLDivElement>(null);
  const colorInputRef = useRef<HTMLInputElement>(null);
  const selectionRangeRef = useRef<{ start: number; end: number } | null>(null);
  const colorDebounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const handleSelection = () => {
      const start = textarea.selectionStart ?? 0;
      const end = textarea.selectionEnd ?? 0;
      const selection = textarea.value.substring(start, end);

      if (selection.length > 0) {
        selectionRangeRef.current = { start, end };

        const wordInfo = getWordInfoFromSelection(textarea.value, start, end);
        const wordFormatting = formattingMetadata.find(
          (f) => f.wordIndex === wordInfo.wordIndex && f.text === wordInfo.text,
        );

        setCurrentBold(wordFormatting?.bold || false);
        setCurrentItalic(wordFormatting?.italic || false);
        setCurrentColor(wordFormatting?.color || "#000000");

        const rect = textarea.getBoundingClientRect();

        setPosition({
          top: rect.top - 50 + window.scrollY,
          left: rect.left + rect.width / 2 - 150 + window.scrollX,
        });

        setShow(true);
      } else {
        setShow(false);
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (popupRef.current && !popupRef.current.contains(e.target as Node)) {
        setShow(false);
        setCurrentColor("#000000");
      }
    };

    textarea.addEventListener("mouseup", handleSelection);
    textarea.addEventListener("keyup", handleSelection);
    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      textarea.removeEventListener("mouseup", handleSelection);
      textarea.removeEventListener("keyup", handleSelection);
      document.removeEventListener("mousedown", handleClickOutside);
      if (colorDebounceTimerRef.current) {
        clearTimeout(colorDebounceTimerRef.current);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [textareaRef]); // Removed formattingMetadata to avoid infinite loop

  if (!show) return null;

  return (
    <div
      ref={popupRef}
      className="fixed z-50 bg-gray-800 text-white rounded-lg shadow-xl p-2 flex items-center gap-1"
      style={{
        top: `${position.top}px`,
        left: `${position.left}px`,
      }}
      onClick={(e) => {
        e.stopPropagation();
      }}
      onMouseDown={(e) => {
        e.stopPropagation();
      }}
    >
      <button
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onFormat("bold");
          setShow(false);
        }}
        onMouseDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        className={`px-3 py-2 rounded font-bold transition-colors ${
          currentBold ? "bg-purple-600" : "hover:bg-gray-700"
        }`}
        title="Bold - Ctrl+B"
      >
        B
      </button>

      <button
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onFormat("italic");
          setShow(false);
        }}
        onMouseDown={(e) => {
          e.preventDefault();
          e.stopPropagation();
        }}
        className={`px-3 py-2 rounded italic transition-colors ${
          currentItalic ? "bg-purple-600" : "hover:bg-gray-700"
        }`}
        title="Italic - Ctrl+I"
      >
        I
      </button>

      <div className="w-px h-6 bg-gray-600 mx-1" />

      <input
        ref={colorInputRef}
        type="color"
        value={currentColor}
        onChange={(e) => {
          e.stopPropagation();
          const newColor = e.target.value.toUpperCase();
          setCurrentColor(newColor);

          // Debounce the actual format update (300ms)
          if (colorDebounceTimerRef.current) {
            clearTimeout(colorDebounceTimerRef.current);
          }
          colorDebounceTimerRef.current = setTimeout(() => {
            onFormat("color", newColor);
          }, 300);
        }}
        onClick={(e) => {
          e.stopPropagation();
        }}
        onMouseDown={(e) => {
          e.stopPropagation();
        }}
        className="h-6 w-8 p-0 border rounded cursor-pointer"
        title="Color"
      />
    </div>
  );
}
