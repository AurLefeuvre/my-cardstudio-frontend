import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "@/lib/auth";
import {
  listUserTemplates,
  saveTemplateToGCS,
  deleteTemplateFromGCS,
  getSecureImageUrl,
} from "@/lib/googleCloudStorage";

export async function GET() {
  try {
    const { session, unauthorized } = await requireSession();
    if (unauthorized) return unauthorized;

    const templates = await listUserTemplates(session.user.email);

    const templatesWithUrls = templates.map((filePath) => ({
      filePath,
      url: getSecureImageUrl(filePath),
      name: filePath.split("/").pop()?.replace(".png", "") || "Unknown",
    }));

    return NextResponse.json({ templates: templatesWithUrls });
  } catch (error) {
    console.error("Error listing user templates:", error);
    return NextResponse.json(
      { error: "Failed to list user templates" },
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
    const templateName = formData.get("name") as string;

    if (!file || !templateName) {
      return NextResponse.json(
        { error: "File and name are required" },
        { status: 400 },
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const filePath = await saveTemplateToGCS(
      session.user.email,
      templateName,
      buffer,
      {
        originalName: file.name,
        fileSize: file.size.toString(),
        mimeType: file.type,
      },
    );

    return NextResponse.json({
      success: true,
      filePath,
      url: getSecureImageUrl(filePath),
    });
  } catch (error) {
    console.error("Error uploading user template:", error);
    return NextResponse.json(
      { error: "Failed to upload user template" },
      { status: 500 },
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { session, unauthorized } = await requireSession();
    if (unauthorized) return unauthorized;

    const { templateName } = await request.json();

    if (!templateName) {
      return NextResponse.json(
        { error: "Template name is required" },
        { status: 400 },
      );
    }

    await deleteTemplateFromGCS(session.user.email, templateName);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting user template:", error);
    return NextResponse.json(
      { error: "Failed to delete user template" },
      { status: 500 },
    );
  }
}
