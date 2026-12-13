import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import { generateSignedUrl, sanitizeForPath } from "@/lib/googleCloudStorage";

export async function GET(request: NextRequest) {
  try {
    const { session, unauthorized } = await requireSession();
    if (unauthorized) {
      console.error("❌ Image serve - Unauthorized: No session or email");
      return unauthorized;
    }

    const { searchParams } = new URL(request.url);
    const filePath = searchParams.get("path");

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
      console.error("❌ Access denied - Path does not start with user email");
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const signedUrl = await generateSignedUrl(filePath, 15);

    // Proxy the image through our server instead of redirecting to the signed URL, to avoid CORS
    const imageResponse = await fetch(signedUrl);

    if (!imageResponse.ok) {
      console.error(
        "❌ Image not found in GCS:",
        filePath,
        "Status:",
        imageResponse.status,
      );
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    }

    const imageBuffer = await imageResponse.arrayBuffer();
    const contentType =
      imageResponse.headers.get("content-type") || "image/png";

    return new NextResponse(imageBuffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=3600", // 1 hour
        "Access-Control-Allow-Origin": "*",
      },
    });
  } catch (error) {
    console.error("Error serving image:", error);
    return NextResponse.json(
      { error: "Failed to serve image" },
      { status: 500 },
    );
  }
}
