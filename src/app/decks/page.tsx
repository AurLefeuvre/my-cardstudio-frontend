import { redirect } from "next/navigation";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { getUserDecks } from "@/lib/decks";
import DecksClient from "./_components/DecksClient";

export default async function DecksPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) {
    redirect("/auth/signin");
  }

  const decks = await getUserDecks(session.user.email);

  return <DecksClient initialDecks={decks} />;
}
