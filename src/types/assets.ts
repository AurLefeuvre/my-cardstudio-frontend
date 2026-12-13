export interface BaseAsset {
  filePath: string;
  url: string;
  name: string;
  uploadedAt?: string;
  uploadedBy?: string;
}

export interface Template extends BaseAsset {
  type: "template";
  originalName?: string;
  fileSize?: string;
  mimeType?: string;
}

export interface CustomElement extends BaseAsset {
  type: "custom-element";
  category?: string;
  originalName?: string;
  fileSize?: string;
  mimeType?: string;
}

export interface CardAsset extends BaseAsset {
  type: "card";
  deckName: string;
  cardId: string;
}

export type Asset = Template | CustomElement | CardAsset;

export interface TemplatesResponse {
  templates: Template[];
}

export interface CustomElementsResponse {
  elements: CustomElement[];
}

export interface AssetUploadResponse {
  success: boolean;
  filePath: string;
  url: string;
}

export interface AssetDeleteResponse {
  success: boolean;
}
