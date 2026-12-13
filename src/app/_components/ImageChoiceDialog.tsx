"use client";

import { useState, useMemo } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import Image from "next/image";

type ImageChoiceDialogProps = {
  open: boolean;
  images: string[];
  onSelect: (url: string) => void;
  onOpenChange: (open: boolean) => void;
};

export default function ImageChoiceDialog({
  open,
  images,
  onSelect,
  onOpenChange,
}: ImageChoiceDialogProps) {
  const [selectedImage, setSelectedImage] = useState<string | null>(null);

  // Reorder images: put the 3rd image (index 2) first if available
  const reorderedImages = useMemo(() => {
    if (images.length < 3) return images;
    const copy = [...images];
    const third = copy.splice(2, 1)[0];
    return [third, ...copy];
  }, [images]);

  const handleValidate = () => {
    if (selectedImage) {
      onSelect(selectedImage);
      onOpenChange(false);
      setTimeout(() => {
        document
          .querySelector(".mobile-template-selector")
          ?.scrollIntoView({ behavior: "smooth" });
      }, 100);
    }
  };

  const handleDoubleClick = (src: string) => {
    onSelect(src);
    onOpenChange(false);
    setTimeout(() => {
      document
        .querySelector(".mobile-template-selector")
        ?.scrollIntoView({ behavior: "smooth" });
    }, 100);
  };

  const handleOpenChange = (isOpen: boolean) => {
    if (!isOpen) {
      setSelectedImage(null);
    }
    onOpenChange(isOpen);
  };

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/40" />
        <Dialog.Content className="fixed inset-0 m-auto max-w-3xl w-[90%] max-h-[90vh] bg-background border rounded-lg p-4 shadow-xl overflow-auto">
          <div className="text-lg font-semibold mb-3">Choisissez une image</div>
          <div className="grid grid-cols-3 gap-3">
            {reorderedImages.map((src, i) => (
              <button
                key={i}
                className={`border-2 rounded overflow-hidden transition-all duration-200 ${
                  selectedImage === src
                    ? "border-[#caa354] ring-2 ring-[#caa354]/40 scale-[1.02]"
                    : "border-transparent hover:border-gray-400"
                }`}
                onClick={() => setSelectedImage(src)}
                onDoubleClick={() => handleDoubleClick(src)}
              >
                <Image
                  src={src}
                  alt="choice"
                  width={200}
                  height={160}
                  className="w-full h-40 object-cover"
                />
              </button>
            ))}
          </div>
          <div className="mt-4 flex justify-between">
            <Dialog.Close asChild>
              <button className="px-3 py-2 rounded bg-gray-600 text-white hover:bg-gray-500">
                Fermer
              </button>
            </Dialog.Close>
            <button
              onClick={handleValidate}
              disabled={!selectedImage}
              className={`px-4 py-2 rounded font-semibold transition-all ${
                selectedImage
                  ? "bg-[#caa354] text-black hover:bg-[#d4b366] cursor-pointer"
                  : "bg-gray-500 text-gray-300 cursor-not-allowed"
              }`}
            >
              ✓ Valider
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
