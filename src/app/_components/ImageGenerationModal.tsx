"use client";

import { useState } from "react";
import { X, Wand2 } from "lucide-react";

interface ImageGenerationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGenerate: (prompt: string) => void;
  cardTitle: string;
}

export default function ImageGenerationModal({
  isOpen,
  onClose,
  onGenerate,
  cardTitle,
}: ImageGenerationModalProps) {
  const [additionalElements, setAdditionalElements] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  if (!isOpen) return null;

  const handleGenerate = async () => {
    setIsGenerating(true);

    const basePrompt = `Create an image of a "${cardTitle}"`;
    const fullPrompt = additionalElements.trim()
      ? `${basePrompt},  ${additionalElements.trim()}`
      : basePrompt;

    try {
      await onGenerate(fullPrompt);
    } catch (error) {
      console.error("Error generating image:", error);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleClose = () => {
    if (!isGenerating) {
      setAdditionalElements("");
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-800 border border-slate-600 rounded-xl max-w-lg w-full max-h-[90vh] overflow-auto">
        {/* Header */}
        <div className="p-6 border-b border-slate-600">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Wand2 className="w-6 h-6 text-yellow-400" />
              <h2 className="text-xl font-semibold text-white">
                Generate Card Image
              </h2>
            </div>
            <button
              onClick={handleClose}
              disabled={isGenerating}
              className="p-2 hover:bg-slate-700 rounded-lg transition-colors text-gray-400 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Card Title */}
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Card Title
            </label>
            <div className="bg-slate-700 border border-slate-600 rounded-lg px-3 py-2">
              <span className="text-white font-medium">{cardTitle}</span>
            </div>
            <p className="text-xs text-gray-400 mt-1">
              This will be the base for your image generation
            </p>
          </div>

          {/* Additional Elements */}
          <div>
            <label
              htmlFor="additionalElements"
              className="block text-sm font-medium text-gray-300 mb-2"
            >
              Additional Elements (Optional)
            </label>
            <textarea
              id="additionalElements"
              value={additionalElements}
              onChange={(e) => setAdditionalElements(e.target.value)}
              placeholder="Add specific details, style, mood, colors, or any other elements you want in the image..."
              className="w-full bg-slate-700 border border-slate-600 rounded-lg px-3 py-3 text-white placeholder-gray-400 focus:outline-none focus:border-blue-500 resize-none"
              rows={4}
              maxLength={300}
              disabled={isGenerating}
            />
            <div className="flex justify-between items-center mt-1">
              <p className="text-xs text-gray-400">
                Describe the style, mood, colors, objects, or atmosphere you
                want
              </p>
              <span className="text-xs text-gray-500">
                {additionalElements.length}/300
              </span>
            </div>
          </div>

          {/* Preview */}
          <div className="bg-slate-700/50 border border-slate-600 rounded-lg p-4">
            <h4 className="text-sm font-medium text-gray-300 mb-2">
              Preview Prompt:
            </h4>
            <p className="text-sm text-gray-200 italic">
              &quot;
              {(() => {
                const basePrompt = `Create an image of a "${cardTitle}"`;
                return additionalElements.trim()
                  ? `${basePrompt},  ${additionalElements.trim()}`
                  : basePrompt;
              })()}
              &quot;
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-slate-600 flex justify-end space-x-3">
          <button
            onClick={handleClose}
            disabled={isGenerating}
            className="px-4 py-2 text-gray-300 hover:text-white hover:bg-slate-700 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            Cancel
          </button>
          <button
            onClick={handleGenerate}
            disabled={isGenerating}
            className="px-6 py-2 bg-yellow-600 hover:bg-yellow-700 disabled:bg-yellow-800 text-white rounded-lg transition-colors flex items-center space-x-2 disabled:cursor-not-allowed cursor-pointer"
          >
            {isGenerating ? (
              <>
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                <span>Generating...</span>
              </>
            ) : (
              <>
                <Wand2 className="w-4 h-4" />
                <span>Generate Image</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
