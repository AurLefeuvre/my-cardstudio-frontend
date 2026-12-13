export type CardData = {
  title: string;
  description: string;
  type: string;
  price: string;
  preview: string;
  credit: string;
  creator: string;
  picture: string; // URL or data URL
  canvasScale?: number;
  [key: string]: unknown; // For dynamic canvas properties
};

// Word formatting metadata - stores formatting per word with position index
export type WordFormatting = {
  wordIndex: number; // Position of the word in the text (0-based, counts all words)
  text: string; // The exact word text for validation
  bold?: boolean;
  italic?: boolean;
  color?: string; // #RRGGBB format
};

export type CustomElement = {
  id: string;
  type: "text" | "image";
  x: number; // px on base canvas (1403x2151)
  y: number; // px on base canvas (1403x2151)
  // Text element properties
  text?: string;
  fontSize?: number; // pt
  color?: string;
  bold?: boolean;
  textAlign?: "left" | "center" | "right";
  // Image element properties
  src?: string; // full path with category (e.g., "/card-resources/elements/Tokens/token1.png")
  elementName?: string; // filename without extension (e.g., "token1") - used for saving to Firestore
  scale?: number;
  opacity?: number; // 0..1 (currently unused)
  overlayText?: string;
  overlayColor?: string;
  overlaySize?: number; // pt
  overlayBold?: boolean;
  hueShift?: number; // degrees (0-360)
  saturationScale?: number; // 0.5-2.0
  category?: string; // Tokens, Resources, Weapons
};

export type CardFormData = {
  title: string;
  description: string;
  preview: string;
  creator: string;
  picture: string; // URL or dataURL
  pictureX?: number; // -1..1
  pictureY?: number; // -1..1
  pictureZoom?: number; // 0.5..3
  pictureScale?: number; // 0.5..2.0 - scale the image container size
  expansion?: string; // URL or dataURL
  canvasMode?: "fit-width" | "fit-height" | "fit-both";
  canvasScale?: number; // UI scale factor for the canvas preview
  isFace?: boolean; // true if image was imported via "Import Face"
  lastFaceDataUrl?: string; // last imported face as dataURL
  customElements?: CustomElement[];
  titleColor?: string;
  textColor?: string;
  titleX?: number; // px
  titleY?: number; // px
  titleFontSize?: number; // pt
  cardFamily?: string;
  cardFamilyColor?: string;
  cardFamilyX?: number; // px
  cardFamilyY?: number; // px
  cardFamilyFontSize?: number; // pt
  descriptionX?: number; // px
  descriptionY?: number; // px
  descriptionFontSize?: number; // pt
  templateCard?: string;
  hueShift?: number; // degrees (0-360)
  saturationScale?: number; // 0.5-2.0
  // Text formatting metadata
  titleFormatting?: WordFormatting[];
  cardFamilyFormatting?: WordFormatting[];
  descriptionFormatting?: WordFormatting[];
  concept?: string;
  narrative?: string;
  mechanics_link?: string;
  related_cards?: string[];
};

// The persisted (saved) shape of a card, as stored in a deck's `card_metadata` array.
export type CardMetadata = {
  card_id: string;
  title: string;
  description: string;
  creator: string;
  image_url?: string; // URL of the card image in GCS (legacy, now high_res_url)
  high_res_url?: string;
  low_res_url?: string;
  background_image_url?: string;
  date_created: string; // ISO string
  date_updated?: string; // ISO string
  // Picture properties
  picture?: string; // Original background image URL or path
  pictureX?: number; // -1..1
  pictureY?: number; // -1..1
  pictureZoom?: number; // 0.5..3
  pictureScale?: number; // 0.5..2.0
  // Text styling
  titleColor?: string;
  textColor?: string;
  titleX?: number; // px
  titleY?: number; // px
  titleFontSize?: number; // pt
  cardFamily?: string;
  cardFamilyColor?: string;
  cardFamilyX?: number; // px
  cardFamilyY?: number; // px
  cardFamilyFontSize?: number; // pt
  descriptionX?: number; // px
  descriptionY?: number; // px
  descriptionFontSize?: number; // pt
  // Text formatting metadata
  titleFormatting?: WordFormatting[];
  cardFamilyFormatting?: WordFormatting[];
  descriptionFormatting?: WordFormatting[];
  // Template and color effects
  templateCard?: string;
  hueShift?: number; // degrees (0-360)
  saturationScale?: number; // 0.5-2.0
  customElements?: CustomElement[];
  concept?: string;
  narrative?: string;
  mechanics_link?: string;
  related_cards?: string[];
};

export type UserDeck = {
  deck_id: string;
  date_creation: string;
  user_email: string;
  user_id: string;
  name: string;
  description: string;
  coverUrl?: string;
  card_metadata: CardMetadata[];
  illustrationCardIndex?: number; // Index of the card to use as illustration (default: 0)
  rules?: {
    setup: string[];
    turn_structure: string[];
    win_conditions: string[];
    lose_conditions: string[];
    special_rules: string[];
  };
  mechanics?: Array<{
    name: string;
    description: string;
    applies_to: string[];
  }>;
  design_philosophy?: string;
};
