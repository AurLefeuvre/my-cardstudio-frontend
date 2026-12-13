import { redirect, notFound } from "next/navigation";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { getOwnedDeck } from "@/lib/decks";
import DeckClient from "./_components/DeckClient";

export default async function DeckGalleryPage({
  params,
}: {
  params: Promise<{ deckId: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    redirect("/auth/signin");
  }

  const { deckId } = await params;
  const owned = await getOwnedDeck(deckId, session.user.email);
  if (owned.error || !owned.deckData) {
    notFound();
  }

  const { deckData } = owned;

  return (
    <DeckClient
      deckId={deckId}
      initialDeck={{
        deck_id: deckId,
        name: deckData.name,
        description: deckData.description,
        date_creation: deckData.date_creation,
      }}
      initialCards={deckData.card_metadata || []}
    />
  );
}
