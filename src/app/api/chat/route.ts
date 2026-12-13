import { NextRequest, NextResponse } from "next/server";
import { requireSession } from "../../../lib/auth";
import {
  validateAndSanitizePrompt,
  checkRateLimit,
  createSecureErrorResponse,
} from "../../../lib/secureInternalApi";
import { getAdminDbCustom } from "../../../lib/firebaseAdmin";
import type { UserDeck, CardMetadata } from "@/types/card";
import { resizeBase64Image } from "../../../lib/imageServerUtils";

// User memory structure - flexible but typed
type UserMemory = Record<string, unknown> | null;

export async function POST(req: NextRequest) {
  try {
    const { session, unauthorized } = await requireSession({
      reply: "Authentication required. Please log in to use the assistant.",
      error: "Not authenticated",
    });
    if (unauthorized) return unauthorized;

    const identifier = session.user.email;
    const rateLimitKey = `chat_${identifier}`;
    const rateLimit = checkRateLimit(rateLimitKey, 50, 15 * 60 * 1000); // 50 requests per 15 minutes

    if (!rateLimit.allowed) {
      return NextResponse.json(
        {
          reply: "Too many requests. Please slow down.",
          error: "Rate limited",
          resetTime: rateLimit.resetTime,
        },
        { status: 429 },
      );
    }

    const body = await req.json().catch(() => ({}));
    const rawUserMessage: string = body?.message ?? "";
    const conversationHistory: Array<{
      role: "user" | "assistant";
      content: string;
    }> = body?.messages ?? [];
    let faceimageBase64: string | undefined = body?.faceimageBase64;

    // Resize face image to low resolution for chat (30-60 KB target)
    // Note: /api/image/character keeps full resolution for better facial detection
    if (faceimageBase64) {
      faceimageBase64 = await resizeBase64Image(faceimageBase64, 512);
    }

    let currentCardBase64: string | undefined = body?.current_card_base64;

    // Resize card image to low resolution for chat (30-60 KB target)
    if (currentCardBase64) {
      currentCardBase64 = await resizeBase64Image(currentCardBase64, 512);
    }
    let currentDeckMetadata: string | UserDeck | undefined =
      body?.current_deck_metadata;
    const cardId: string | undefined = body?.card_id;
    const imageGenerationSource: string =
      body?.image_generation_source || "chat-message";
    const messageContext: string = body?.message_context || "general";
    const messageRunButton: string = body?.message_run_button || "chat-send";
    const currentCardId: string = body?.current_card_id || "temporary-card";
    const askCreateRules: boolean = body?.ask_create_rules || false;
    const templateConfig: string | undefined = body?.template_config;

    // Ensure consistency: if card is temporary, deck must be temporary too
    if (currentCardId === "temporary-card" && currentDeckMetadata) {
      try {
        const deckData: UserDeck =
          typeof currentDeckMetadata === "string"
            ? (JSON.parse(currentDeckMetadata) as UserDeck)
            : currentDeckMetadata;
        deckData.deck_id = "temporary-deck";
        currentDeckMetadata =
          typeof body?.current_deck_metadata === "string"
            ? JSON.stringify(deckData)
            : deckData;
      } catch (e) {
        console.error("Error parsing deck metadata:", e);
      }
    }

    const userMemory: UserMemory = body?.user_memory;

    const messageValidation = validateAndSanitizePrompt(rawUserMessage);
    if (!messageValidation.isValid) {
      return NextResponse.json(
        {
          error: "Invalid message",
          reply: messageValidation.error || "Please provide a valid message.",
        },
        { status: 400 },
      );
    }

    const userMessage = messageValidation.sanitized;

    const apiToken = process.env.API_CARD_ASSISTANT_TOKEN;
    const apiUrl = process.env.API_CARD_ASSISTANT_URL;

    if (!apiToken || !apiUrl) {
      return NextResponse.json(
        {
          reply:
            "Chat service temporarily unavailable. Please try again later.",
          error: "Service unavailable",
        },
        { status: 503 },
      );
    }

    // Build messages for Python API
    const messages = [
      ...conversationHistory,
      { role: "user" as const, content: userMessage },
    ];

    const apiRequestData: {
      messages: Array<{ role: "user" | "assistant"; content: string }>;
      face_base64?: string;
      current_card_base64?: string;
      current_deck_metadata?: string | UserDeck;
      card_id?: string;
      image_generation_source?: string;
      message_context?: string;
      message_run_button?: string;
      current_card_id?: string;
      user_memory?: UserMemory;
      user_firstname?: string;
      ask_create_rules?: boolean;
      template_config?: string;
    } = {
      messages: messages,
    };

    // Add base64 image if provided (face/selfie image) - already resized at request start
    if (faceimageBase64) {
      apiRequestData.face_base64 = faceimageBase64;
    }

    // Add current card as base64 if provided (low resolution canvas)
    if (currentCardBase64) {
      apiRequestData.current_card_base64 = currentCardBase64;
    }

    if (cardId) {
      apiRequestData.card_id = cardId;
    }

    // Deck metadata is sent even when the deck is still the empty temporary deck
    if (currentDeckMetadata) {
      apiRequestData.current_deck_metadata = currentDeckMetadata;
    }

    apiRequestData.image_generation_source = imageGenerationSource;
    apiRequestData.message_context = messageContext;
    apiRequestData.message_run_button = messageRunButton;
    apiRequestData.current_card_id = currentCardId;

    if (userMemory) {
      apiRequestData.user_memory = userMemory;
    }

    if (session?.user?.name) {
      apiRequestData.user_firstname = session.user.name.split(" ")[0];
    } else {
      apiRequestData.user_firstname = "";
    }
    apiRequestData.ask_create_rules = askCreateRules;

    if (templateConfig) {
      apiRequestData.template_config = templateConfig;
    }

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

    const shouldGenerateImage = data.generate_image === true;
    const imageModel = data.image_model;
    const imagePrompt = data.prompt;

    const responseUserMemory = data.user_memory;
    const isUserModified = data.is_user_modified === true;

    const responseDeckMetadata = data.deck_metadata;
    const isDeckModified = data.is_deck_modified === true;

    const hasModificationCardProposal =
      data.has_modification_card_proposal === true;
    const cardMetadataModified = data.card_metadata_modified;

    const hasCardListIdea = data.has_card_list_idea === true;
    const cardList = data.card_list || [];

    if (isUserModified && responseUserMemory && session?.user?.email) {
      try {
        const db = await getAdminDbCustom();
        const usersCollection = db.collection("users");

        const userQuery = await usersCollection
          .where("email", "==", session.user.email)
          .get();

        if (!userQuery.empty) {
          const userDoc = userQuery.docs[0];
          await userDoc.ref.update({
            user_memory: responseUserMemory,
          });
        }
      } catch (firestoreError) {
        // Log error but don't fail the request
        console.error(
          "Failed to update user memory in Firestore:",
          firestoreError,
        );
      }
    }

    if (isDeckModified && responseDeckMetadata && session?.user?.email) {
      try {
        const db = await getAdminDbCustom();
        const decksCollection = db.collection("user_deck");

        if (responseDeckMetadata.deck_id === "temporary-deck") {
          // Maintains a single temporary deck per user that gets enriched over time
          const tempDeckQuery = await decksCollection
            .where("deck_id", "==", "temporary-deck")
            .where("user_email", "==", session.user.email)
            .get();

          const deckData: Partial<UserDeck> & {
            deck_id: string;
            user_email: string;
            user_id: string;
            date_updated: string;
          } = {
            deck_id: "temporary-deck",
            user_email: session.user.email,
            user_id: session.user.id || session.user.email,
            date_updated: new Date().toISOString(),
            name: responseDeckMetadata.name || "Temporary Deck",
            description: responseDeckMetadata.description || "",
            coverUrl: responseDeckMetadata.coverUrl || "",
            illustrationCardIndex:
              responseDeckMetadata.illustrationCardIndex ?? 0,
            rules: responseDeckMetadata.rules || {
              setup: [],
              turn_structure: [],
              win_conditions: [],
              lose_conditions: [],
              special_rules: [],
            },
            mechanics: responseDeckMetadata.mechanics || [],
            design_philosophy: responseDeckMetadata.design_philosophy || "",
            card_metadata: (responseDeckMetadata.card_metadata || []).map(
              (card: CardMetadata) => ({
                ...card,
                concept: card.concept || "",
                narrative: card.narrative || "",
                mechanics_link: card.mechanics_link || "",
                related_cards: card.related_cards || [],
              }),
            ),
          };

          if (tempDeckQuery.empty) {
            // decksCollection.add() generates the document ID
            deckData.date_creation = new Date().toISOString();
            await decksCollection.add(deckData);
          } else {
            const tempDeckDoc = tempDeckQuery.docs[0];
            await tempDeckDoc.ref.update(deckData);
          }
        } else {
          // Saved deck, with a real UUID
          const deckQuery = await decksCollection
            .where("deck_id", "==", responseDeckMetadata.deck_id)
            .where("user_email", "==", session.user.email)
            .get();

          if (!deckQuery.empty) {
            const deckDoc = deckQuery.docs[0];
            const existingDeckData = deckDoc.data();

            // NEVER update user_email, user_id, deck_id, date_creation, or card_metadata here
            const updateData: Partial<UserDeck> & { date_updated: string } = {
              date_updated: new Date().toISOString(),
              ...(responseDeckMetadata.name && {
                name: responseDeckMetadata.name,
              }),
              ...(responseDeckMetadata.description !== undefined && {
                description: responseDeckMetadata.description,
              }),
              ...(responseDeckMetadata.coverUrl !== undefined && {
                coverUrl: responseDeckMetadata.coverUrl,
              }),
              ...(responseDeckMetadata.illustrationCardIndex !== undefined && {
                illustrationCardIndex:
                  responseDeckMetadata.illustrationCardIndex,
              }),
              rules: responseDeckMetadata.rules || {
                setup: [],
                turn_structure: [],
                win_conditions: [],
                lose_conditions: [],
                special_rules: [],
              },
              mechanics: responseDeckMetadata.mechanics || [],
              design_philosophy: responseDeckMetadata.design_philosophy || "",
            };

            // Merge card metadata instead of replacing it, so saved cards aren't lost
            // when the chatbot updates deck metadata
            if (
              responseDeckMetadata.card_metadata &&
              Array.isArray(responseDeckMetadata.card_metadata)
            ) {
              const existingCards = existingDeckData?.card_metadata || [];
              const newCards = responseDeckMetadata.card_metadata;

              const mergedCards = [...existingCards];
              newCards.forEach((newCard: CardMetadata) => {
                const existingIndex = mergedCards.findIndex(
                  (c: CardMetadata) => c.card_id === newCard.card_id,
                );
                if (existingIndex >= 0) {
                  mergedCards[existingIndex] = {
                    ...mergedCards[existingIndex],
                    concept:
                      newCard.concept ||
                      mergedCards[existingIndex].concept ||
                      "",
                    narrative:
                      newCard.narrative ||
                      mergedCards[existingIndex].narrative ||
                      "",
                    mechanics_link:
                      newCard.mechanics_link ||
                      mergedCards[existingIndex].mechanics_link ||
                      "",
                    related_cards:
                      newCard.related_cards ||
                      mergedCards[existingIndex].related_cards ||
                      [],
                  };
                }
                // Don't add new cards for saved decks - only update existing ones
              });

              updateData.card_metadata = mergedCards;
            }

            await deckDoc.ref.update(updateData);
          }
        }
      } catch (firestoreError) {
        // Log error but don't fail the request
        console.error(
          "Failed to update deck metadata in Firestore:",
          firestoreError,
        );
      }
    }

    let finalDeckMetadata = responseDeckMetadata;

    // Keep deck as temporary if card is temporary, to avoid leaking a real UUID to the frontend
    if (currentCardId === "temporary-card" && finalDeckMetadata) {
      finalDeckMetadata = {
        ...finalDeckMetadata,
        deck_id: "temporary-deck",
      };
    }

    const responsePayload = {
      reply,
      generating_image: shouldGenerateImage,
      image_model: imageModel,
      image_prompt: imagePrompt,
      faceimageBase64: faceimageBase64, // Already resized at request start
      user_memory: responseUserMemory,
      is_user_modified: isUserModified,
      deck_metadata: finalDeckMetadata,
      is_deck_modified: isDeckModified,
      has_modification_card_proposal: hasModificationCardProposal,
      card_metadata_modified: cardMetadataModified,
      has_card_list_idea: hasCardListIdea,
      card_list: cardList,
    };

    return NextResponse.json(responsePayload);
  } catch (error) {
    // 🔒 Secure error handling - never expose internal details
    return NextResponse.json(
      {
        reply:
          "Sorry, I'm experiencing technical difficulties. Please try again shortly.",
        ...createSecureErrorResponse(error, "Chat service error"),
      },
      { status: 500 },
    );
  }
}
