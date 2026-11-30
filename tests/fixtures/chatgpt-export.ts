import raw from "./chatgpt-export.json";
import { importChatHistory } from "../../src/adapters/chat/history";
import { collectionFromChat } from "../../src/adapters/collection";
/** Fully authored replacements: no original text, IDs, dates or account metadata. */
export const chatgptExportFixture = raw;
/** Demo annotations, not fields supplied by a ChatGPT export or inferred ground truth. */
export const demoExportTopics: Record<string, string[]> = {
  "demo-export-1": ["Reading", "Design"],
  "demo-export-2": ["Garden", "Planning"],
  "demo-export-3": ["Reading", "Research"],
  "demo-export-4": ["Garden", "Workshop"],
  "demo-export-5": ["Workshop", "Research"],
};
export function createExportDemo(annotated = true) {
  const history = importChatHistory(structuredClone(raw), "chatgpt-export");
  if (annotated)
    for (const thread of history.threads)
      thread.topics = [...(demoExportTopics[thread.id] ?? [])];
  return collectionFromChat(history);
}
