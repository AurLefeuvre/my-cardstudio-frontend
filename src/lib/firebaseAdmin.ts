import "server-only";
import {
  initializeApp,
  getApps,
  cert,
  ServiceAccount,
} from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { SecretManagerServiceClient } from "@google-cloud/secret-manager";

const secretClient = new SecretManagerServiceClient();

let cachedServiceAccount: ServiceAccount | null = null;

/**
 * Get secrets from Google Secret Manager
 */
async function getServiceAccountFromSecrets(): Promise<ServiceAccount> {
  if (cachedServiceAccount) {
    return cachedServiceAccount;
  }

  try {
    const project_code = process.env.PROJECT_CODE;
    const secretUserName = process.env.SECRET_FIRESTORE_USER_NAME;
    const secretClientEmail = process.env.SECRET_FIREBASE_CLIENT_EMAIL;
    const secretProjectId = process.env.SECRET_PROJECT_ID;

    if (
      !project_code ||
      !secretUserName ||
      !secretClientEmail ||
      !secretProjectId
    ) {
      throw new Error(
        "Missing required environment variables for Secret Manager",
      );
    }

    const [privateKeyResponse, clientEmailResponse, projectIdResponse] =
      await Promise.all([
        secretClient.accessSecretVersion({
          name: `projects/${project_code}/secrets/${secretUserName}/versions/latest`,
        }),
        secretClient.accessSecretVersion({
          name: `projects/${project_code}/secrets/${secretClientEmail}/versions/latest`,
        }),
        secretClient.accessSecretVersion({
          name: `projects/${project_code}/secrets/${secretProjectId}/versions/latest`,
        }),
      ]);

    const privateKey = privateKeyResponse[0].payload?.data?.toString();
    const clientEmail = clientEmailResponse[0].payload?.data?.toString();
    const projectId = projectIdResponse[0].payload?.data?.toString();

    if (!privateKey || !clientEmail || !projectId) {
      throw new Error(
        "Secret Manager returned empty values for one or more secrets",
      );
    }

    cachedServiceAccount = {
      projectId,
      clientEmail,
      privateKey: privateKey.replace(/\\n/g, "\n"),
    };

    return cachedServiceAccount;
  } catch (error) {
    const isBuildTime =
      process.env.NEXT_PHASE === "phase-production-build" ||
      process.env.NEXT_PHASE === "phase-development-build";

    console.error("[Firebase Admin] ❌ Error getting service account:", {
      error: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : undefined,
      isBuildTime,
      NEXT_PHASE: process.env.NEXT_PHASE,
    });

    // Allow build to proceed with placeholder values
    if (isBuildTime) {
      cachedServiceAccount = {
        projectId: "build-time-placeholder",
        clientEmail: "build-time-placeholder",
        privateKey: "build-time-placeholder",
      };
      return cachedServiceAccount;
    }

    // At runtime, fail if secrets are not available
    throw new Error(
      "Failed to initialize Firebase Admin: Secret Manager configuration error",
    );
  }
}

/**
 * Initialize Firebase Admin with Secret Manager
 */
async function initializeFirebaseAdmin() {
  if (getApps().length > 0) {
    console.log(
      "[Firebase Admin] ℹ️ Firebase Admin already initialized, reusing existing app",
    );
    return;
  }

  try {
    const serviceAccount = await getServiceAccountFromSecrets();

    // Double-check after async operation (race condition protection)
    if (getApps().length > 0) {
      console.log(
        "[Firebase Admin] ℹ️ Firebase Admin was initialized during async operation, reusing existing app",
      );
      return;
    }

    initializeApp({
      credential: cert(serviceAccount),
      databaseURL: `https://${serviceAccount.projectId}.firebaseio.com`,
    });

    console.log("[Firebase Admin] ✅ Firebase Admin initialized successfully");
  } catch (error) {
    console.error("[Firebase Admin] ❌ Failed to initialize Firebase Admin:", {
      error: error instanceof Error ? error.message : "Unknown error",
      stack: error instanceof Error ? error.stack : undefined,
    });
    throw error;
  }
}

let initPromise: Promise<void> | null = null;
let isInitializing = false;

function ensureInitialized(): Promise<void> {
  if (getApps().length > 0) {
    return Promise.resolve();
  }

  // If initialization is in progress, wait for it
  if (!initPromise && !isInitializing) {
    isInitializing = true;
    initPromise = initializeFirebaseAdmin().finally(() => {
      isInitializing = false;
    });
  }

  return initPromise || Promise.resolve();
}

export async function getAdminDb() {
  await ensureInitialized();
  const db = getFirestore();
  return db;
}

export async function getAdminDbCustom() {
  try {
    await ensureInitialized();
    const db = getFirestore("user-my-card-studio");
    return db;
  } catch (error) {
    console.error("[Firebase Admin] ❌ Error getting custom db:", {
      error: error instanceof Error ? error.message : "Unknown error",
    });
    throw error;
  }
}
