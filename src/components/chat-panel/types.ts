export type CardIdea = {
  card_name: string;
  card_description: string;
};

export type Message = {
  id: string;
  role: "user" | "assistant";
  name: string;
  content: string;
  time?: string;
  isStreaming?: boolean;
  hasModificationProposal?: boolean;
  cardMetadataModified?: Record<string, unknown>;
  cardMetadataRollback?: Record<string, unknown>;
  isModificationApplied?: boolean;
  hasCardListIdea?: boolean;
  cardList?: CardIdea[];
};
