"use server";

import { listElementCatalog, type ElementCatalog } from "@/lib/elements";
import {
  listStaticTemplates,
  type StaticTemplate,
} from "@/lib/staticTemplates";

/** Custom-element image catalog (tokens, resources, objects), for the card form. */
export async function getElementCatalog(): Promise<ElementCatalog> {
  return listElementCatalog();
}

/** Static template gallery (high-res + low-res preview pairs), for the card form. */
export async function getStaticTemplateCatalog(): Promise<{
  templates: StaticTemplate[];
}> {
  return { templates: listStaticTemplates() };
}
