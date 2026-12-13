import { NextRequest, NextResponse } from "next/server";
import { getAdminDbCustom } from "../../../../lib/firebaseAdmin";
import { requireSession } from "../../../../lib/auth";

export async function POST(req: NextRequest) {
  try {
    const { session, unauthorized } = await requireSession({
      error: "Authentication required",
    });
    if (unauthorized) return unauthorized;

    const { newPseudo } = await req.json();

    if (!newPseudo || typeof newPseudo !== "string") {
      return NextResponse.json(
        {
          error: "Username required",
        },
        { status: 400 },
      );
    }

    const trimmedPseudo = newPseudo.trim();

    if (trimmedPseudo.length < 2) {
      return NextResponse.json(
        {
          error: "Username must contain at least 2 characters",
        },
        { status: 400 },
      );
    }

    if (trimmedPseudo.length > 20) {
      return NextResponse.json(
        {
          error: "Username cannot exceed 20 characters",
        },
        { status: 400 },
      );
    }

    // Allowed characters: letters, numbers, spaces, hyphens, underscores
    const allowedPattern = /^[a-zA-Z0-9\s\-_À-ÿ]+$/;
    if (!allowedPattern.test(trimmedPseudo)) {
      return NextResponse.json(
        {
          error: "Username contains unauthorized characters",
        },
        { status: 400 },
      );
    }

    // Firebase Admin SDK, targeting our custom (non-default) Firestore database
    const adminDb = await getAdminDbCustom();
    const usersRef = adminDb.collection("users");

    // Check username uniqueness (excluding current user)
    const pseudoQuery = usersRef.where("pseudo", "==", trimmedPseudo);
    const pseudoSnapshot = await pseudoQuery.get();

    if (!pseudoSnapshot.empty) {
      const existingUser = pseudoSnapshot.docs[0].data();
      if (existingUser.email !== session.user.email) {
        return NextResponse.json(
          {
            error: "This username is already used by another user",
          },
          { status: 409 },
        );
      }
    }

    const currentUserQuery = usersRef.where("email", "==", session.user.email);
    const currentUserSnapshot = await currentUserQuery.get();

    if (currentUserSnapshot.empty) {
      return NextResponse.json(
        {
          error: "User not found",
        },
        { status: 404 },
      );
    }

    const userDoc = currentUserSnapshot.docs[0];
    const currentUserData = userDoc.data();

    if (currentUserData.pseudo === trimmedPseudo) {
      return NextResponse.json({
        message: "Username is identical to current one",
        pseudo: trimmedPseudo,
      });
    }

    // Update ONLY username and lastLoginAt
    await userDoc.ref.update({
      pseudo: trimmedPseudo,
      lastLoginAt: new Date(),
    });

    return NextResponse.json({
      success: true,
      message: "Username updated successfully",
      pseudo: trimmedPseudo,
    });
  } catch (error) {
    return NextResponse.json(
      {
        error: "Server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
