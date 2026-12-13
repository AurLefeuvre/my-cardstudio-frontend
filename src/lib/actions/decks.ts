"use server";

import { v4 as uuidv4 } from "uuid";
import { revalidatePath } from "next/cache";
import { requireActionSession } from "@/lib/auth";
import { getAdminDbCustom } from "@/lib/firebaseAdmin";
import {
  getOwnedDeck,
  getUserDecks,
  findEnrichedCardData,
  mergeTemporaryDeckMetadata,
} from "@/lib/decks";
import {
  saveCardWithResolutions,
  saveCardImageToGCS,
  resizeImageBuffer,
  deleteCardFromGCS,
  deleteUserAsset,
} from "@/lib/googleCloudStorage";
import type { CardFormData, CardMetadata, UserDeck } from "@/types/card";

function requireOwnedDeck(deckId: string, email: string) {
  return getOwnedDeck(deckId, email).then((owned) => {
    if (owned.error) throw new Error(owned.error.message);
    return owned as {
      deckRef: NonNullable<typeof owned.deckRef>;
      deckData: NonNullable<typeof owned.deckData>;
      error: null;
    };
  });
}

/** Resolves a card's `picture` field (data URL, our own image-serve URL, or an external URL) to a buffer to re-save, or the existing GCS path to keep. */
async function resolvePictureBuffer(
  picture: string,
): Promise<{ buffer: Buffer | null; existingPath: string | null }> {
  if (picture.startsWith("data:image/")) {
    const base64 = picture.replace(/^data:image\/\w+;base64,/, "");
    return { buffer: Buffer.from(base64, "base64"), existingPath: null };
  }
  if (picture.startsWith("/api/image/serve")) {
    const url = new URL(picture, "http://localhost");
    const pathParam = url.searchParams.get("path");
    if (!pathParam)
      throw new Error("Invalid image serve URL: missing path parameter");
    return { buffer: null, existingPath: pathParam };
  }
  if (picture.startsWith("http")) {
    const response = await fetch(picture);
    if (!response.ok)
      throw new Error(
        `Failed to download image: ${response.status} ${response.statusText}`,
      );
    return {
      buffer: Buffer.from(await response.arrayBuffer()),
      existingPath: null,
    };
  }
  throw new Error(`Unsupported image format: ${picture.substring(0, 50)}`);
}

/** Builds the persisted card shape shared by add/update, falling back to `existing` for fields the caller didn't send. */
function buildCardMetadata(
  cardId: string,
  cardData: Partial<CardFormData>,
  enrichedCardData: CardMetadata | undefined,
  existing?: CardMetadata,
): CardMetadata {
  return {
    card_id: cardId,
    title: cardData.title || "Untitled Card",
    description: cardData.description || "",
    creator: cardData.creator || "",
    picture: "", // Deprecated: use background_image_url instead
    pictureX: cardData.pictureX || 0,
    pictureY: cardData.pictureY || 0,
    pictureZoom: cardData.pictureZoom || 1,
    pictureScale: cardData.pictureScale || 1,
    titleColor: cardData.titleColor || "#000000",
    textColor: cardData.textColor || "#000000",
    titleX: cardData.titleX || 0,
    titleY: cardData.titleY || 0,
    titleFontSize: cardData.titleFontSize || 64,
    cardFamily: cardData.cardFamily || "",
    cardFamilyColor: cardData.cardFamilyColor || "#000000",
    cardFamilyX: cardData.cardFamilyX || 0,
    cardFamilyY: cardData.cardFamilyY || 0,
    cardFamilyFontSize: cardData.cardFamilyFontSize || 64,
    descriptionX: cardData.descriptionX || 0,
    descriptionY: cardData.descriptionY || 0,
    descriptionFontSize: cardData.descriptionFontSize || 64,
    titleFormatting: cardData.titleFormatting || [],
    cardFamilyFormatting: cardData.cardFamilyFormatting || [],
    descriptionFormatting: cardData.descriptionFormatting || [],
    templateCard: cardData.templateCard || "",
    hueShift: cardData.hueShift || 0,
    saturationScale: cardData.saturationScale || 1,
    customElements: cardData.customElements || [],
    concept:
      enrichedCardData?.concept || cardData.concept || existing?.concept || "",
    narrative:
      enrichedCardData?.narrative ||
      cardData.narrative ||
      existing?.narrative ||
      "",
    mechanics_link:
      enrichedCardData?.mechanics_link ||
      cardData.mechanics_link ||
      existing?.mechanics_link ||
      "",
    related_cards:
      enrichedCardData?.related_cards ||
      cardData.related_cards ||
      existing?.related_cards ||
      [],
    date_created: existing?.date_created || new Date().toISOString(),
  };
}

/** Lists the signed-in user's decks (excluding the temporary deck used mid-edit), newest first. */
export async function listDecks(): Promise<UserDeck[]> {
  const session = await requireActionSession();
  return getUserDecks(session.user.email);
}

export async function createDeck(
  name: string,
  description: string,
): Promise<UserDeck> {
  const session = await requireActionSession();
  if (!name || !name.trim()) throw new Error("Deck name is required");

  const deckData: UserDeck = {
    deck_id: uuidv4(),
    date_creation: new Date().toISOString(),
    user_email: session.user.email,
    user_id: session.user.id || session.user.email,
    name: name.trim(),
    description: description?.trim() || "",
    coverUrl: "",
    card_metadata: [],
    illustrationCardIndex: 0,
    rules: {
      setup: [],
      turn_structure: [],
      win_conditions: [],
      lose_conditions: [],
      special_rules: [],
    },
    mechanics: [],
    design_philosophy: "",
  };

  const db = await getAdminDbCustom();
  await db.collection("user_deck").doc(deckData.deck_id).set(deckData);
  revalidatePath("/decks");
  return deckData;
}

export async function updateDeck(
  deckId: string,
  data: {
    name: string;
    description?: string;
    rules?: UserDeck["rules"];
    mechanics?: UserDeck["mechanics"];
    design_philosophy?: string;
  },
): Promise<void> {
  if (!data.name || !data.name.trim()) throw new Error("Deck name is required");

  const session = await requireActionSession();
  const { deckRef } = await requireOwnedDeck(deckId, session.user.email);

  const updateData: Record<string, unknown> = {
    name: data.name.trim(),
    description: data.description?.trim() || "",
    date_updated: new Date().toISOString(),
  };
  if (data.rules !== undefined) updateData.rules = data.rules;
  if (data.mechanics !== undefined) updateData.mechanics = data.mechanics;
  if (data.design_philosophy !== undefined)
    updateData.design_philosophy = data.design_philosophy.trim();

  await deckRef.update(updateData);
  revalidatePath(`/decks/${deckId}`);
}

export async function deleteDeck(deckId: string): Promise<void> {
  const session = await requireActionSession();
  const { deckRef, deckData } = await requireOwnedDeck(
    deckId,
    session.user.email,
  );

  if (deckData.card_metadata?.length) {
    await Promise.all(
      deckData.card_metadata.map((card: CardMetadata) =>
        card.card_id
          ? deleteCardFromGCS(
              session.user.email,
              deckData.name,
              card.card_id,
            ).catch((error) =>
              console.error(
                `Failed to delete card ${card.card_id} from GCS:`,
                error,
              ),
            )
          : undefined,
      ),
    );
  }

  await deckRef.delete();
  revalidatePath("/decks");
}

/** Refetches a deck's cards (used to refresh the deck page after editing a card elsewhere). */
export async function getDeckCards(deckId: string): Promise<{
  deck: Pick<UserDeck, "deck_id" | "name" | "description" | "date_creation">;
  cards: CardMetadata[];
}> {
  const session = await requireActionSession();
  const { deckData } = await requireOwnedDeck(deckId, session.user.email);

  return {
    deck: {
      deck_id: deckId,
      name: deckData.name,
      description: deckData.description,
      date_creation: deckData.date_creation,
    },
    cards: deckData.card_metadata || [],
  };
}

export async function addCardToDeck(
  deckId: string,
  cardData: Partial<CardFormData>,
  cardImageBase64: string,
  deckMetadata?: UserDeck | null,
): Promise<{
  cardId: string;
  highResPath: string;
  lowResPath: string;
  backgroundImagePath?: string;
}> {
  if (!cardImageBase64) throw new Error("Card image is required");

  const session = await requireActionSession();
  const { deckRef, deckData } = await requireOwnedDeck(
    deckId,
    session.user.email,
  );

  const cardId = uuidv4();
  const highResBuffer = Buffer.from(
    cardImageBase64.replace(/^data:image\/\w+;base64,/, ""),
    "base64",
  );
  const lowResBuffer = await resizeImageBuffer(highResBuffer, 350, 490);
  const { highResPath, lowResPath } = await saveCardWithResolutions(
    session.user.email,
    deckData.name,
    cardId,
    highResBuffer,
    lowResBuffer,
  );

  let backgroundImagePath: string | undefined;
  if (cardData.picture) {
    try {
      const { buffer, existingPath } = await resolvePictureBuffer(
        cardData.picture,
      );
      backgroundImagePath = buffer
        ? await saveCardImageToGCS(
            session.user.email,
            deckData.name,
            cardId,
            buffer,
          )
        : existingPath || undefined;
    } catch (error) {
      console.warn(
        "Failed to save background image, continuing without it:",
        error,
      );
    }
  }

  const enrichedCardData = findEnrichedCardData(
    deckMetadata ?? undefined,
    cardData.title || "",
  );
  const cardMetadata: CardMetadata = {
    ...buildCardMetadata(cardId, cardData, enrichedCardData),
    image_url: highResPath,
    high_res_url: highResPath,
    low_res_url: lowResPath,
    background_image_url: backgroundImagePath || "",
  };

  const updateData: Record<string, unknown> = {
    card_metadata: [...(deckData.card_metadata || []), cardMetadata],
  };
  mergeTemporaryDeckMetadata(updateData, deckMetadata ?? undefined);

  await deckRef.update(updateData);
  revalidatePath(`/decks/${deckId}`);

  return { cardId, highResPath, lowResPath, backgroundImagePath };
}

export async function updateCardInDeck(
  deckId: string,
  cardId: string,
  cardData: Partial<CardFormData>,
  cardImageBase64: string,
  deckMetadata?: UserDeck | null,
): Promise<{
  highResPath: string;
  lowResPath: string;
  backgroundImagePath?: string;
}> {
  if (!cardImageBase64) throw new Error("Card image is required");

  const session = await requireActionSession();
  const { deckRef, deckData } = await requireOwnedDeck(
    deckId,
    session.user.email,
  );

  const existingCards = deckData.card_metadata || [];
  const cardIndex = existingCards.findIndex(
    (card: CardMetadata) => card.card_id === cardId,
  );
  if (cardIndex === -1) throw new Error("Card not found in deck");
  const existingCard = existingCards[cardIndex];

  const highResBuffer = Buffer.from(
    cardImageBase64.replace(/^data:image\/\w+;base64,/, ""),
    "base64",
  );
  const lowResBuffer = await resizeImageBuffer(highResBuffer, 350, 490);
  const { highResPath, lowResPath } = await saveCardWithResolutions(
    session.user.email,
    deckData.name,
    cardId, // Overwrites the existing files at this card's path
    highResBuffer,
    lowResBuffer,
  );

  let backgroundImagePath: string | undefined =
    existingCard.background_image_url;
  if (cardData.picture) {
    try {
      const { buffer, existingPath } = await resolvePictureBuffer(
        cardData.picture,
      );
      backgroundImagePath = buffer
        ? await saveCardImageToGCS(
            session.user.email,
            deckData.name,
            cardId,
            buffer,
          )
        : existingPath || existingCard.background_image_url;
    } catch (error) {
      console.warn(
        "Failed to save background image, using existing one:",
        error,
      );
    }
  }

  const enrichedCardData = findEnrichedCardData(
    deckMetadata ?? undefined,
    cardData.title || "",
  );
  const updatedCard: CardMetadata = {
    ...buildCardMetadata(cardId, cardData, enrichedCardData, existingCard),
    high_res_url: highResPath,
    low_res_url: lowResPath,
    image_url: highResPath,
    background_image_url: backgroundImagePath || "",
    date_updated: new Date().toISOString(),
  };

  const updatedCards = [...existingCards];
  updatedCards[cardIndex] = updatedCard;

  const updateData: Record<string, unknown> = { card_metadata: updatedCards };
  mergeTemporaryDeckMetadata(updateData, deckMetadata ?? undefined);

  await deckRef.update(updateData);
  revalidatePath(`/decks/${deckId}`);

  return { highResPath, lowResPath, backgroundImagePath };
}

export async function deleteCardFromDeck(
  deckId: string,
  cardId: string,
): Promise<void> {
  const session = await requireActionSession();
  const { deckRef, deckData } = await requireOwnedDeck(
    deckId,
    session.user.email,
  );

  const cardMetadata = deckData.card_metadata || [];
  const cardToDelete = cardMetadata.find(
    (card: CardMetadata) => card.card_id === cardId,
  );
  if (!cardToDelete) throw new Error("Card not found");

  try {
    if (cardToDelete.image_url) {
      await deleteUserAsset(cardToDelete.image_url);
    }
  } catch (error) {
    console.error("Error deleting card from GCS:", error);
    // Continue with the database deletion even if GCS cleanup fails
  }

  await deckRef.update({
    card_metadata: cardMetadata.filter(
      (card: CardMetadata) => card.card_id !== cardId,
    ),
  });
  revalidatePath(`/decks/${deckId}`);
}
