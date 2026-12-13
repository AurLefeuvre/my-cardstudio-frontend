import "server-only";
import fs from "fs/promises";
import path from "path";

export type ElementCatalog = {
  categorizedFiles: Record<string, string[]>;
  categories: string[];
};

const CATEGORIES = ["Tokens", "Resources", "Objects"];

/** Lists the custom-element images (tokens, resources, objects) from `public/card-resources/elements`, grouped by category. */
export async function listElementCatalog(): Promise<ElementCatalog> {
  const baseDir = path.join(
    process.cwd(),
    "public",
    "card-resources",
    "elements",
  );
  const categorizedFiles: Record<string, string[]> = {};

  for (const category of CATEGORIES) {
    try {
      const files = await fs.readdir(path.join(baseDir, category));
      categorizedFiles[category] = files
        .filter((f) => /\.(?:png|jpe?g|webp|gif|svg)$/i.test(f))
        .sort()
        .map((f) => `${category}/${f}`);
    } catch {
      categorizedFiles[category] = [];
    }
  }

  return { categorizedFiles, categories: CATEGORIES };
}
