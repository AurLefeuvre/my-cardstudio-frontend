import { useEffect, useState } from "react";
import { fetchTemplateCatalog } from "./catalogData";

/** Loads the gallery of template cards (high-res file name -> low-res preview URL). */
export function useTemplateCatalog() {
  const [templateCards, setTemplateCards] = useState<string[]>([]);
  const [templateCardsLowRes, setTemplateCardsLowRes] = useState<
    Record<string, string>
  >({});

  useEffect(() => {
    fetchTemplateCatalog().then(({ templateCards, templateCardsLowRes }) => {
      setTemplateCards(templateCards);
      setTemplateCardsLowRes(templateCardsLowRes);
    });
  }, []);

  return { templateCards, templateCardsLowRes };
}
