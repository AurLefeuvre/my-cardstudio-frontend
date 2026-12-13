import { useEffect, useState } from "react";
import { fetchElementCatalog } from "./catalogData";

/** Loads the catalog of custom-element images (tokens, resources, weapons...), grouped by category. */
export function useElementCatalog() {
  const [elementFiles, setElementFiles] = useState<string[]>([]);
  const [categorizedFiles, setCategorizedFiles] = useState<
    Record<string, string[]>
  >({});
  const [categories, setCategories] = useState<string[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>("Tokens");

  useEffect(() => {
    fetchElementCatalog().then(({ categorizedFiles, categories }) => {
      setCategorizedFiles(categorizedFiles);
      setCategories(categories);
      const firstCategory = categories[0];
      if (firstCategory && categorizedFiles[firstCategory]) {
        setElementFiles(categorizedFiles[firstCategory]);
      }
    });
  }, []);

  useEffect(() => {
    if (categorizedFiles[selectedCategory]) {
      setElementFiles(categorizedFiles[selectedCategory]);
    }
  }, [selectedCategory, categorizedFiles]);

  return {
    elementFiles,
    categorizedFiles,
    categories,
    selectedCategory,
    setSelectedCategory,
  };
}
