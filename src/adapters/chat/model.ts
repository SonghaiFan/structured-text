export type ChatFormat =
  "openai-responses" | "openai-chat" | "claude-messages" | "chatgpt-export";
export interface ChatPart {
  type: string;
  text?: string;
  callId?: string;
  name?: string;
  raw: unknown;
}
export interface ChatMessage {
  id: string;
  role: string;
  parentId?: string;
  /** Unix epoch milliseconds; absent when the source supplies no timestamp. */
  createdAt?: number;
  parts: ChatPart[];
  raw: unknown;
}
export interface ChatConversation {
  id: string;
  title: string;
  format: ChatFormat;
  messages: ChatMessage[];
  activeLeafId?: string;
  warnings: string[];
}
