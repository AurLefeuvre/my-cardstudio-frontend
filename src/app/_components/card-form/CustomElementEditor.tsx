"use client";

import NextImage from "next/image";
import ModernSelect from "../ModernSelect";
import NudgeXY from "./NudgeXY";
import type { CustomElement } from "@/types/card";

type Props = {
  element: CustomElement;
  selectedCategory: string;
  categorizedFiles: Record<string, string[]>;
  categories: string[];
  elementFiles: string[];
  onUpdate: (changes: Partial<CustomElement>) => void;
  onRemove: () => void;
  onCopy: () => void;
  onSelectCategory: (category: string) => void;
  onNudge: (axis: "x" | "y", delta: number) => void;
};

/** Editor for a single custom element placed on the card: a free-form text label or an image/token. */
export default function CustomElementEditor({
  element: el,
  selectedCategory,
  categorizedFiles,
  categories,
  elementFiles,
  onUpdate,
  onRemove,
  onCopy,
  onSelectCategory,
  onNudge,
}: Props) {
  return (
    <div id={`custom-el-${el.id}`} className="border rounded p-2 space-y-2">
      <div className="flex items-center justify-between">
        <label className="text-sm">
          Type
          <select
            className="ml-2 border rounded px-1 py-0.5"
            value={el.type}
            onChange={(e) =>
              onUpdate({ type: e.target.value as CustomElement["type"] })
            }
          >
            <option value="text">Text</option>
            <option value="image">Image</option>
          </select>
        </label>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={onCopy}
            className="text-[10px] px-1.5 py-0.5 rounded bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer"
            title="Duplicate"
          >
            🪞
          </button>
          <button
            type="button"
            onClick={onRemove}
            className="text-[10px] px-1.5 py-0.5 rounded bg-red-600 text-white hover:bg-red-700 transition-colors cursor-pointer"
            title="Destroy"
          >
            ⚔️
          </button>
        </div>
      </div>

      {el.type === "text" ? (
        <div className="space-y-2">
          <label className="text-sm block">
            Content
            <input
              className="w-full border rounded px-2 py-1"
              value={el.text ?? ""}
              onChange={(e) => onUpdate({ text: e.target.value })}
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-sm">
              Font size
              <input
                type="number"
                className="w-full border rounded px-2 py-1"
                value={el.fontSize ?? 32}
                onChange={(e) => onUpdate({ fontSize: Number(e.target.value) })}
              />
            </label>
            <label className="text-sm">
              Color
              <input
                type="color"
                className="w-full border rounded px-2 py-1"
                value={el.color ?? "#000000"}
                onChange={(e) => onUpdate({ color: e.target.value })}
              />
            </label>
            <label className="text-sm">
              Alignment
              <select
                className="w-full border rounded px-2 py-1"
                value={el.textAlign ?? "center"}
                onChange={(e) => {
                  const newAlign = e.target.value as
                    "left" | "center" | "right";
                  let newX = el.x;
                  if (newAlign === "center") {
                    newX = 701; // Center of card
                  } else if (newAlign === "right") {
                    newX = 1353; // Right side with margin
                  } else {
                    newX = 50; // Left side with margin
                  }
                  onUpdate({ textAlign: newAlign, x: newX });
                }}
              >
                <option value="left">Left</option>
                <option value="center">Center</option>
                <option value="right">Right</option>
              </select>
            </label>
            <label className="text-sm flex items-center gap-2 pt-6">
              <input
                type="checkbox"
                checked={!!el.bold}
                onChange={(e) => onUpdate({ bold: e.target.checked })}
              />
              Bold
            </label>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <label className="text-sm">
              Category
              <div className="mt-1">
                <ModernSelect
                  value={el.category || selectedCategory}
                  onChange={(v) => {
                    onUpdate({ category: v });
                    onSelectCategory(v);
                    if (categorizedFiles[v] && categorizedFiles[v].length > 0) {
                      onUpdate({
                        src: `/card-resources/elements/${categorizedFiles[v][0]}`,
                      });
                    }
                  }}
                  options={categories.map((cat) => ({
                    value: cat,
                    label: cat,
                  }))}
                  placeholder="Select category"
                  className="w-full"
                />
              </div>
            </label>
            <label className="text-sm">
              Element
              <div className="flex items-center gap-2 mt-1">
                <ModernSelect
                  value={
                    el.src?.replace(/^\/card-resources\/elements\//, "") || ""
                  }
                  onChange={(v) =>
                    onUpdate({ src: v ? `/card-resources/elements/${v}` : "" })
                  }
                  options={elementFiles.map((f) => ({
                    value: f,
                    label: (
                      <NextImage
                        alt="el"
                        className="h-8 w-12 object-contain"
                        src={`/card-resources/elements/${f}`}
                        width={48}
                        height={32}
                        loading="lazy"
                      />
                    ),
                  }))}
                  placeholder={<span className="text-xs opacity-70">—</span>}
                  className="w-full"
                />
                <label
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full border cursor-pointer hover:bg-gray-100 transition text-gray-600"
                  title="Importer une image"
                  aria-label="Importer une image"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    className="w-4 h-4"
                    aria-hidden="true"
                  >
                    <path d="M2.25 6.75A2.25 2.25 0 0 1 4.5 4.5h4.379c.597 0 1.17.237 1.591.659l1.121 1.121c.422.422.994.659 1.591.659H19.5a2.25 2.25 0 0 1 2.25 2.25v7.5A2.25 2.25 0 0 1 19.5 19.5h-15A2.25 2.25 0 0 1 2.25 17.25v-10.5Z" />
                  </svg>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () =>
                        onUpdate({ src: String(reader.result) });
                      reader.readAsDataURL(file);
                    }}
                  />
                </label>
              </div>
            </label>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <label className="text-sm">
              Scale
              <input
                type="range"
                min={0.1}
                max={3}
                step={0.05}
                value={el.scale ?? 1}
                onChange={(e) => onUpdate({ scale: Number(e.target.value) })}
                className="w-full"
              />
            </label>
            <label className="text-sm">
              Color shift
              <input
                type="range"
                min={0}
                max={360}
                step={1}
                value={el.hueShift ?? 0}
                onChange={(e) => onUpdate({ hueShift: Number(e.target.value) })}
                className="w-full"
              />
            </label>
            <label className="text-sm">
              Intensity
              <input
                type="range"
                min={0.5}
                max={2.0}
                step={0.1}
                value={el.saturationScale ?? 1}
                onChange={(e) =>
                  onUpdate({ saturationScale: Number(e.target.value) })
                }
                className="w-full"
              />
            </label>
          </div>
          <label className="text-sm">
            Value
            <input
              className="w-full border rounded px-2 py-1"
              value={el.overlayText ?? ""}
              onChange={(e) => onUpdate({ overlayText: e.target.value })}
              placeholder="ex: 3"
            />
          </label>
          <div className="grid grid-cols-3 gap-2">
            <label className="text-sm">
              Value size
              <input
                type="number"
                className="w-full border rounded px-2 py-1"
                value={el.overlaySize ?? 48}
                onChange={(e) =>
                  onUpdate({ overlaySize: Number(e.target.value) })
                }
              />
            </label>
            <label className="text-sm">
              Value color
              <input
                type="color"
                className="w-full border rounded px-2 py-1"
                value={el.overlayColor ?? "#000000"}
                onChange={(e) => onUpdate({ overlayColor: e.target.value })}
              />
            </label>
            <label className="text-sm flex items-center gap-2">
              Bold
              <input
                type="checkbox"
                checked={!!el.overlayBold}
                onChange={(e) => onUpdate({ overlayBold: e.target.checked })}
              />
            </label>
          </div>
        </div>
      )}

      <div className="flex items-center justify-center gap-2">
        <span className="text-sm font-medium">Position</span>
        <NudgeXY onNudge={onNudge} />
      </div>
    </div>
  );
}
