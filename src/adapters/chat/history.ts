import { importChat } from "./import";
import type { ChatConversation, ChatFormat } from "./model";
export interface ChatThread {
  id: string;
  title: string;
  createdAt?: number;
  updatedAt?: number;
  topics: string[];
  topicSuggestions?: {
    label: string;
    sharedThreads: number;
    method: "local-keywords";
  }[];
  conversation?: ChatConversation;
}
export interface ChatHistory {
  threads: ChatThread[];
  warnings: string[];
}
/** All normalized times are epoch milliseconds. Numeric source timestamps are epoch seconds. */
export function chatTimestamp(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value * 1000;
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}
const record = (v: unknown): Record<string, unknown> =>
  v !== null && typeof v === "object" && !Array.isArray(v)
    ? (v as Record<string, unknown>)
    : {};
/** Import an archive of conversation envelopes, or {threads:[...]}. Never splits a conversation into threads. */
export function importChatHistory(
  input: unknown,
  format: ChatFormat = "chatgpt-export",
): ChatHistory {
  const root = record(input);
  const rows = Array.isArray(input)
    ? input
    : Array.isArray(root.threads)
      ? root.threads
      : null;
  if (!rows)
    throw new Error(
      "Expected an array of conversations or {threads: [...]}. A messages array belongs inside one thread.",
    );
  const warnings: string[] = [];
  const ids = new Set<string>();
  const threads = rows.map((value, i): ChatThread => {
    const row = record(value);
    if (!row.title && !row.name && !row.mapping && !row.messages && !row.data)
      throw new Error(
        `Entry ${i + 1} is not a thread. Wrap messages in a conversation envelope.`,
      );
    const id =
      typeof row.id === "string"
        ? row.id
        : typeof row.conversation_id === "string"
          ? row.conversation_id
          : typeof row.uuid === "string"
            ? row.uuid
            : `imported-thread-${i + 1}`;
    if (ids.has(id)) throw new Error("Duplicate thread ID: " + id);
    ids.add(id);
    let conversation: ChatConversation | undefined;
    if (row.mapping || row.messages || row.data) {
      try {
        conversation = importChat(row.data ?? row, format);
        conversation.id = id;
        warnings.push(...conversation.warnings);
      } catch (error) {
        warnings.push(
          `Thread ${id}: metadata retained; message details could not be parsed (${error instanceof Error ? error.message : String(error)}).`,
        );
      }
    }
    const topics = Array.isArray(row.topics)
      ? [
          ...new Set(
            row.topics
              .filter((t): t is string => typeof t === "string" && !!t.trim())
              .map((t) => t.trim()),
          ),
        ]
      : [];
    return {
      id,
      title:
        typeof row.title === "string"
          ? row.title
          : typeof row.name === "string"
            ? row.name
            : "Untitled conversation",
      createdAt: chatTimestamp(
        row.create_time ?? row.created_at ?? row.createdAt,
      ),
      updatedAt: chatTimestamp(
        row.update_time ?? row.updated_at ?? row.updatedAt,
      ),
      topics,
      conversation,
    };
  });
  return { threads, warnings: [...new Set(warnings)] };
}
export function historyTopics(history: ChatHistory) {
  const topics = new Map<string, string[]>();
  for (const t of history.threads)
    for (const topic of t.topics)
      topics.set(topic, [...(topics.get(topic) ?? []), t.id]);
  return topics;
}
export function chronologicalThreads(
  threads: ChatThread[],
  by: "createdAt" | "updatedAt" = "updatedAt",
) {
  return [...threads].sort(
    (a, b) =>
      (b[by] ?? -Infinity) - (a[by] ?? -Infinity) || a.id.localeCompare(b.id),
  );
}
