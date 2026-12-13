"use client";

import { useRef, useState } from "react";
import NextImage from "next/image";
import NudgeXY from "./NudgeXY";
import type { CardFormData } from "@/types/card";

type Props = {
  local: CardFormData;
  apply: <K extends keyof CardFormData>(key: K, val: CardFormData[K]) => void;
  onNudge: (axis: "x" | "y", delta: number) => void;
  onOpenGenerateModal: () => void;
  onTakePicture?: () => void;
};

/** The card's picture: AI-generate / import-selfie / take-selfie actions, and position/zoom/scale controls. */
export default function ImageSection({
  local,
  apply,
  onNudge,
  onOpenGenerateModal,
  onTakePicture,
}: Props) {
  const [titleError, setTitleError] = useState<string>("");
  const [showSelfieInstructions, setShowSelfieInstructions] = useState(false);
  const [showTakeSelfieInstructions, setShowTakeSelfieInstructions] =
    useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleGenerateImageClick = () => {
    if (!local.title || local.title.trim() === "") {
      setTitleError("Please fill title before generate image");
      setTimeout(() => setTitleError(""), 3000);
      return;
    }
    onOpenGenerateModal();
  };

  const handleImportFaceClick = () => {
    setShowSelfieInstructions(true);
  };

  const handleConfirmUpload = () => {
    setShowSelfieInstructions(false);
    fileInputRef.current?.click();
  };

  const handleCancelUpload = () => {
    setShowSelfieInstructions(false);
  };

  const handleTakeSelfieClick = () => {
    setShowTakeSelfieInstructions(true);
  };

  const handleConfirmTakePhoto = () => {
    setShowTakeSelfieInstructions(false);
    onTakePicture?.();
  };

  const handleCancelTakePhoto = () => {
    setShowTakeSelfieInstructions(false);
  };

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      if (!file.type.startsWith("image/")) {
        alert("Please select an image file.");
        return;
      }

      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        if (dataUrl) {
          apply("picture", dataUrl);
          apply("isFace", true);
          apply("lastFaceDataUrl", dataUrl);
          // Set default position and scale values for selfies
          apply("pictureX", 0);
          apply("pictureY", 0);
          apply("pictureZoom", 1);
          apply("pictureScale", 1);
        }
      };
      reader.readAsDataURL(file);
    }
    // Reset the input so the same file can be selected again
    event.target.value = "";
  };

  return (
    <div className="mt-6 border-t pt-4">
      <div className="text-base font-medium">
        Image
        {titleError && (
          <div className="mt-2 mb-4 p-4 bg-purple-200 border border-purple-500 rounded-lg">
            <div className="flex items-center space-x-3 text-violet-950">
              <NextImage
                src="/assets/please.png"
                alt="Please"
                className="w-10 h-10"
                width={40}
                height={40}
              />
              <span className="text-sm font-medium">{titleError}</span>
            </div>
          </div>
        )}
        {showSelfieInstructions && (
          <div className="mt-2 mb-4 p-4 bg-purple-200 border border-purple-500 rounded-lg">
            <div className="flex items-start space-x-3 text-violet-950">
              <NextImage
                src="/assets/please.png"
                alt="Please"
                className="w-10 h-10 flex-shrink-0"
                width={40}
                height={40}
              />
              <div className="flex-1">
                <p className="text-sm font-medium mb-3">
                  Please upload a selfie with one person facing the camera, with
                  the most neutral background possible.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={handleConfirmUpload}
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
                  >
                    OK
                  </button>
                  <button
                    onClick={handleCancelUpload}
                    className="px-4 py-2 bg-gray-400 hover:bg-gray-500 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
        {showTakeSelfieInstructions && (
          <div className="mt-2 mb-4 p-4 bg-purple-200 border border-purple-500 rounded-lg">
            <div className="flex items-start space-x-3 text-violet-950">
              <NextImage
                src="/assets/please.png"
                alt="Please"
                className="w-10 h-10 flex-shrink-0"
                width={40}
                height={40}
              />
              <div className="flex-1">
                <p className="text-sm font-medium mb-3">
                  Please take a selfie with one person facing the camera, with
                  the most neutral background possible.
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={handleConfirmTakePhoto}
                    className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
                  >
                    OK
                  </button>
                  <button
                    onClick={handleCancelTakePhoto}
                    className="px-4 py-2 bg-gray-400 hover:bg-gray-500 text-white text-sm font-medium rounded-lg transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileSelect}
          style={{ display: "none" }}
        />
        <div className="flex items-center justify-center gap-8 mt-3 mb-10">
          <div
            onClick={handleGenerateImageClick}
            className="relative cursor-pointer group transition-transform duration-300 hover:scale-110"
            title="Generate AI image"
          >
            <div className="absolute inset-0 bg-yellow-400/0 rounded-full blur-md group-hover:bg-yellow-400/40 transition-all duration-300"></div>
            <NextImage
              src="/assets/assistant_generate.png"
              alt="Generate Image"
              className="relative z-10 w-16 h-16 drop-shadow-lg group-hover:drop-shadow-xl transition-all duration-300"
              width={64}
              height={64}
              priority
            />
            <div className="absolute -bottom-6 left-1/2 transform -translate-x-1/2 text-xs text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap">
              Generate Image
            </div>
          </div>

          <div
            onClick={handleImportFaceClick}
            className="relative cursor-pointer group transition-transform duration-300 hover:scale-110"
            title="Import a Selfie, only one person in the photo"
          >
            <div className="absolute inset-0 bg-blue-400/0 rounded-full blur-md group-hover:bg-blue-400/40 transition-all duration-300"></div>
            <NextImage
              src="/assets/assistant_selfie.png"
              alt="Import Face"
              className="relative z-10 w-16 h-16 drop-shadow-lg group-hover:drop-shadow-xl transition-all duration-300"
              width={64}
              height={64}
              priority
            />
            <div className="absolute -bottom-6 left-1/2 transform -translate-x-1/2 text-xs text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap">
              Import a Selfie
            </div>
          </div>

          <div
            onClick={handleTakeSelfieClick}
            className="relative cursor-pointer group transition-transform duration-300 hover:scale-110"
            title="Take a selfie, only one person in the photo"
          >
            <div className="absolute inset-0 bg-green-400/0 rounded-full blur-md group-hover:bg-green-400/40 transition-all duration-300"></div>
            <NextImage
              src="/assets/assistant_photo.png"
              alt="Take Picture"
              className="relative z-10 w-16 h-16 drop-shadow-lg group-hover:drop-shadow-xl transition-all duration-300"
              width={64}
              height={64}
              priority
            />
            <div className="absolute -bottom-6 left-1/2 transform -translate-x-1/2 text-xs text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity duration-300 whitespace-nowrap">
              Take a Selfie
            </div>
          </div>
        </div>
      </div>

      {/* Position controls, Zoom, Scale - Only show for generated images (not face imports) */}
      {local.picture && !local.isFace && (
        <div className="flex items-center gap-3 mt-3">
          <label className="text-sm flex-1">
            Zoom
            <input
              type="range"
              min={0.5}
              max={3}
              step={0.05}
              value={local.pictureZoom ?? 1}
              onChange={(e) => apply("pictureZoom", Number(e.target.value))}
              className="w-full"
            />
          </label>
          <label className="text-sm flex-1">
            Scale
            <input
              type="range"
              min={0.5}
              max={2}
              step={0.05}
              value={local.pictureScale ?? 1}
              onChange={(e) => apply("pictureScale", Number(e.target.value))}
              className="w-full"
            />
          </label>
          <NudgeXY step={0.02} onNudge={onNudge} />
        </div>
      )}
    </div>
  );
}
