// src/lib/googleCloudStorage.ts
import "server-only";
import { Storage } from "@google-cloud/storage";
import { SecretManagerServiceClient } from "@google-cloud/secret-manager";

// Folder structure constants
export const ASSET_FOLDERS = {
  DECKS: "Decks",
  TEMPLATES: "Templates",
  CUSTOM_ELEMENTS: "CustomElements",
} as const;

/**
 * Utility functions for path construction
 */
export function sanitizeForPath(text: string | null | undefined): string {
  if (!text || typeof text !== "string") {
    return "untitled";
  }

  const sanitized = text
    .replace(/[^a-zA-Z0-9@.\s-]/g, "_")
    .replace(/\s+/g, "_");

  if (!sanitized || sanitized.match(/^_*$/)) {
    return "untitled";
  }

  return sanitized;
}

export function buildAssetPath(
  userEmail: string,
  assetType: keyof typeof ASSET_FOLDERS,
  filename: string,
  subFolder?: string,
): string {
  const sanitizedEmail = sanitizeForPath(userEmail);
  const folder = ASSET_FOLDERS[assetType];

  if (subFolder) {
    // Handle multi-level subfolders by sanitizing each part separately
    const subFolderParts = subFolder.split("/");
    const sanitizedSubFolderParts = subFolderParts.map((part) =>
      sanitizeForPath(part),
    );
    const sanitizedSubFolder = sanitizedSubFolderParts.join("/");
    return `${sanitizedEmail}/${folder}/${sanitizedSubFolder}/${filename}`;
  }

  return `${sanitizedEmail}/${folder}/${filename}`;
}

// Cache to avoid repeated calls
let cachedStorage: Storage | null = null;

/**
 * Get Google Cloud Storage client with service account from Secret Manager
 */
async function getStorageClient(): Promise<Storage> {
  if (cachedStorage) {
    return cachedStorage;
  }

  try {
    const isBuildTime =
      process.env.NEXT_PHASE === "phase-production-build" ||
      process.env.NEXT_PHASE === "phase-development-build";
    const project_code = process.env.PROJECT_CODE;

    // Only validate at runtime, not during build
    if (!isBuildTime && !project_code) {
      throw new Error("PROJECT_CODE environment variable is required");
    }

    // During build time, return a placeholder storage instance
    if (isBuildTime || !project_code) {
      return new Storage();
    }

    // Use the same service account as Firebase Admin
    const secretClient = new SecretManagerServiceClient();

    const [privateKeyResponse, clientEmailResponse, projectIdResponse] =
      await Promise.all([
        secretClient.accessSecretVersion({
          name: `projects/${project_code}/secrets/${process.env.SECRET_FIRESTORE_USER_NAME}/versions/latest`,
        }),
        secretClient.accessSecretVersion({
          name: `projects/${project_code}/secrets/${process.env.SECRET_FIREBASE_CLIENT_EMAIL}/versions/latest`,
        }),
        secretClient.accessSecretVersion({
          name: `projects/${project_code}/secrets/${process.env.SECRET_PROJECT_ID}/versions/latest`,
        }),
      ]);

    const privateKey = privateKeyResponse[0].payload?.data?.toString();
    const clientEmail = clientEmailResponse[0].payload?.data?.toString();
    const projectId = projectIdResponse[0].payload?.data?.toString();

    if (!privateKey || !clientEmail || !projectId) {
      throw new Error("Unable to retrieve all required secrets for GCS");
    }

    cachedStorage = new Storage({
      projectId,
      credentials: {
        client_email: clientEmail,
        private_key: privateKey.replace(/\\n/g, "\n"),
      },
    });

    return cachedStorage;
  } catch (error) {
    console.error("Error initializing Google Cloud Storage:", error);

    // Fallback to environment variables
    const fallbackStorage = new Storage({
      projectId: process.env.FIREBASE_PROJECT_ID,
      credentials: {
        client_email: process.env.FIREBASE_CLIENT_EMAIL,
        private_key: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
      },
    });

    cachedStorage = fallbackStorage;
    return fallbackStorage;
  }
}

/**
 * Get the user assets bucket
 */
export async function getUserAssetsBucket() {
  const storage = await getStorageClient();
  const isBuildTime =
    process.env.NEXT_PHASE === "phase-production-build" ||
    process.env.NEXT_PHASE === "phase-development-build";

  if (typeof window === "undefined") {
    const bucketName =
      process.env.GCS_BUCKET_NAME_USER_ASSETS ||
      process.env.NEXT_PUBLIC_GCS_BUCKET_NAME_USER_ASSETS;

    // Only validate at runtime, not during build
    if (!isBuildTime && !bucketName) {
      throw new Error(
        "GCS_BUCKET_NAME_USER_ASSETS environment variable is required. Please check ENVIRONMENT_SETUP.md for configuration instructions.",
      );
    }

    return storage.bucket(bucketName || "build-time-placeholder");
  }

  throw new Error("getUserAssetsBucket should only be called on server side");
}

/**
 * Delete a file from the user assets bucket
 */
export async function deleteUserAsset(filePath: string): Promise<void> {
  try {
    const bucket = await getUserAssetsBucket();
    const file = bucket.file(filePath);

    await file.delete();
    console.log(`✅ Deleted file: ${filePath}`);
  } catch (error) {
    console.error("Error deleting user asset:", error);
    throw new Error("Failed to delete asset from Google Cloud Storage");
  }
}

/**
 * Generate a signed URL for temporary access to a private file
 */
export async function generateSignedUrl(
  filePath: string,
  expirationMinutes: number = 60,
): Promise<string> {
  try {
    const bucket = await getUserAssetsBucket();
    const file = bucket.file(filePath);

    const [signedUrl] = await file.getSignedUrl({
      action: "read",
      expires: Date.now() + expirationMinutes * 60 * 1000,
    });

    return signedUrl;
  } catch (error) {
    console.error("Error generating signed URL:", error);
    throw new Error("Failed to generate signed URL");
  }
}

/**
 * List assets by type for a user
 */
export async function listUserAssetsByType(
  userEmail: string,
  assetType: keyof typeof ASSET_FOLDERS,
): Promise<string[]> {
  try {
    const bucket = await getUserAssetsBucket();
    const sanitizedEmail = sanitizeForPath(userEmail);
    const prefix = `${sanitizedEmail}/${ASSET_FOLDERS[assetType]}/`;

    const [files] = await bucket.getFiles({ prefix });

    return files.map((file) => file.name);
  } catch (error) {
    console.error(`Error listing user ${assetType}:`, error);
    throw new Error(`Failed to list user ${assetType}`);
  }
}

/**
 * List user templates
 */
export async function listUserTemplates(userEmail: string): Promise<string[]> {
  return listUserAssetsByType(userEmail, "TEMPLATES");
}

/**
 * List user custom elements
 */
export async function listUserCustomElements(
  userEmail: string,
): Promise<string[]> {
  return listUserAssetsByType(userEmail, "CUSTOM_ELEMENTS");
}

/**
 * Save multiple versions of a card (high-res, low-res) to GCS
 */
export async function saveCardWithResolutions(
  userEmail: string,
  deckName: string,
  cardId: string,
  highResBuffer: Buffer,
  lowResBuffer: Buffer,
): Promise<{ highResPath: string; lowResPath: string }> {
  const sanitizedCardId = sanitizeForPath(cardId);
  const highResFilename = `${sanitizedCardId}.png`;
  const lowResFilename = `${sanitizedCardId}.webp`;

  const metadata = {
    deckName: deckName,
    cardId: cardId,
  };

  try {
    const highResPath = await saveAssetToGCS(
      userEmail,
      "DECKS",
      highResFilename,
      highResBuffer,
      "image/png",
      `${deckName}/Card_high_resolution`,
      metadata,
    );

    const lowResPath = await saveAssetToGCS(
      userEmail,
      "DECKS",
      lowResFilename,
      lowResBuffer,
      "image/webp",
      `${deckName}/Card_low_resolution`,
      metadata,
    );

    console.log(
      `High-res saved to: ${highResPath} Low-res saved to: ${lowResPath}`,
    );

    return { highResPath, lowResPath };
  } catch (error) {
    console.error("Error in saveCardWithResolutions:", error);
    throw error;
  }
}

/**
 * Save the background image of a card to GCS
 */
export async function saveCardImageToGCS(
  userEmail: string,
  deckName: string,
  cardId: string,
  imageBuffer: Buffer,
): Promise<string> {
  const sanitizedCardId = sanitizeForPath(cardId);
  const filename = `${sanitizedCardId}.png`;

  return saveAssetToGCS(
    userEmail,
    "DECKS",
    filename,
    imageBuffer,
    "image/png",
    `${deckName}/Image`,
    {
      deckName: deckName,
      cardId: cardId,
      type: "background_image",
    },
  );
}

/**
 * Generic function to save an asset to GCS
 */
export async function saveAssetToGCS(
  userEmail: string,
  assetType: keyof typeof ASSET_FOLDERS,
  filename: string,
  buffer: Buffer,
  contentType: string = "image/png",
  subFolder?: string,
  metadata?: Record<string, string>,
): Promise<string> {
  try {
    const bucket = await getUserAssetsBucket();

    const filePath = buildAssetPath(userEmail, assetType, filename, subFolder);

    const file = bucket.file(filePath);

    await file.save(buffer, {
      metadata: {
        contentType,
        metadata: {
          uploadedBy: userEmail,
          uploadedAt: new Date().toISOString(),
          assetType: ASSET_FOLDERS[assetType],
          ...metadata,
        },
      },
    });

    // Return the file path (not a public URL)
    return filePath;
  } catch (error) {
    console.error("Error uploading asset to GCS:", error);
    throw new Error("Failed to upload asset");
  }
}

/**
 * Save a template image to GCS
 */
export async function saveTemplateToGCS(
  userEmail: string,
  templateName: string,
  imageBuffer: Buffer,
  metadata?: Record<string, string>,
): Promise<string> {
  const sanitizedTemplateName = sanitizeForPath(templateName);
  const filename = `${sanitizedTemplateName}.png`;

  return saveAssetToGCS(
    userEmail,
    "TEMPLATES",
    filename,
    imageBuffer,
    "image/png",
    undefined,
    {
      templateName: templateName,
      ...metadata,
    },
  );
}

/**
 * Save a custom element to GCS
 */
export async function saveCustomElementToGCS(
  userEmail: string,
  elementName: string,
  imageBuffer: Buffer,
  metadata?: Record<string, string>,
): Promise<string> {
  const sanitizedElementName = sanitizeForPath(elementName);
  const filename = `${sanitizedElementName}.png`;

  return saveAssetToGCS(
    userEmail,
    "CUSTOM_ELEMENTS",
    filename,
    imageBuffer,
    "image/png",
    undefined,
    {
      elementName: elementName,
      ...metadata,
    },
  );
}

/**
 * Generic function to delete an asset from GCS
 */
export async function deleteAssetFromGCS(
  userEmail: string,
  assetType: keyof typeof ASSET_FOLDERS,
  filename: string,
  subFolder?: string,
): Promise<void> {
  try {
    const filePath = buildAssetPath(userEmail, assetType, filename, subFolder);

    await deleteUserAsset(filePath);

    console.log(`Asset deleted successfully: ${filePath}`);
  } catch (error) {
    console.error("Error deleting asset from GCS:", error);
    throw new Error("Failed to delete asset from Google Cloud Storage");
  }
}

/**
 * Delete a card from GCS
 */
export async function deleteCardFromGCS(
  userEmail: string,
  deckName: string,
  cardId: string,
): Promise<void> {
  const sanitizedCardId = sanitizeForPath(cardId);
  const filename = `${sanitizedCardId}.png`;

  return deleteAssetFromGCS(userEmail, "DECKS", filename, deckName);
}

/**
 * Delete a template from GCS
 */
export async function deleteTemplateFromGCS(
  userEmail: string,
  templateName: string,
): Promise<void> {
  const sanitizedTemplateName = sanitizeForPath(templateName);
  const filename = `${sanitizedTemplateName}.png`;

  return deleteAssetFromGCS(userEmail, "TEMPLATES", filename);
}

/**
 * Delete a custom element from GCS
 */
export async function deleteCustomElementFromGCS(
  userEmail: string,
  elementName: string,
): Promise<void> {
  const sanitizedElementName = sanitizeForPath(elementName);
  const filename = `${sanitizedElementName}.png`;

  return deleteAssetFromGCS(userEmail, "CUSTOM_ELEMENTS", filename);
}

/**
 * Get a secure URL for displaying an image via your API
 * This creates a URL that goes through your /api/image/serve endpoint
 */
export function getSecureImageUrl(filePath: string): string {
  // For server-side, use relative path to avoid port issues
  return `/api/image/serve?path=${encodeURIComponent(filePath)}`;
}

/**
 * Resize an image buffer to create low resolution version
 */
export async function resizeImageBuffer(
  imageBuffer: Buffer,
  targetWidth: number = 350,
  targetHeight: number = 490,
): Promise<Buffer> {
  try {
    // Import sharp dynamically to avoid build issues if not installed
    const sharp = (await import("sharp")).default;

    console.log(
      `Resizing image from buffer of size ${imageBuffer.length} bytes to ${targetWidth}x${targetHeight}`,
    );

    const resizedBuffer = await sharp(imageBuffer)
      .resize(targetWidth, targetHeight, {
        fit: "inside",
        withoutEnlargement: false,
      })
      .webp({ quality: 80 })
      .toBuffer();

    console.log(
      `Resized image to buffer of size ${resizedBuffer.length} bytes`,
    );
    return resizedBuffer;
  } catch (error) {
    console.warn(
      "Sharp not available or failed, returning original buffer for low-res version:",
      error,
    );
    // Fallback: return original buffer if sharp is not available
    return imageBuffer;
  }
}
