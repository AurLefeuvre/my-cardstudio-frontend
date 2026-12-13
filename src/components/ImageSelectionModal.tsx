"use client";

import { useState, useMemo, useEffect } from "react";
import Image from "next/image";

type ImageSelectionModalProps = {
  isOpen: boolean;
  imageUrls: string[];
  onSelectImage: (imageUrl: string) => void;
  onClose: () => void;
  onRetry?: () => Promise<void> | void;
  isRetrying?: boolean;
  retryLoaderPct?: number;
  onRefreshCredits?: () => Promise<void> | void;
};

export default function ImageSelectionModal({
  isOpen,
  imageUrls,
  onSelectImage,
  onClose,
  onRetry,
  isRetrying,
  retryLoaderPct,
  onRefreshCredits,
}: ImageSelectionModalProps) {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const loaderRadius = 19;
  const LOADER_CIRC = 2 * Math.PI * loaderRadius;

  // Reorder images: put the 3rd image (index 2) first if available
  const reorderedImages = useMemo(() => {
    if (imageUrls.length < 3) return imageUrls;
    const copy = [...imageUrls];
    const third = copy.splice(2, 1)[0];
    return [third, ...copy];
  }, [imageUrls]);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  if (!isOpen) return null;

  // Scroll to template selector on mobile after selection
  const scrollToTemplateOnMobile = () => {
    setTimeout(() => {
      document
        .querySelector(".mobile-template-selector")
        ?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const handleSelectImage = async (imageUrl: string) => {
    setIsLoading(true);
    await onSelectImage(imageUrl);
    if (onRefreshCredits) {
      await onRefreshCredits();
    }
    setIsLoading(false);
    onClose();
    scrollToTemplateOnMobile();
  };

  const handleClose = async () => {
    // Refresh credits when the modal closes (image was generated but not used)
    if (onRefreshCredits) {
      await onRefreshCredits();
    }
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div className="bg-surface border border-slate-700/60 rounded-xl max-w-4xl w-full max-h-[90vh] overflow-auto relative z-[101]">
        {/* Header */}
        <div className="p-6 border-b border-slate-700/60">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-title text-slate-200">
              Choose your image
            </h2>
            <button
              onClick={handleClose}
              className="text-slate-400 hover:text-slate-200 transition-colors p-2 cursor-pointer"
              disabled={isLoading}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 20 20"
                fill="currentColor"
              >
                <path
                  fillRule="evenodd"
                  d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z"
                  clipRule="evenodd"
                />
              </svg>
            </button>
          </div>
          <p className="text-slate-400 mt-2 font-body">
            Select the image you want to use for your card
          </p>
        </div>

        {/* Images Grid */}
        <div className="p-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {reorderedImages.map((imageUrl, index) => (
              <div
                key={index}
                className={`relative group cursor-pointer rounded-lg overflow-hidden border-2 transition-all ${
                  selectedImage === imageUrl
                    ? "border-emerald-500 ring-2 ring-emerald-500/20"
                    : "border-slate-700/60 hover:border-slate-600"
                }`}
                onClick={() => setSelectedImage(imageUrl)}
                onDoubleClick={() => !isLoading && handleSelectImage(imageUrl)}
              >
                <div className="aspect-[4/3] relative">
                  <Image
                    src={imageUrl}
                    alt={`Option ${index + 1}`}
                    fill
                    className="object-cover"
                    sizes="(max-width: 768px) 100vw, 33vw"
                  />

                  {/* Overlay */}
                  <div className="absolute inset-0 bg-black/20 group-hover:bg-black/10 transition-colors" />

                  {/* Selection indicator */}
                  {selectedImage === imageUrl && (
                    <div className="absolute top-2 right-2 bg-emerald-500 rounded-full p-1">
                      <svg
                        width="16"
                        height="16"
                        viewBox="0 0 20 20"
                        fill="white"
                      >
                        <path
                          fillRule="evenodd"
                          d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </div>
                  )}

                  {/* Image number */}
                  <div className="absolute bottom-2 left-2 bg-black/70 text-white text-sm px-2 py-1 rounded font-body">
                    Option {index + 1}
                  </div>
                </div>
              </div>
            ))}
          </div>
          {/* Hint for double-click */}
          <p className="text-xs text-slate-500 text-center mt-3 italic">
            💡 Double-cliquez sur une image pour la sélectionner directement
          </p>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-slate-700/60 flex justify-between items-center">
          <button
            onClick={handleClose}
            className="px-4 py-2 text-slate-400 hover:text-slate-200 transition-colors font-body cursor-pointer"
            disabled={isLoading}
          >
            Cancel
          </button>

          <div className="flex items-center gap-3">
            {/* Retry button or loader */}
            {isRetrying ? (
              <div className="relative w-10 h-10">
                <Image
                  src="/assets/assistant.png"
                  alt="assistant loader"
                  width={40}
                  height={40}
                  className="rounded-full w-full h-full object-cover"
                />
                <div className="absolute inset-0 grid place-items-center z-10 pointer-events-none rounded-full overflow-hidden">
                  <svg
                    className="assistant-loader-ring"
                    viewBox="0 0 40 40"
                    width="40"
                    height="40"
                    aria-hidden
                  >
                    <circle
                      cx="20"
                      cy="20"
                      r={loaderRadius}
                      className="ring-bg"
                    />
                    <circle
                      cx="20"
                      cy="20"
                      r={loaderRadius}
                      className="ring-fg"
                      strokeDasharray={LOADER_CIRC}
                      style={{
                        strokeDashoffset:
                          LOADER_CIRC *
                          (1 - Math.min(100, retryLoaderPct ?? 0) / 100),
                      }}
                    />
                  </svg>
                </div>
              </div>
            ) : (
              <button
                onClick={() => onRetry && onRetry()}
                disabled={!onRetry || isLoading}
                className={`px-4 py-2 rounded-lg font-body transition-all ${
                  onRetry && !isLoading
                    ? "bg-slate-700 hover:bg-slate-600 text-slate-200 cursor-pointer"
                    : "bg-slate-800 text-slate-500 cursor-not-allowed"
                }`}
              >
                Retry
              </button>
            )}

            <button
              onClick={() => selectedImage && handleSelectImage(selectedImage)}
              disabled={!selectedImage || isLoading}
              className={`px-6 py-2 rounded-lg font-body transition-all ${
                selectedImage && !isLoading
                  ? "bg-emerald-600 hover:bg-emerald-700 text-white cursor-pointer"
                  : "bg-slate-700 text-slate-400 cursor-not-allowed"
              }`}
            >
              {isLoading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Applying...
                </div>
              ) : (
                "Use this image"
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
