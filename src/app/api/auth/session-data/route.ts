import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);

    if (!session) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    // Return only the safe token fields
    return NextResponse.json({
      user: {
        id: session.user?.id,
        email: session.user?.email,
        pseudo: session.user?.pseudo,
        role: session.user?.role,
        isNewUser: session.user?.isNewUser,
        googleId: session.user?.googleId || "",
      },
    });
  } catch (error) {
    console.error("Session data error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
