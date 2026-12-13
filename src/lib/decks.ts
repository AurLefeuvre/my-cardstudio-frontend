import { getAdminDbCustom } from "./firebaseAdmin";
import type { UserDeck, CardMetadata } from "@/types/card";

/** Fetches a user's decks (excluding the temporary deck used mid-edit), newest first. */
export async function getUserDecks(userEmail: string): Promise<UserDeck[]> {
  const db = await getAdminDbCustom();
  const snapshot = await db
    .collection("user_deck")
    .where("user_email", "==", userEmail)
    .get();

  const decks: UserDeck[] = [];
  snapshot.forEach((doc) => {
    const deckData = doc.data() as UserDeck;
    if (deckData.deck_id !== "temporary-deck") {
      decks.push(deckData);
    }
  });

  decks.sort(
    (a, b) =>
      new Date(b.date_creation).getTime() - new Date(a.date_creation).getTime(),
  );
  return decks;
}

/**
 * Fetches a deck by id and checks the given user owns it. Returns an `error` describing
 * the problem (deck missing or not owned by this user) instead of the deck, otherwise.
 */
export async function getOwnedDeck(deckId: string, userEmail: string) {
  const db = await getAdminDbCustom();
  const deckRef = db.collection("user_deck").doc(deckId);
  const deckDoc = await deckRef.get();

  if (!deckDoc.exists) {
    return {
      deckRef: null,
      deckData: null,
      error: { status: 404 as const, message: "Deck not found" },
    };
  }

  const deckData = deckDoc.data()!;
  if (deckData.user_email !== userEmail) {
    return {
      deckRef: null,
      deckData: null,
      error: { status: 403 as const, message: "Access denied" },
    };
  }

  return { deckRef, deckData, error: null };
}

type TemporaryDeckMetadata = {
  deck_id?: string;
  card_metadata?: CardMetadata[];
  rules?: UserDeck["rules"];
  mechanics?: UserDeck["mechanics"];
  design_philosophy?: string;
  name?: string;
  description?: string;
};

/**
 * A chatbot conversation can enrich a card (concept/narrative/...) before it's saved,
 * storing the result on the user's temporary deck. Looks up that enriched version.
 */
export function findEnrichedCardData(
  deckMetadata: TemporaryDeckMetadata | undefined,
  cardTitle: string,
): CardMetadata | undefined {
  if (
    !deckMetadata ||
    deckMetadata.deck_id !== "temporary-deck" ||
    !deckMetadata.card_metadata
  ) {
    return undefined;
  }
  return deckMetadata.card_metadata.find(
    (card) => card.card_id === "temporary-card" || card.title === cardTitle,
  );
}

/**
 * Copies rules/mechanics/design philosophy (and name/description, if enriched) from a
 * user's temporary deck onto the Firestore update for the deck they just saved a card to.
 */
export function mergeTemporaryDeckMetadata(
  updateData: Record<string, unknown>,
  deckMetadata: TemporaryDeckMetadata | undefined,
) {
  if (!deckMetadata || deckMetadata.deck_id !== "temporary-deck") return;

  if (deckMetadata.rules) updateData.rules = deckMetadata.rules;
  if (deckMetadata.mechanics) updateData.mechanics = deckMetadata.mechanics;
  if (deckMetadata.design_philosophy !== undefined)
    updateData.design_philosophy = deckMetadata.design_philosophy;
  if (deckMetadata.name && deckMetadata.name !== "Temporary Deck")
    updateData.name = deckMetadata.name;
  if (deckMetadata.description && deckMetadata.description !== "")
    updateData.description = deckMetadata.description;
}
