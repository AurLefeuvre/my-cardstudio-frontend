import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "../../../../lib/auth";
import {
  consumeCreditsSecurely,
  validateAndSanitizePrompt,
  checkRateLimit,
  createSecureErrorResponse,
} from "../../../../lib/secureInternalApi";

export async function POST(req: NextRequest) {
  try {
    const { session, unauthorized } = await requireSession({
      reply: "Authentication required. Please log in.",
      error: "Not authenticated",
    });
    if (unauthorized) return unauthorized;

    const clientIP =
      req.headers.get("x-forwarded-for") ||
      req.headers.get("x-real-ip") ||
      "unknown";
    const rateLimitKey = `char_gen_${session.user.email}_${clientIP}`;
    const rateLimit = checkRateLimit(rateLimitKey, 75, 15 * 60 * 1000); // 75 requests per 15 minutes

    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          reply: "Rate limit exceeded. Please try again later.",
          error: "Rate limited",
          resetTime: rateLimit.resetTime,
        },
        { status: 429 },
      );
    }

    const creditResult = await consumeCreditsSecurely(
      session.user.email,
      "generate_image",
      1,
    );

    if (!creditResult.success) {
      if (creditResult.error === "Insufficient credits") {
        return NextResponse.json(
          {
            reply:
              "⚠️ Insufficient credits to generate an image. Please purchase credits to continue.",
            error: "Insufficient credits",
            currentCredits: creditResult.currentCredits,
            requiredCredits: creditResult.requiredCredits,
          },
          { status: 402 },
        );
      }
      return NextResponse.json(
        {
          reply: "Credit system error. Please try again.",
          error: "Credit error",
        },
        { status: 500 },
      );
    }

    const body = await req.json().catch(() => ({}));
    const rawPrompt: string = body?.prompt ?? "";
    const faceimageBase64: string | undefined = body?.faceimageBase64;
    const customWidth: number | undefined = body?.width;
    const customHeight: number | undefined = body?.height;

    // NOTE: We do NOT resize faceimageBase64 here (unlike chat/route.ts)
    // Character generation requires full quality for best facial feature detection

    const promptValidation = validateAndSanitizePrompt(rawPrompt);
    if (!promptValidation.isValid) {
      return NextResponse.json(
        {
          error: "Invalid prompt",
          reply: promptValidation.error || "Please provide a valid prompt.",
        },
        { status: 400 },
      );
    }

    const prompt = promptValidation.sanitized;

    const FIXED_ARGS = {
      height: customHeight ? String(customHeight) : "768",
      width: customWidth ? String(customWidth) : "1024",
      num_outputs: "3",
    };

    const apiUrl = process.env.API_GEN_IMAGE_CHARACTER_URL;
    const apiToken = process.env.API_GEN_IMAGE_TOKEN;

    if (!faceimageBase64) {
      return NextResponse.json(
        {
          reply: "An image is required for this operation.",
          error: "Missing image",
        },
        { status: 400 },
      );
    }

    if (!apiToken || !apiUrl) {
      return NextResponse.json(
        {
          reply: "Service temporarily unavailable. Please try again later.",
          error: "Service unavailable",
        },
        { status: 503 },
      );
    }

    try {
      const apiRequestData = {
        prompt: prompt,
        face_image_base64: faceimageBase64,
        ...FIXED_ARGS,
      };

      // Call deployed Python API
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiToken}`,
        },
        body: JSON.stringify(apiRequestData),
      });

      if (!response.ok) {
        throw new Error(`External API error: ${response.status}`);
      }

      const data = await response.json();

      const reply = data.response || "Sorry, I couldn't process your request.";

      return NextResponse.json({
        reply,
        data,
        creditInfo: {
          consumed: 1,
          remaining: creditResult.remainingCredits,
        },
      });
    } catch (error) {
      // 🔒 Secure error handling - never expose internal details
      return NextResponse.json(
        {
          reply:
            "Sorry, I'm experiencing technical difficulties. Please try again shortly.",
          ...createSecureErrorResponse(error, "Character generation failed"),
        },
        { status: 500 },
      );
    }
  } catch (systemError) {
    // 🔒 Secure system error handling
    return NextResponse.json(
      {
        reply: "System error. Please try again later.",
        ...createSecureErrorResponse(systemError, "System error"),
      },
      { status: 500 },
    );
  }
}
