import React from "react";
import Image from "next/image";
import type { CardFormData } from "@/types/card";
import type { Message } from "./types";

function MarkdownRenderer({ content }: { content: string }) {
  const renderMarkdown = (text: string) => {
    const parts: React.ReactNode[] = [];
    let lastIndex = 0;

    // Combine all patterns into one - must test ** before * to avoid conflicts
    const combinedRegex = /(\*\*([^*]+?)\*\*|\*([^*]+?)\*|`([^`]+?)`|\n)/g;

    let match;
    let key = 0;

    while ((match = combinedRegex.exec(text)) !== null) {
      if (match.index > lastIndex) {
        parts.push(text.substring(lastIndex, match.index));
      }

      if (match[0].startsWith("**") && match[0].endsWith("**")) {
        parts.push(
          <strong key={key++} className="font-semibold text-amber-300">
            {match[2]}
          </strong>,
        );
      } else if (match[0].startsWith("*") && match[0].endsWith("*")) {
        parts.push(
          <em key={key++} className="italic">
            {match[3]}
          </em>,
        );
      } else if (match[0].startsWith("`") && match[0].endsWith("`")) {
        parts.push(
          <code
            key={key++}
            className="bg-slate-700/50 px-1.5 py-0.5 rounded text-sm font-mono"
          >
            {match[4]}
          </code>,
        );
      } else if (match[0] === "\n") {
        parts.push(<br key={key++} />);
      }

      lastIndex = match.index + match[0].length;
    }

    if (lastIndex < text.length) {
      parts.push(text.substring(lastIndex));
    }

    return parts;
  };

  return <>{renderMarkdown(content)}</>;
}

type Props = Message & {
  isLastMessage?: boolean;
  showLoader?: boolean;
  loaderPct?: number;
  onApplyModification?: (messageId: string) => void;
  onRollbackModification?: (messageId: string) => void;
  onCardIdeaClick?: (cardName: string, cardDescription: string) => void;
  cardData?: CardFormData;
  onGenerateImageClick?: (cardTitle: string) => void;
};

export function MessageBubble({
  id,
  role,
  name,
  content,
  isLastMessage,
  isStreaming,
  showLoader,
  loaderPct,
  hasModificationProposal,
  isModificationApplied,
  hasCardListIdea,
  cardList,
  onApplyModification,
  onRollbackModification,
  onCardIdeaClick,
  cardData,
  onGenerateImageClick,
}: Props) {
  const isUser = role === "user";
  const r = 19; // ring radius
  const CIRC = 2 * Math.PI * r;

  const avatarBoxClass = role === "assistant" ? "w-14 h-14" : "w-12 h-12";
  const loaderSize = role === "assistant" ? 56 : 48;

  return (
    <div
      className={`flex ${isUser ? "justify-start" : "justify-end"}`}
      role="group"
      aria-label={`${name} message`}
    >
      <div
        className={`${isUser ? "w-[90%] ml-0 mr-auto" : "w-[90%] mr-0 ml-auto"}`}
      >
        <div
          className={[
            "rounded-2xl leading-relaxed font-body relative overflow-visible",
            isUser
              ? "bg-bubble-user text-slate-50 shadow-user border border-slate-700/60 pl-5 pr-5 py-4"
              : "bg-bubble-assistant text-assistant shadow-assistant border border-slate-700/40 pl-5 pr-5 py-4",
          ].join(" ")}
        >
          <div
            className={`relative shrink-0 ${avatarBoxClass} mb-2`}
            style={{
              float: isUser ? "left" : "right",
              shapeOutside: "circle(50%)",
              margin: isUser ? "4px 16px 8px 0" : "4px 0 8px 16px",
            }}
          >
            <div
              className={`avatar-ring ${
                role === "assistant"
                  ? `avatar-ring-gold ${isLastMessage ? "animate-halo" : ""}`
                  : `avatar-ring-blue ${isLastMessage ? "animate-halo" : ""}`
              }`}
            />
            <Image
              src={
                role === "assistant"
                  ? "/assets/assistant.png"
                  : "/assets/heros.png"
              }
              alt={`${name} avatar`}
              width={56}
              height={56}
              className="rounded-full relative z-10 w-full h-full object-cover"
            />
            {showLoader && role === "assistant" && (
              <div className="absolute inset-0 grid place-items-center z-20 pointer-events-none rounded-full overflow-hidden">
                <svg
                  className="assistant-loader-ring"
                  viewBox="0 0 40 40"
                  width={loaderSize}
                  height={loaderSize}
                  aria-hidden
                >
                  <circle cx="20" cy="20" r={r} className="ring-bg" />
                  <circle
                    cx="20"
                    cy="20"
                    r={r}
                    className="ring-fg"
                    strokeDasharray={CIRC}
                    style={{
                      strokeDashoffset:
                        CIRC * (1 - Math.min(100, loaderPct ?? 0) / 100),
                    }}
                  />
                </svg>
              </div>
            )}
          </div>

          <div className="text-content">
            <MarkdownRenderer content={content} />
            {isStreaming && <span className="streaming-cursor">|</span>}
          </div>

          {/* Clear float */}
          <div className="clear-both"></div>

          {!isUser && hasModificationProposal && !isStreaming && (
            <div className="mt-4 flex justify-end gap-2">
              {!isModificationApplied ? (
                <button
                  onClick={() => onApplyModification?.(id)}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-semibold transition-colors duration-200 flex items-center gap-2 cursor-pointer"
                >
                  <span>✨</span>
                  <span>Apply Modification</span>
                </button>
              ) : (
                <>
                  {(() => {
                    // Check if there's a generated image (URL from API, not base64 selfie)
                    const hasGeneratedImage =
                      cardData?.picture &&
                      !cardData.picture.startsWith("data:") &&
                      (cardData.picture.startsWith("http") ||
                        cardData.picture.startsWith("/"));
                    const hasTitle =
                      cardData?.title && cardData.title.trim() !== "";
                    return !hasGeneratedImage && hasTitle;
                  })() && (
                    <button
                      onClick={() =>
                        onGenerateImageClick?.(cardData?.title || "")
                      }
                      className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors duration-200 flex items-center gap-2 cursor-pointer"
                    >
                      <Image
                        src="/assets/assistant_generate.png"
                        alt="Generate"
                        width={60}
                        height={60}
                        className="w-5 h-5"
                      />
                      <span>Generate</span>
                    </button>
                  )}

                  <button
                    onClick={() => onRollbackModification?.(id)}
                    className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-semibold transition-colors duration-200 flex items-center gap-2 cursor-pointer"
                  >
                    <span>↩️</span>
                    <span>Rollback</span>
                  </button>
                </>
              )}
            </div>
          )}

          {!isUser &&
            hasCardListIdea &&
            cardList &&
            cardList.length > 0 &&
            !isStreaming && (
              <div className="mt-4 space-y-3">
                {cardList.map((cardIdea, index) => (
                  <button
                    key={index}
                    onClick={() =>
                      onCardIdeaClick?.(
                        cardIdea.card_name,
                        cardIdea.card_description,
                      )
                    }
                    className="w-full text-left px-4 py-3 bg-gradient-to-r from-amber-600/20 to-yellow-600/20 hover:from-amber-600/40 hover:to-yellow-600/40 border border-amber-500/40 hover:border-amber-400/60 rounded-lg transition-all duration-200 cursor-pointer group"
                  >
                    <div className="font-bold text-amber-300 text-base mb-1 group-hover:text-amber-200 transition-colors">
                      {cardIdea.card_name}
                    </div>
                    <div className="text-sm text-slate-300 leading-relaxed">
                      {cardIdea.card_description}
                    </div>
                  </button>
                ))}
              </div>
            )}
        </div>
      </div>
    </div>
  );
}
