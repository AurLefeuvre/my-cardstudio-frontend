"use client";

import { useState, useEffect } from "react";

export default function ChatClearButton() {
  const [hasMessages, setHasMessages] = useState(false);

  useEffect(() => {
    const checkMessages = () => {
      const savedConversation = localStorage.getItem("chatbot-conversation");
      if (savedConversation) {
        try {
          const parsedMessages = JSON.parse(savedConversation);
          setHasMessages(parsedMessages.length > 0);
        } catch {
          setHasMessages(false);
        }
      } else {
        setHasMessages(false);
      }
    };

    checkMessages();

    const interval = setInterval(checkMessages, 1000);

    return () => clearInterval(interval);
  }, []);

  const clearConversation = () => {
    localStorage.removeItem("chatbot-conversation");
    setHasMessages(false);
    // Dispatch a custom event to notify ChatPanel
    window.dispatchEvent(new CustomEvent("conversation-cleared"));
  };

  if (!hasMessages) {
    return null;
  }

  return (
    <button
      onClick={clearConversation}
      className="text-xs px-3 py-1.5 rounded-lg bg-gradient-to-r from-slate-700/80 to-slate-600/80 hover:from-slate-600/90 hover:to-slate-500/90 text-slate-200 border border-slate-600/50 transition-all duration-300 hover:scale-105 cursor-pointer"
      title="Vider la conversation"
    >
      Clear
    </button>
  );
}
