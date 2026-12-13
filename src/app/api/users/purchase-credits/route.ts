import { NextResponse } from "next/server";

// Désactivé : aucune intégration de paiement (Stripe ou autre) n'est branchée,
// donc cette route ne peut pas valider un achat réel. À réactiver une fois Stripe intégré.
export async function POST() {
  return NextResponse.json(
    { error: "Purchases are not available yet" },
    { status: 503 },
  );
}
