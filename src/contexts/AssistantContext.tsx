"use client";

import React, { createContext, useContext, useState, ReactNode } from "react";
import { CardFormData } from "@/types/card";

interface AssistantContextType {
  cardData?: CardFormData;
  setCardData: (data?: CardFormData) => void;
  onApplySuggestion?: (partial: Partial<CardFormData>) => void;
  setOnApplySuggestion: (fn?: (partial: Partial<CardFormData>) => void) => void;
  onGenerateImageRequest?: () => void;
  setOnGenerateImageRequest: (fn?: () => void) => void;
}

const AssistantContext = createContext<AssistantContextType | undefined>(
  undefined,
);

interface AssistantProviderProps {
  children: ReactNode;
}

export function AssistantProvider({ children }: AssistantProviderProps) {
  const [cardData, setCardData] = useState<CardFormData | undefined>();
  const [onApplySuggestion, setOnApplySuggestion] = useState<
    ((partial: Partial<CardFormData>) => void) | undefined
  >();
  const [onGenerateImageRequest, setOnGenerateImageRequest] = useState<
    (() => void) | undefined
  >();

  return (
    <AssistantContext.Provider
      value={{
        cardData,
        setCardData,
        onApplySuggestion,
        setOnApplySuggestion,
        onGenerateImageRequest,
        setOnGenerateImageRequest,
      }}
    >
      {children}
    </AssistantContext.Provider>
  );
}

export function useAssistant() {
  const context = useContext(AssistantContext);
  if (context === undefined) {
    throw new Error("useAssistant must be used within an AssistantProvider");
  }
  return context;
}
