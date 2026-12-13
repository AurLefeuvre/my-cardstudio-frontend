import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import {
  listUserCustomElements,
  saveCustomElementToGCS,
  deleteCustomElementFromGCS,
  getSecureImageUrl,
} from "@/lib/googleCloudStorage";

export async function GET() {
  try {
    const { session, unauthorized } = await requireSession();
    if (unauthorized) return unauthorized;

    const elements = await listUserCustomElements(session.user.email);

    const elementsWithUrls = elements.map((filePath) => ({
      filePath,
      url: getSecureImageUrl(filePath),
      name: filePath.split("/").pop()?.replace(".png", "") || "Unknown",
    }));

    return NextResponse.json({ elements: elementsWithUrls });
  } catch (error) {
    console.error("Error listing custom elements:", error);
    return NextResponse.json(
      { error: "Failed to list custom elements" },
      { status: 500 },
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { session, unauthorized } = await requireSession();
    if (unauthorized) return unauthorized;

    const formData = await request.formData();
    const file = formData.get("file") as File;
    const elementName = formData.get("name") as string;
    const category = formData.get("category") as string; // Optional

    if (!file || !elementName) {
      return NextResponse.json(
        { error: "File and name are required" },
        { status: 400 },
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const filePath = await saveCustomElementToGCS(
      session.user.email,
      elementName,
      buffer,
      {
        originalName: file.name,
        fileSize: file.size.toString(),
        mimeType: file.type,
        ...(category && { category }),
      },
    );

    return NextResponse.json({
      success: true,
      filePath,
      url: getSecureImageUrl(filePath),
    });
  } catch (error) {
    console.error("Error uploading custom element:", error);
    return NextResponse.json(
      { error: "Failed to upload custom element" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { session, unauthorized } = await requireSession();
    if (unauthorized) return unauthorized;

    const { elementName } = await request.json();

    if (!elementName) {
      return NextResponse.json(
        { error: "Element name is required" },
        { status: 400 },
      );
    }

    await deleteCustomElementFromGCS(session.user.email, elementName);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting custom element:", error);
    return NextResponse.json(
      { error: "Failed to delete custom element" },
      { status: 500 },
    );
  }
}
