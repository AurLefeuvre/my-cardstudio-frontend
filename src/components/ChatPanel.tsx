"use client";

import { useState, useEffect, useRef } from "react";
import { useSession, signIn, getSession } from "next-auth/react";
import { CardFormData, UserDeck } from "@/types/card";
import ImageSelectionModal from "./ImageSelectionModal";
import { triggerCreditsRefresh } from "../lib/creditsUtils";
import { type TemplateConfig } from "@/lib/templateConfigs";
import {
  getRandomStarterIdeas,
  getRandomIntroMessage,
  getRandomCardIdeaMessage,
  getRandomErrorMessage,
  type ChatLanguage,
} from "@/lib/chatIdeas";
import { getCurrentUser } from "@/lib/actions/users";
import type { Message } from "./chat-panel/types";
import { now } from "./chat-panel/formatTime";
import { useLoaderPercent } from "./chat-panel/useLoaderPercent";
import { MessageBubble } from "./chat-panel/MessageBubble";
import { Composer } from "./chat-panel/Composer";
import { TypingIndicator } from "./chat-panel/TypingIndicator";

// User memory structure - flexible but typed
type UserMemory = Record<string, unknown> | null;

type ChatPanelProps = {
  onApplySuggestion?: (partial: Partial<Record<string, unknown>>) => void;
  onGenerateImageRequest?: (prompt: string) => void;
  cardData?: CardFormData;
  context?: string;
  externalMessage?: string;
  onExternalMessageProcessed?: () => void;
  currentCardId?: string; // ID if card is already saved
  currentDeckMetadata?: UserDeck | null;
  imageGenerationSource?:
    "canvas-image-button" | "canvas-selfie-button" | "chat-message";
  onGetCardBase64?: () => Promise<string>;
  messageRunButton?: string;
  userMemory?: UserMemory; // User memory from Firestore
  onUserMemoryUpdate?: (userMemory: UserMemory) => void;
  onApplyCardModification?: (
    cardMetadata: Record<string, unknown>,
  ) => Promise<void>;
  currentTemplateConfig?: TemplateConfig | null;
};

export default function ChatPanel({
  onApplySuggestion,
  cardData,
  context = "general",
  externalMessage,
  onExternalMessageProcessed,
  currentCardId,
  currentDeckMetadata,
  imageGenerationSource = "chat-message",
  onGetCardBase64,
  messageRunButton = "chat-send",
  userMemory,
  onUserMemoryUpdate,
  onApplyCardModification,
  currentTemplateConfig,
}: ChatPanelProps) {
  const { data: session, update } = useSession();
  const [messages, setMessages] = useState<Message[]>([]);

  const [input, setInput] = useState("");
  const [typing, setTyping] = useState(false);
  const [isImageModalOpen, setIsImageModalOpen] = useState(false);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [pendingModalUrls, setPendingModalUrls] = useState<string[] | null>(
    null,
  );
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Language state for chat messages - initialize from localStorage
  const [chatLanguage, setChatLanguage] = useState<ChatLanguage>(() => {
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("chatLanguage");
      if (saved === "en" || saved === "fr") return saved;
    }
    return "fr";
  });

  // Save language to localStorage when it changes and dispatch custom event
  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem("chatLanguage", chatLanguage);
      // Dispatch custom event for same-window listeners
      window.dispatchEvent(
        new CustomEvent("chatLanguageChange", { detail: chatLanguage }),
      );
    }
  }, [chatLanguage]);

  // Starter ideas for empty chat - regenerate on clear or language change
  const [starterIdeas, setStarterIdeas] = useState(() =>
    getRandomStarterIdeas("fr"),
  );
  const [starterIntroMessage, setStarterIntroMessage] = useState(() =>
    getRandomIntroMessage("fr"),
  );

  useEffect(() => {
    setStarterIdeas(getRandomStarterIdeas(chatLanguage));
    setStarterIntroMessage(getRandomIntroMessage(chatLanguage));
  }, [chatLanguage]);

  // Track if the "Trouver des idées pour ma carte" button has been clicked
  const [hasClickedCardIdeaButton, setHasClickedCardIdeaButton] =
    useState(false);

  // Track the last image generation theme (only from starter buttons)
  const [lastImageTheme, setLastImageTheme] = useState<string | null>(null);

  // Track if an image was generated in this session (for any source)
  const [hasGeneratedImageInSession, setHasGeneratedImageInSession] =
    useState(false);

  const lastExternalMessageRef = useRef<string>("");
  const isProcessingRef = useRef<boolean>(false);

  useEffect(() => {
    if (externalMessage && externalMessage.trim() && !isProcessingRef.current) {
      const trimmedMessage = externalMessage.trim();

      if (trimmedMessage !== lastExternalMessageRef.current) {
        isProcessingRef.current = true;
        lastExternalMessageRef.current = trimmedMessage;

        setMessages([]);

        const newUserMessage: Message = {
          id: crypto.randomUUID(),
          role: "user",
          name: "Vous",
          content: trimmedMessage,
          time: now(),
        };

        setTimeout(() => {
          setMessages([newUserMessage]);
          setTyping(true);
          processMessage(trimmedMessage, [newUserMessage], false);
        }, 10);

        setTimeout(() => {
          isProcessingRef.current = false;

          if (onExternalMessageProcessed) {
            onExternalMessageProcessed();
          }
        }, 1000); // Give time for API call to complete
      } else {
      }
    } else if (!externalMessage || externalMessage.trim() === "") {
      isProcessingRef.current = false;
      lastExternalMessageRef.current = "";
    }
  }, [externalMessage, onExternalMessageProcessed]);

  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const [imageLoaderTargetMs, setImageLoaderTargetMs] = useState(10000);
  const [isRetryingImage, setIsRetryingImage] = useState(false);
  const [retryLoaderTargetMs, setRetryLoaderTargetMs] = useState(6000);
  const loaderPct = useLoaderPercent(isGeneratingImage, imageLoaderTargetMs);
  const retryLoaderPct = useLoaderPercent(isRetryingImage, retryLoaderTargetMs);
  const [lastImageRequest, setLastImageRequest] = useState<{
    imageModel: string;
    imagePrompt: string;
    faceimageBase64?: string;
  } | null>(null);
  const imageResultsReadyRef = useRef<boolean>(false);

  const updateCreditsInSession = async (newCredits: number) => {
    try {
      // Method 1: Try NextAuth update()
      await update({
        ...session,
        user: {
          ...session?.user,
          credits: newCredits,
        },
      });

      // Method 2: Force complete session refresh
      setTimeout(async () => {
        await getSession();
      }, 100);
    } catch (error) {
      console.error("❌ Error updating session credits:", error);
    }
  };

  useEffect(() => {
    const savedConversation = localStorage.getItem("chatbot-conversation");
    if (savedConversation) {
      try {
        const parsedMessages = JSON.parse(savedConversation) as Array<{
          id?: string;
          role: "user" | "assistant";
          content: string;
          time?: string;
        }>;
        // Convert old format to new format if necessary
        const convertedMessages = parsedMessages.map((msg, index: number) => ({
          id: msg.id || `msg-${index}`,
          role: msg.role,
          name: msg.role === "assistant" ? "Creation Assistant" : "Vous",
          content: msg.content,
          time: msg.time || now(),
        }));
        setMessages(convertedMessages);
      } catch (error) {
        console.error("Error loading conversation:", error);
      }
    }
  }, []);

  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem("chatbot-conversation", JSON.stringify(messages));
    }
  }, [messages]);

  useEffect(() => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTo({
        top: messagesContainerRef.current.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages, typing]);

  // Listen for the clear event dispatched by the external "clear chat" button
  useEffect(() => {
    const handleClear = () => {
      setMessages([]);
      setStarterIdeas(getRandomStarterIdeas(chatLanguage));
      setStarterIntroMessage(getRandomIntroMessage(chatLanguage));
      setHasClickedCardIdeaButton(false);
      setLastImageTheme(null);
      setHasGeneratedImageInSession(false);
    };

    window.addEventListener("conversation-cleared", handleClear);
    return () =>
      window.removeEventListener("conversation-cleared", handleClear);
  }, [chatLanguage]);

  // Open the image selection modal only when last assistant message finished streaming
  useEffect(() => {
    if (!pendingModalUrls) return;
    const last = messages[messages.length - 1];
    const canOpen =
      !last || last.role !== "assistant" || last.isStreaming === false;
    if (canOpen) {
      setImageUrls(pendingModalUrls);
      setIsImageModalOpen(true);
      setPendingModalUrls(null);
    }
  }, [messages, pendingModalUrls]);

  const streamText = (messageId: string, fullText: string): Promise<void> => {
    return new Promise((resolve) => {
      let currentIndex = 0;
      const streamingSpeed = 15; // milliseconds between each character

      const streamInterval = setInterval(() => {
        if (currentIndex < fullText.length) {
          const partialText = fullText.substring(0, currentIndex + 1);

          setMessages((prevMessages) =>
            prevMessages.map((msg) =>
              msg.id === messageId ? { ...msg, content: partialText } : msg,
            ),
          );

          currentIndex++;
        } else {
          setMessages((prevMessages) =>
            prevMessages.map((msg) =>
              msg.id === messageId ? { ...msg, isStreaming: false } : msg,
            ),
          );
          clearInterval(streamInterval);
          resolve();
        }
      }, streamingSpeed);
    });
  };

  const generateImageAsync = async (
    imageModel: string,
    imagePrompt: string,
    faceimageBase64: string | undefined,
  ) => {
    try {
      setLastImageRequest({ imageModel, imagePrompt, faceimageBase64 });
      let apiEndpoint = "";
      const requestBody: {
        prompt: string;
        faceimageBase64?: string;
        width?: number;
        height?: number;
      } = { prompt: imagePrompt };

      if (currentTemplateConfig?.zones?.imageZone) {
        const imageZone = currentTemplateConfig.zones.imageZone;
        if (imageZone.image_generation_x) {
          requestBody.width = imageZone.image_generation_x;
        }
        if (imageZone.image_generation_y) {
          requestBody.height = imageZone.image_generation_y;
        }
      }

      if (imageModel === "character_from_image") {
        apiEndpoint = "/api/image/character";
        requestBody.faceimageBase64 = faceimageBase64;
      } else if (imageModel === "all_themes") {
        apiEndpoint = "/api/image/all_themes";
      } else {
        console.error("Unsupported image model");
        return;
      }

      const imageResponse = await fetch(apiEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify(requestBody),
      });

      if (imageResponse.ok) {
        const imageData = await imageResponse.json();
        const base64List: string[] =
          imageData.data.output_image_base64_list || [];
        const imageUrls: string[] =
          imageData.data.output_image_url_list ||
          base64List.map((b64) => `data:image/png;base64,${b64}`);

        if (
          imageData.creditInfo &&
          typeof imageData.creditInfo.remaining === "number"
        ) {
          await updateCreditsInSession(imageData.creditInfo.remaining);
        }
        // Note: credits will be refreshed again when the image selection modal closes

        if (imageUrls.length > 0) {
          imageResultsReadyRef.current = true;
          const last = messages[messages.length - 1];
          const canOpen =
            !last || last.role !== "assistant" || last.isStreaming === false;
          if (canOpen) {
            setImageUrls(imageUrls);
            setIsImageModalOpen(true);
          } else {
            setPendingModalUrls(imageUrls);
          }
          setIsGeneratingImage(false);
        }
      } else {
        const errorData = await imageResponse.json().catch(() => ({}));

        if (imageResponse.status === 402) {
          const errorMessageId = crypto.randomUUID();
          const errorContent =
            errorData.reply ||
            "⚠️ Insufficient credits to generate an image. Please purchase credits to continue.";

          // Refresh credits to display correct amount
          triggerCreditsRefresh();

          const errorMessage: Message = {
            id: errorMessageId,
            role: "assistant",
            name: "Creation Assistant",
            content: "",
            time: now(),
            isStreaming: true,
          };

          setMessages((m) => [...m, errorMessage]);
          streamText(errorMessageId, errorContent);
        } else if (imageResponse.status === 401) {
          const errorMessageId = crypto.randomUUID();
          const errorContent =
            "🔒 Authentication required. Please log in again.";

          const errorMessage: Message = {
            id: errorMessageId,
            role: "assistant",
            name: "Creation Assistant",
            content: "",
            time: now(),
            isStreaming: true,
          };

          setMessages((m) => [...m, errorMessage]);
          streamText(errorMessageId, errorContent);
        }

        setIsGeneratingImage(false);
      }
    } catch (error) {
      console.error("Error during image generation:", error);
      setIsGeneratingImage(false);
    }
  };

  const retryImageGeneration = async () => {
    if (!lastImageRequest) return;
    setRetryLoaderTargetMs(
      lastImageRequest.imageModel === "character_from_image" ? 15000 : 10000,
    );
    setIsRetryingImage(true);
    try {
      await generateImageAsync(
        lastImageRequest.imageModel,
        lastImageRequest.imagePrompt,
        lastImageRequest.faceimageBase64,
      );
    } finally {
      setIsRetryingImage(false);
    }
  };

  const handleSelectImage = async (imageUrl: string) => {
    if (onApplySuggestion) {
      onApplySuggestion({
        picture: imageUrl,
        isFace: false,
      });

      setIsGeneratingImage(false);
    }
  };

  const handleCloseModal = () => {
    setIsImageModalOpen(false);
    setImageUrls([]);
  };

  // Applies a modification proposed by the chatbot (after it may have been rolled back)
  const handleApplyModification = async (messageId: string) => {
    const message = messages.find((m) => m.id === messageId);
    if (!message || !message.cardMetadataModified || !onApplyCardModification)
      return;

    try {
      // Preserve customElements and other fields not explicitly touched by the chatbot
      const mergedModification = { ...message.cardMetadataModified };

      if (
        message.cardMetadataRollback?.customElements &&
        (!mergedModification.customElements ||
          (Array.isArray(mergedModification.customElements) &&
            mergedModification.customElements.length === 0))
      ) {
        mergedModification.customElements =
          message.cardMetadataRollback.customElements;
      }

      await onApplyCardModification(mergedModification);

      // Show the rollback button instead, now that the modification is applied
      setMessages((prevMessages) =>
        prevMessages.map((m) =>
          m.id === messageId
            ? {
                ...m,
                isModificationApplied: true,
              }
            : m,
        ),
      );
    } catch (error) {
      console.error("Error applying card modification:", error);
    }
  };

  const handleRollbackModification = async (messageId: string) => {
    const message = messages.find((m) => m.id === messageId);
    if (!message || !message.cardMetadataRollback || !onApplyCardModification)
      return;

    try {
      await onApplyCardModification(message.cardMetadataRollback);

      // Show the apply button again, now that the modification was rolled back
      setMessages((prevMessages) =>
        prevMessages.map((m) =>
          m.id === messageId
            ? {
                ...m,
                isModificationApplied: false,
              }
            : m,
        ),
      );
    } catch (error) {
      console.error("Error rolling back card modification:", error);
    }
  };

  // Adds a user message to the conversation and sends it to the assistant. Shared by
  // every entry point (composer, starter buttons, card-idea picks, generate-image button).
  async function sendUserMessage(
    content: string,
    options: { askCreateRules?: boolean; clearInput?: boolean } = {},
  ) {
    if (!session) {
      await signIn();
      return;
    }

    const trimmed = content.trim();
    if (!trimmed) return;

    const newUserMessage: Message = {
      id: crypto.randomUUID(),
      role: "user",
      name: "Vous",
      content: trimmed,
      time: now(),
    };

    const updatedMessages = [...messages, newUserMessage];
    setMessages(updatedMessages);
    if (options.clearInput) setInput("");
    setTyping(true);

    await processMessage(
      trimmed,
      updatedMessages,
      options.askCreateRules ?? false,
    );
  }

  function sendMessage() {
    return sendUserMessage(input, { clearInput: true });
  }

  // Sends a message without going through the input state (starter buttons, suggestions).
  function sendDirectMessage(messageContent: string) {
    return sendUserMessage(messageContent, { clearInput: true });
  }

  function sendCardIdeaMessage(cardName: string, cardDescription: string) {
    return sendUserMessage(`${cardName}: ${cardDescription}`, {
      askCreateRules: true,
    });
  }

  function sendGenerateImageMessage(cardTitle: string) {
    return sendUserMessage(`Generate the image for the card "${cardTitle}"`);
  }

  async function processMessage(
    messageContent: string,
    updatedMessages: Message[],
    askCreateRules: boolean = false,
  ) {
    try {
      const requestData: {
        message: string;
        messages: Array<{ role: "user" | "assistant"; content: string }>;
        message_context: string;
        message_run_button: string;
        image_generation_source: string;
        card_id?: string;
        current_deck_metadata?: string;
        current_card_base64?: string;
        faceimageBase64?: string;
        user_memory?: string;
        current_card_id?: string;
        ask_create_rules?: boolean;
        template_config?: string;
      } = {
        message: messageContent,
        messages: updatedMessages.map((m) => ({
          role: m.role,
          content: m.content,
        })),
        message_context: context,
        message_run_button: messageRunButton,
        image_generation_source: imageGenerationSource,
      };

      if (askCreateRules) {
        requestData.ask_create_rules = true;
      }

      if (currentCardId) {
        requestData.card_id = currentCardId;
      }

      if (currentDeckMetadata) {
        // Ensure consistency: if card is temporary, deck must be temporary too
        const deckToSend = { ...currentDeckMetadata };
        if (!currentCardId || currentCardId === "temporary-card") {
          deckToSend.deck_id = "temporary-deck";
        }
        requestData.current_deck_metadata = JSON.stringify(deckToSend);
      } else if (cardData) {
        // A selfie needs to be sent separately from the rest of the picture data
        const currentIsFace =
          cardData.isFace &&
          !!cardData.picture &&
          cardData.picture.startsWith("data:");
        const lastFace =
          cardData.lastFaceDataUrl &&
          cardData.lastFaceDataUrl.startsWith("data:")
            ? cardData.lastFaceDataUrl
            : undefined;

        if (currentIsFace) {
          const { extractBase64FromDataUrl } =
            await import("../utils/imageUtils");
          const faceimageBase64 = extractBase64FromDataUrl(cardData.picture);
          requestData.faceimageBase64 = faceimageBase64;
        } else if (lastFace) {
          const { extractBase64FromDataUrl } =
            await import("../utils/imageUtils");
          const faceimageBase64 = extractBase64FromDataUrl(lastFace);
          requestData.faceimageBase64 = faceimageBase64;
        }

        // Don't include the base64 selfie in card_metadata.picture if it's a face
        const tempDeckMetadata = {
          deck_id: "temporary-deck",
          name: "Temporary Deck",
          description: "",
          user_email: session?.user?.email || "",
          user_id: session?.user?.id || session?.user?.email || "",
          date_creation: new Date().toISOString(),
          rules: {
            setup: [],
            turn_structure: [],
            win_conditions: [],
            lose_conditions: [],
            special_rules: [],
          },
          mechanics: [],
          design_philosophy: "",
          card_metadata: [
            {
              card_id: currentCardId || "temporary-card",
              title: cardData.title || "",
              description: cardData.description || "",
              creator: cardData.creator || "",
              picture: currentIsFace
                ? "[FACE_IMAGE_SENT_SEPARATELY]"
                : cardData.picture || "",
              pictureX: cardData.pictureX || 0,
              pictureY: cardData.pictureY || 0,
              pictureZoom: cardData.pictureZoom || 1,
              pictureScale: cardData.pictureScale || 1,
              titleColor: cardData.titleColor || "#000000",
              textColor: cardData.textColor || "#000000",
              titleX: cardData.titleX || 0,
              titleY: cardData.titleY || 0,
              titleFontSize: cardData.titleFontSize || 64,
              cardFamily: cardData.cardFamily || "",
              cardFamilyColor: cardData.cardFamilyColor || "#000000",
              cardFamilyX: cardData.cardFamilyX || 0,
              cardFamilyY: cardData.cardFamilyY || 0,
              cardFamilyFontSize: cardData.cardFamilyFontSize || 64,
              descriptionX: cardData.descriptionX || 0,
              descriptionY: cardData.descriptionY || 0,
              descriptionFontSize: cardData.descriptionFontSize || 64,
              titleFormatting: cardData.titleFormatting || [],
              cardFamilyFormatting: cardData.cardFamilyFormatting || [],
              descriptionFormatting: cardData.descriptionFormatting || [],
              templateCard: cardData.templateCard || "",
              hueShift: cardData.hueShift || 0,
              saturationScale: cardData.saturationScale || 1,
              customElements: cardData.customElements || [],
              date_created: new Date().toISOString(),
              concept: "",
              narrative: "",
              mechanics_link: "",
              related_cards: [],
            },
          ],
        };
        requestData.current_deck_metadata = JSON.stringify(tempDeckMetadata);
      }

      if (onGetCardBase64) {
        try {
          const cardBase64 = await onGetCardBase64();
          // Remove data URL prefix if present (data:image/png;base64,)
          const cleanBase64 = cardBase64.replace(
            /^data:image\/[^;]+;base64,/,
            "",
          );
          requestData.current_card_base64 = cleanBase64;
        } catch (error) {
          console.warn("Failed to get card base64:", error);
        }
      }

      // user_memory is a required field for the API, not optional
      requestData.user_memory = JSON.stringify(userMemory || null);
      requestData.current_card_id = currentCardId || "temporary-card";

      if (currentTemplateConfig) {
        requestData.template_config = JSON.stringify(currentTemplateConfig);
      }

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestData),
      });

      const data = await res.json();

      if (data.error) {
        console.error("API Error:", data.error);
        setMessages((m) => [
          ...m,
          {
            id: crypto.randomUUID(),
            role: "assistant",
            name: "Creation Assistant",
            content: data.reply || "Error communicating with assistant.",
            time: now(),
          },
        ]);
        setTyping(false);
        return;
      }

      if (data.user_memory && data.is_user_modified && onUserMemoryUpdate) {
        onUserMemoryUpdate(data.user_memory);
      }

      let cardMetadataRollback: Record<string, unknown> | undefined;
      if (
        data.has_modification_card_proposal &&
        data.card_metadata_modified &&
        onApplyCardModification
      ) {
        // 1. Save current card metadata as rollback
        cardMetadataRollback = cardData
          ? {
              title: cardData.title,
              description: cardData.description,
              creator: cardData.creator,
              picture: cardData.picture,
              pictureX: cardData.pictureX,
              pictureY: cardData.pictureY,
              pictureZoom: cardData.pictureZoom,
              pictureScale: cardData.pictureScale,
              titleColor: cardData.titleColor,
              textColor: cardData.textColor,
              titleX: cardData.titleX,
              titleY: cardData.titleY,
              titleFontSize: cardData.titleFontSize,
              descriptionX: cardData.descriptionX,
              descriptionY: cardData.descriptionY,
              descriptionFontSize: cardData.descriptionFontSize,
              templateCard: cardData.templateCard,
              hueShift: cardData.hueShift,
              saturationScale: cardData.saturationScale,
              customElements: cardData.customElements,
            }
          : {};

        // 2. Merge modification with existing customElements if not explicitly modified
        const modificationToApply = { ...data.card_metadata_modified };
        if (
          cardData?.customElements &&
          (!modificationToApply.customElements ||
            (Array.isArray(modificationToApply.customElements) &&
              modificationToApply.customElements.length === 0))
        ) {
          modificationToApply.customElements = cardData.customElements;
        }

        // 3. Apply the modification to canvas
        // 4. Save to Firestore (handled by onApplyCardModification)
        await onApplyCardModification(modificationToApply);
      }

      const assistantMessageId = crypto.randomUUID();
      const fullContent = data.reply ?? "";

      // No indicator text; the loading state is shown as an animation on the avatar instead
      const assistantMessage: Message = {
        id: assistantMessageId,
        role: "assistant",
        name: "Creation Assistant",
        content: "",
        time: now(),
        isStreaming: true,
        hasModificationProposal: data.has_modification_card_proposal === true,
        cardMetadataModified: data.card_metadata_modified,
        cardMetadataRollback: cardMetadataRollback,
        isModificationApplied: data.has_modification_card_proposal === true, // Start with applied if there's a proposal
        hasCardListIdea: data.has_card_list_idea === true,
        cardList: data.card_list || [],
      };

      setMessages((m) => [...m, assistantMessage]);
      setTyping(false);

      // Pre-launch the image call in parallel during streaming, without showing the loader yet
      if (data.generating_image && data.image_model && data.image_prompt) {
        imageResultsReadyRef.current = false;
        setHasGeneratedImageInSession(true);

        // Face image was already extracted and sent by the frontend; the API returns it as-is
        const faceimageBase64: string | undefined = data.faceimageBase64;

        generateImageAsync(
          data.image_model,
          data.image_prompt,
          faceimageBase64,
        );
      }

      await streamText(assistantMessageId, fullContent);

      // Scroll to template selector on mobile after card modification proposal
      if (data.has_modification_card_proposal) {
        setTimeout(() => {
          document
            .querySelector(".mobile-template-selector")
            ?.scrollIntoView({ behavior: "smooth" });
        }, 300);
      }

      // Once streaming is complete, if images are not ready yet, start loader
      if (
        data.generating_image &&
        data.image_model &&
        data.image_prompt &&
        !imageResultsReadyRef.current
      ) {
        setImageLoaderTargetMs(
          data.image_model === "character_from_image" ? 15000 : 10000,
        );
        setIsGeneratingImage(true);
      }
    } catch (err) {
      console.error("Error sending message:", err);

      const errorMessageId = crypto.randomUUID();
      const errorContent = getRandomErrorMessage(chatLanguage);

      const errorMessage: Message = {
        id: errorMessageId,
        role: "assistant",
        name: "Creation Assistant",
        content: "",
        time: now(),
        isStreaming: true,
      };

      setMessages((m) => [...m, errorMessage]);
      setTyping(false);
      streamText(errorMessageId, errorContent);
      setIsGeneratingImage(false);
    }
  }

  return (
    <div className="flex h-full flex-col">
      <section className="chat-container overflow-hidden flex-1 flex flex-col">
        {/* Language toggle */}
        <div className="flex items-center justify-end px-3 py-1.5">
          <div className="flex items-center gap-0.5 bg-slate-800/60 rounded-lg p-0.5 border border-slate-700/40">
            <button
              onClick={() => setChatLanguage("fr")}
              className={`px-2 py-0.5 text-xs font-heading rounded transition-all duration-200 cursor-pointer ${
                chatLanguage === "fr"
                  ? "bg-amber-500/80 text-white shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              FR
            </button>
            <button
              onClick={() => setChatLanguage("en")}
              className={`px-2 py-0.5 text-xs font-heading rounded transition-all duration-200 cursor-pointer ${
                chatLanguage === "en"
                  ? "bg-amber-500/80 text-white shadow-sm"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              EN
            </button>
          </div>
        </div>

        {/* Messages viewport */}
        <div
          ref={messagesContainerRef}
          className="flex-1 overflow-y-auto px-2 sm:px-3 py-6 space-y-4 scroll-smooth"
        >
          {messages.length === 0 ? (
            <div className="space-y-3 max-w-2xl mx-auto">
              <p className="text-sm text-slate-400 italic px-1">
                {starterIntroMessage}
              </p>
              {starterIdeas.map((button, index) => (
                <button
                  key={index}
                  onClick={() => {
                    // If it's an image button, store the theme for the "Find ideas" button
                    if (button.type === "image" && button.theme) {
                      setLastImageTheme(button.theme);
                    }
                    sendDirectMessage(button.text);
                  }}
                  className={`w-full text-left px-4 py-3 rounded-lg transition-all duration-200 cursor-pointer border ${
                    button.type === "idea"
                      ? "bg-gradient-to-r from-amber-600/20 to-yellow-600/20 hover:from-amber-600/40 hover:to-yellow-600/40 border-amber-500/40 hover:border-amber-400/60"
                      : "bg-gradient-to-r from-blue-600/20 to-cyan-600/20 hover:from-blue-600/40 hover:to-cyan-600/40 border-blue-500/40 hover:border-blue-400/60"
                  }`}
                >
                  <div className="text-sm text-slate-200 leading-relaxed">
                    {button.type === "idea" ? "💡" : "🎨"} {button.text}
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <>
              {messages.map((message, index) => (
                <MessageBubble
                  key={message.id}
                  {...message}
                  isLastMessage={index === messages.length - 1}
                  showLoader={
                    isGeneratingImage &&
                    index === messages.length - 1 &&
                    message.role === "assistant"
                  }
                  loaderPct={loaderPct}
                  onApplyModification={handleApplyModification}
                  onRollbackModification={handleRollbackModification}
                  onCardIdeaClick={sendCardIdeaMessage}
                  cardData={cardData}
                  onGenerateImageClick={sendGenerateImageMessage}
                />
              ))}
            </>
          )}
          {typing && <TypingIndicator />}

          {/* Suggestion button when image is generated but no description yet */}
          {hasGeneratedImageInSession &&
            cardData?.picture &&
            (!cardData?.description || cardData.description.trim() === "") &&
            !hasClickedCardIdeaButton && (
              <div className="space-y-2 max-w-2xl mx-auto">
                <button
                  onClick={() => {
                    const baseMessage = getRandomCardIdeaMessage(chatLanguage);
                    const message = lastImageTheme
                      ? `${baseMessage} de ${lastImageTheme}.`
                      : `${baseMessage}.`;
                    setHasClickedCardIdeaButton(true);
                    sendDirectMessage(message);
                  }}
                  className="w-full text-left px-4 py-3 bg-gradient-to-r from-amber-600/20 to-yellow-600/20 hover:from-amber-600/40 hover:to-yellow-600/40 border border-amber-500/40 hover:border-amber-400/60 rounded-lg transition-all duration-200 cursor-pointer"
                >
                  <div className="text-sm text-slate-200 leading-relaxed">
                    💡{" "}
                    {chatLanguage === "fr"
                      ? "Trouver des idées pour ma carte"
                      : "Find ideas for my card"}
                  </div>
                </button>
              </div>
            )}
        </div>

        {/* Composer - Fixed at bottom */}
        <Composer
          value={input}
          onChange={setInput}
          onSend={(text) => {
            setInput(text);
            sendMessage();
          }}
          inputRef={inputRef}
        />
      </section>

      {/* Image selection modal */}
      <ImageSelectionModal
        isOpen={isImageModalOpen}
        imageUrls={imageUrls}
        onSelectImage={handleSelectImage}
        onClose={handleCloseModal}
        onRetry={retryImageGeneration}
        isRetrying={isRetryingImage}
        retryLoaderPct={retryLoaderPct}
        onRefreshCredits={async () => {
          if (!session?.user?.email) return;
          try {
            const user = await getCurrentUser();
            if (!user || typeof user.credits !== "number") return;

            // Method 1: Update NextAuth
            await update({
              ...session,
              user: {
                ...session.user,
                credits: user.credits,
              },
            });

            // Method 2: Force complete session reload
            setTimeout(async () => {
              await getSession();
              // Force re-render and update local credits
              window.dispatchEvent(
                new CustomEvent("credits-updated", {
                  detail: { credits: user.credits },
                }),
              );
            }, 100);
          } catch (error) {
            console.error("Error refreshing modal credits:", error);
          }
        }}
      />
    </div>
  );
}
