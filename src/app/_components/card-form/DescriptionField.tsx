"use client";

import type { RefObject } from "react";
import TextFormattingPopup from "../TextFormattingPopup";
import NudgeXY from "./NudgeXY";
import type { CardFormData } from "@/types/card";

type Props = {
  local: CardFormData;
  apply: <K extends keyof CardFormData>(key: K, val: CardFormData[K]) => void;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  onFormat: (
    type: "bold" | "italic" | "color" | "clear",
    value?: string,
  ) => void;
  color: string;
  onColorChange: (value: string) => void;
  onNudge: (axis: "x" | "y", delta: number) => void;
};

export default function DescriptionField({
  local,
  apply,
  inputRef,
  onFormat,
  color,
  onColorChange,
  onNudge,
}: Props) {
  return (
    <div className="mt-6 border-t pt-4">
      <label className="text-base font-medium">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span>Description</span>
            {local.descriptionFormatting &&
              local.descriptionFormatting.length > 0 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    apply("descriptionFormatting", []);
                  }}
                  className="text-xs px-2 py-0.5 bg-red-100 hover:bg-red-200 text-red-700 rounded transition-colors cursor-pointer"
                  title="Clear all formatting"
                >
                  Clear Format
                </button>
              )}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="color"
              className="h-4 w-6 p-0 border rounded cursor-pointer"
              value={color}
              onChange={(e) => onColorChange(e.target.value)}
            />
            <NudgeXY onNudge={onNudge} />
          </div>
        </div>

        <div className="relative">
          <textarea
            ref={inputRef}
            className="w-full border rounded px-2 py-1 resize-none"
            rows={3}
            value={local.description}
            onChange={(e) => apply("description", e.target.value)}
          />
          <TextFormattingPopup
            textareaRef={inputRef}
            onFormat={onFormat}
            formattingMetadata={local.descriptionFormatting}
          />
          <div className="mt-2">
            <label className="text-xs flex items-center gap-1">
              Size
              <input
                type="number"
                min="8"
                max="120"
                step="2"
                value={local.descriptionFontSize ?? 64}
                onChange={(e) =>
                  apply("descriptionFontSize", Number(e.target.value))
                }
                className="w-12 border rounded px-1 py-0.5 text-center"
              />
            </label>
          </div>
        </div>
      </label>
    </div>
  );
}
