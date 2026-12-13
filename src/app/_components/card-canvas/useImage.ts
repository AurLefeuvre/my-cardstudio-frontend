import { useEffect, useState } from "react";

export type LoadedImage = HTMLImageElement & { _src?: string };

/** Loads an image from a URL and returns it once ready (or null while loading / on error). */
export function useImage(src?: string): LoadedImage | null {
  const [img, setImg] = useState<LoadedImage | null>(null);

  useEffect(() => {
    if (!src) return setImg(null);
    const image = new Image() as LoadedImage;
    image.crossOrigin = "anonymous";
    image.onload = () => setImg(image);
    image.onerror = () => setImg(null);
    image._src = src;
    image.src = src;
    return () => {
      setImg(null);
    };
  }, [src]);

  return img;
}
