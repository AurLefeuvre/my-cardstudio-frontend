"use server";

import { requireActionSession } from "@/lib/auth";
import { getAdminDbCustom } from "@/lib/firebaseAdmin";

export type UserProfile = {
  id: string;
  email: string;
  pseudo: string;
  name: string;
  role: "user" | "admin";
  credits: number;
  user_memory: Record<string, unknown> | null;
};

/** Fetches the signed-in user's own profile (credits, pseudo, memory). */
export async function getCurrentUser(): Promise<UserProfile | null> {
  const session = await requireActionSession();

  const adminDb = await getAdminDbCustom();
  const snapshot = await adminDb
    .collection("users")
    .where("email", "==", session.user.email)
    .get();
  if (snapshot.empty) return null;

  const doc = snapshot.docs[0];
  const data = doc.data();

  return {
    id: doc.id,
    email: data.email,
    pseudo: data.pseudo,
    name: data.name,
    role: data.role,
    credits: data.credits || 0,
    user_memory: data.user_memory || null,
  };
}

/** Creates the signed-in user's account document with their chosen pseudo (first sign-in flow). */
export async function setupUser(
  pseudo: string,
  name: string,
  googleId: string,
): Promise<{ userId: string }> {
  const session = await requireActionSession();

  if (!pseudo || !name || !googleId) {
    throw new Error("Missing data: pseudo, name, googleId required");
  }

  const adminDb = await getAdminDbCustom();
  const usersRef = adminDb.collection("users");

  const existing = await usersRef
    .where("email", "==", session.user.email)
    .get();
  if (!existing.empty) {
    throw new Error("ACCOUNT_EXISTS");
  }

  const newDocRef = usersRef.doc();
  const now = new Date();

  await newDocRef.set({
    id: newDocRef.id,
    email: session.user.email,
    pseudo: pseudo.trim(),
    name,
    role: "user",
    creationDate: now,
    lastLoginAt: now,
    googleId,
    credits: 20,
  });

  return { userId: newDocRef.id };
}
