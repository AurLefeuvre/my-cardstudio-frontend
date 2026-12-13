import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { getUserAssetsBucket, sanitizeForPath } from "@/lib/googleCloudStorage";

export async function GET(request: NextRequest) {
  try {
    const { session, unauthorized } = await requireSession();
    if (unauthorized) return unauthorized;

    const { searchParams } = new URL(request.url);
    const filePath = searchParams.get("path");
    const filename = searchParams.get("filename") || "card.png";

    if (!filePath) {
      return NextResponse.json(
        { error: "File path is required" },
        { status: 400 },
      );
    }

    const userEmail = session.user.email;
    const sanitizedEmail = sanitizeForPath(userEmail);

    if (
      !filePath.startsWith(`${sanitizedEmail}/`) &&
      !filePath.startsWith(`users/${sanitizedEmail}/`)
    ) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const bucket = await getUserAssetsBucket();
    const file = bucket.file(filePath);

    const [exists] = await file.exists();
    if (!exists) {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }

    const [fileBuffer] = await file.download();

    // Convert Buffer to Uint8Array for NextResponse compatibility
    const uint8Array = new Uint8Array(fileBuffer);

    return new NextResponse(uint8Array, {
      headers: {
        "Content-Type": "image/png",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": fileBuffer.length.toString(),
      },
    });
  } catch (error) {
    console.error("Error downloading image:", error);
    return NextResponse.json(
      { error: "Failed to download image" },
      { status: 500 },
    );
  }
}
