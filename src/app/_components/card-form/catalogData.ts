import {
  getElementCatalog,
  getStaticTemplateCatalog,
} from "@/lib/actions/catalog";

export type CategorizedFiles = Record<string, string[]>;

export interface ElementCatalog {
  categorizedFiles: CategorizedFiles;
  categories: string[];
}

export interface TemplateCatalog {
  templateCards: string[];
  templateCardsLowRes: Record<string, string>;
}

let elementCatalogPromise: Promise<ElementCatalog> | null = null;

/**
 * Fetches the custom-element image catalog. The result is cached at module scope so the
 * multiple places that need it (CardForm, the mobile editor) share a single request
 * instead of each fetching it on mount.
 */
export function fetchElementCatalog(): Promise<ElementCatalog> {
  if (!elementCatalogPromise) {
    elementCatalogPromise = getElementCatalog().catch(() => ({
      categorizedFiles: {},
      categories: [],
    }));
  }
  return elementCatalogPromise;
}

let templateCatalogPromise: Promise<TemplateCatalog> | null = null;

/** Fetches the static template gallery. Cached at module scope for the same reason as `fetchElementCatalog`. */
export function fetchTemplateCatalog(): Promise<TemplateCatalog> {
  if (!templateCatalogPromise) {
    templateCatalogPromise = getStaticTemplateCatalog()
      .then(({ templates }) => {
        const templateCardsLowRes: Record<string, string> = {};
        templates.forEach((t) => {
          templateCardsLowRes[t.highResFile] = t.lowResUrl;
        });
        return {
          templateCards: templates.map((t) => t.highResFile),
          templateCardsLowRes,
        };
      })
      .catch(() => ({ templateCards: [], templateCardsLowRes: {} }));
  }
  return templateCatalogPromise;
}
