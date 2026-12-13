import { useEffect, useState } from "react";
import {
  fetchElementCatalog,
  fetchTemplateCatalog,
} from "../_components/card-form/catalogData";

export type MobileEditField =
  | "title"
  | "cardFamily"
  | "description"
  | "image"
  | "template"
  | "elements"
  | "editElement";

/**
 * Owns the mobile field editor's own state and the template/element catalogs it needs
 * (the same catalogs CardForm loads; `catalogData` caches the underlying fetch so loading
 * both here and in CardForm only hits the network once).
 */
export function useMobileEditor() {
  const [mobileEditorOpen, setMobileEditorOpen] = useState(false);
  const [mobileEditField, setMobileEditField] =
    useState<MobileEditField>("title");
  const [lastActiveField, setLastActiveField] =
    useState<MobileEditField | null>(null);
  const [templateCards, setTemplateCards] = useState<string[]>([]);
  const [templateCardsLowRes, setTemplateCardsLowRes] = useState<
    Record<string, string>
  >({});
  const [elementCategories, setElementCategories] = useState<string[]>([]);
  const [categorizedElements, setCategorizedElements] = useState<
    Record<string, string[]>
  >({});
  const [editingElementId, setEditingElementId] = useState<string | undefined>(
    undefined,
  );

  useEffect(() => {
    fetchTemplateCatalog().then(({ templateCards, templateCardsLowRes }) => {
      setTemplateCards(templateCards);
      setTemplateCardsLowRes(templateCardsLowRes);
    });
  }, []);

  useEffect(() => {
    fetchElementCatalog().then(({ categorizedFiles, categories }) => {
      setCategorizedElements(categorizedFiles);
      setElementCategories(categories);
    });
  }, []);

  function openMobileEditor(field: MobileEditField) {
    setMobileEditField(field);
    setLastActiveField(field);
    setMobileEditorOpen(true);
  }

  function editElement(elementId: string) {
    setEditingElementId(elementId);
    setMobileEditField("editElement");
    setMobileEditorOpen(true);
  }

  return {
    mobileEditorOpen,
    setMobileEditorOpen,
    mobileEditField,
    lastActiveField,
    templateCards,
    templateCardsLowRes,
    elementCategories,
    categorizedElements,
    editingElementId,
    setEditingElementId,
    openMobileEditor,
    editElement,
  };
}
