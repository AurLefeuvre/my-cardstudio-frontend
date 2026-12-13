import "server-only";
import { getAdminDbCustom } from "./firebaseAdmin";

/**
 * Secure internal API utilities
 * Replaces unsafe fetch calls with direct database operations
 */

export interface CreditConsumeResult {
  success: boolean;
  remainingCredits: number;
  error?: string;
  currentCredits?: number;
  requiredCredits?: number;
}

/**
 * Securely consume credits without HTTP calls
 */
export async function consumeCreditsSecurely(
  userEmail: string,
  action: string,
  cost: number = 1,
): Promise<CreditConsumeResult> {
  try {
    const adminDb = await getAdminDbCustom();
    const usersRef = adminDb.collection("users");

    const userQuery = usersRef.where("email", "==", userEmail);
    const userSnapshot = await userQuery.get();

    if (userSnapshot.empty) {
      return {
        success: false,
        remainingCredits: 0,
        error: "User not found",
      };
    }

    const userDoc = userSnapshot.docs[0];
    const userData = userDoc.data();
    const currentCredits = userData.credits || 0;

    if (cost > 0) {
      if (currentCredits < cost) {
        return {
          success: false,
          remainingCredits: currentCredits,
          error: "Insufficient credits",
          currentCredits,
          requiredCredits: cost,
        };
      }

      const newCredits = currentCredits - cost;
      await userDoc.ref.update({
        credits: newCredits,
        lastLoginAt: new Date(),
      });

      return {
        success: true,
        remainingCredits: newCredits,
      };
    } else {
      await userDoc.ref.update({
        lastLoginAt: new Date(),
      });

      return {
        success: true,
        remainingCredits: currentCredits,
      };
    }
  } catch (_error) {
    return {
      success: false,
      remainingCredits: 0,
      error: "Database error",
    };
  }
}

/**
 * Validate and sanitize prompt input
 */
export function validateAndSanitizePrompt(prompt: string): {
  isValid: boolean;
  sanitized: string;
  error?: string;
} {
  if (!prompt || typeof prompt !== "string") {
    return {
      isValid: false,
      sanitized: "",
      error: "Prompt is required",
    };
  }

  const MAX_PROMPT_LENGTH = 5000;
  if (prompt.length > MAX_PROMPT_LENGTH) {
    return {
      isValid: false,
      sanitized: "",
      error: `Prompt too long (max ${MAX_PROMPT_LENGTH} characters)`,
    };
  }

  const sanitized = prompt
    .trim()
    .replace(/[<>\"'&]/g, "") // strip characters usable for HTML/script injection
    .replace(/\s+/g, " ")
    .substring(0, MAX_PROMPT_LENGTH);

  if (sanitized.length < 1) {
    return {
      isValid: false,
      sanitized: "",
      error: "Prompt cannot be empty after sanitization",
    };
  }

  const inappropriatePatterns = [
    /\b(hack|exploit|inject|script|eval|function|javascript)\b/i,
    /\b(nude|naked|sex|porn|adult)\b/i,
    /\b(violence|kill|murder|bomb|terrorist)\b/i,
  ];

  for (const pattern of inappropriatePatterns) {
    if (pattern.test(sanitized)) {
      return {
        isValid: false,
        sanitized: "",
        error: "Prompt contains inappropriate content",
      };
    }
  }

  return {
    isValid: true,
    sanitized,
  };
}

const rateLimitCache = new Map<string, { count: number; resetTime: number }>();

export function checkRateLimit(
  identifier: string,
  maxRequests: number = 10,
  windowMs: number = 15 * 60 * 1000, // 15 minutes
): { allowed: boolean; resetTime?: number } {
  const now = Date.now();
  const existing = rateLimitCache.get(identifier);

  if (existing && now > existing.resetTime) {
    rateLimitCache.delete(identifier);
  }

  const current = rateLimitCache.get(identifier);

  if (!current) {
    rateLimitCache.set(identifier, {
      count: 1,
      resetTime: now + windowMs,
    });
    return { allowed: true };
  }

  if (current.count >= maxRequests) {
    return {
      allowed: false,
      resetTime: current.resetTime,
    };
  }

  current.count++;
  return { allowed: true };
}

export function createSecureErrorResponse(
  error: unknown,
  userMessage: string = "An error occurred",
  _statusCode: number = 500,
) {
  // Never expose internal error details in production
  const isDevelopment = process.env.NODE_ENV === "development";

  return {
    error: userMessage,
    ...(isDevelopment && {
      details: error instanceof Error ? error.message : "Unknown error",
    }),
  };
}
