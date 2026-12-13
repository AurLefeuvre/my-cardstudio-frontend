"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import { MessageSquare, X, Minimize2, Maximize2 } from "lucide-react";
import ChatPanel from "./ChatPanel";
import ChatClearButton from "./ChatClearButton";
import { useAssistant } from "@/contexts/AssistantContext";

export default function GlobalAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const pathname = usePathname();
  const { cardData, onApplySuggestion, onGenerateImageRequest } =
    useAssistant();

  const getPageContext = () => {
    if (pathname === "/") {
      return {
        title: "AI Assistant",
        context: "card-creator",
        description: "I can help you create and customize your cards",
      };
    } else if (pathname === "/decks") {
      return {
        title: "AI Assistant",
        context: "decks",
        description: "I can help you organize and manage your decks",
      };
    } else if (pathname.startsWith("/decks/")) {
      return {
        title: "AI Assistant",
        context: "gallery",
        description: "I can help you view and organize your cards",
      };
    } else if (pathname === "/templates") {
      return {
        title: "AI Assistant",
        context: "templates",
        description: "I can help you manage templates and custom elements",
      };
    } else {
      return {
        title: "AI Assistant",
        context: "general",
        description: "I can help you with your card studio needs",
      };
    }
  };

  const pageContext = getPageContext();

  // Don't show the global assistant on the Card Creator page (it has its own integrated assistant)
  if (pathname === "/") {
    return null;
  }

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 z-50 bg-blue-600 hover:bg-blue-700 text-white p-4 rounded-full shadow-lg transition-all duration-300 hover:scale-110 cursor-pointer"
        title="Open AI Assistant"
      >
        <MessageSquare className="w-6 h-6" />
      </button>
    );
  }

  return (
    <div
      className={`fixed right-6 z-50 bg-gray-800 border border-gray-700 rounded-lg shadow-2xl transition-all duration-300 ${
        isMinimized ? "bottom-6 w-80 h-16" : "bottom-6 top-24 w-80 lg:w-96" // Start below header for all pages
      }`}
    >
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-700">
        <div className="flex items-center space-x-2">
          <MessageSquare className="w-5 h-5 text-blue-400" />
          <h3 className="text-white font-medium text-sm">
            {pageContext.title}
          </h3>
        </div>

        <div className="flex items-center space-x-1">
          <ChatClearButton />
          <button
            onClick={() => setIsMinimized(!isMinimized)}
            className="p-1 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors cursor-pointer"
            title={isMinimized ? "Maximize" : "Minimize"}
          >
            {isMinimized ? (
              <Maximize2 className="w-4 h-4" />
            ) : (
              <Minimize2 className="w-4 h-4" />
            )}
          </button>
          <button
            onClick={() => setIsOpen(false)}
            className="p-1 text-gray-400 hover:text-white hover:bg-gray-700 rounded transition-colors cursor-pointer"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      {!isMinimized && (
        <div className="flex flex-col h-[calc(100%-4rem)]">
          {/* Context description */}
          <div className="p-3 bg-gray-900/50 border-b border-gray-700">
            <p className="text-gray-300 text-xs">{pageContext.description}</p>
          </div>

          {/* Chat panel */}
          <div className="flex-1 overflow-y-auto p-4">
            <ChatPanel
              onApplySuggestion={onApplySuggestion}
              onGenerateImageRequest={onGenerateImageRequest}
              cardData={cardData}
              context={pageContext.context}
            />
          </div>
        </div>
      )}

      {/* Minimized content */}
      {isMinimized && (
        <div className="flex items-center justify-between p-4">
          <span className="text-gray-300 text-sm">
            {pageContext.description}
          </span>
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
            <span className="text-green-400 text-xs">Ready</span>
          </div>
        </div>
      )}
    </div>
  );
}
