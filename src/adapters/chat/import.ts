import type {
  ChatFormat,
  ChatConversation,
  ChatMessage,
  ChatPart,
} from "./model";
type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj =>
  v !== null && typeof v === "object" && !Array.isArray(v) ? (v as Obj) : {};
const str = (v: unknown) => (typeof v === "string" ? v : undefined);
const list = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
function part(v: unknown): ChatPart {
  if (typeof v === "string") return { type: "text", text: v, raw: v };
  const p = obj(v),
    type = str(p.type) ?? str(p.content_type) ?? "unknown";
  const text =
    str(p.text) ??
    str(p.refusal) ??
    (type === "tool_result" ? str(p.content) : undefined) ??
    (type === "function_call_output" ? str(p.output) : undefined);
  return {
    type,
    text,
    callId:
      str(p.call_id) ??
      str(p.tool_use_id) ??
      (type === "tool_use" ? str(p.id) : undefined),
    name: str(p.name),
    raw: v,
  };
}
function parts(v: unknown): ChatPart[] {
  return typeof v === "string"
    ? [part(v)]
    : Array.isArray(v)
      ? v.map(part)
      : v == null
        ? []
        : [part(v)];
}
export function importChat(
  input: unknown,
  format: ChatFormat,
): ChatConversation {
  const root = obj(input);
  const warnings: string[] = [];
  let messages: ChatMessage[] = [];
  if (format === "chatgpt-export") {
    const mapping = obj(root.mapping);
    if (!Object.keys(mapping).length)
      throw new Error(
        "Expected a single ChatGPT conversation with a mapping object.",
      );
    const parentFor = (key: string): string | undefined => {
      const seen = new Set([key]);
      let p = str(obj(mapping[key]).parent);
      while (p) {
        if (seen.has(p)) throw new Error("Cyclic ChatGPT parent mapping");
        seen.add(p);
        if (!mapping[p]) {
          warnings.push("Missing parent: " + p);
          return undefined;
        }
        if (obj(mapping[p]).message) return p;
        p = str(obj(mapping[p]).parent);
      }
      return undefined;
    };
    messages = Object.entries(mapping).flatMap(([id, value]) => {
      const n = obj(value);
      if (!n.message) return [];
      const m = obj(n.message),
        content = obj(m.content);
      return [
        {
          id,
          role: str(obj(m.author).role) ?? "unknown",
          parentId: parentFor(id),
          createdAt:
            typeof m.create_time === "number" ? m.create_time * 1000 : undefined,
          parts: parts(content.parts ?? m.content),
          raw: m,
        },
      ];
    });
    warnings.push(
      "ChatGPT export mapping is a compatibility format, not a documented stable API contract.",
    );
  } else {
    let items: unknown[];
    if (Array.isArray(input)) items = input;
    else if (format === "openai-responses")
      items = Array.isArray(root.data)
        ? root.data
        : [...partsInput(root.input), ...list(root.output)];
    else if (Array.isArray(root.messages))
      items = [
        ...(root.system != null
          ? [{ role: "system", content: root.system }]
          : []),
        ...root.messages,
      ];
    else if (root.role) items = [root];
    else
      throw new Error(
        "Expected a message array, messages envelope, or response object.",
      );
    if (!items.length)
      throw new Error(
        "No messages/items found. Supply input/output or conversation items, not only a response ID.",
      );
    messages = items.map((v, i) => {
      const m = obj(v),
        type = str(m.type);
      if (!str(m.role) && !type) throw new Error("Message requires a role or item type.");
      const content = type && type !== "message" ? [part(m)] : parts(m.content);
      for (const call of list(m.tool_calls)) {
        const c = obj(call),
          f = obj(c.function);
        content.push({
          type: "function_call",
          callId: str(c.id),
          name: str(f.name),
          raw: c,
        });
      }
      if (m.role === "tool")
        content.forEach((p) => (p.callId = str(m.tool_call_id)));
      return {
        id: str(m.id) ?? `message-${i + 1}`,
        role:
          str(m.role) ??
          (type === "function_call_output" ? "tool" : "assistant"),
        parts: content,
        raw: v,
      };
    });
    messages.forEach((m, i) => {
      if (i) m.parentId = messages[i - 1].id;
    });
  }
  const ids = new Set<string>();
  for (const m of messages) {
    if (ids.has(m.id)) throw new Error("Duplicate message ID: " + m.id);
    ids.add(m.id);
  }
  if (!messages.length) throw new Error("No messages found.");
  for (const m of messages) {
    const seen = new Set<string>();
    let current: ChatMessage | undefined = m;
    while (current) {
      if (seen.has(current.id)) throw new Error("Cyclic conversation");
      seen.add(current.id);
      current = current.parentId
        ? messages.find((x) => x.id === current!.parentId)
        : undefined;
    }
  }
  const active = str(root.current_node);
  if (active && !ids.has(active))
    warnings.push("Active leaf is not a message; choose a branch manually.");
  return {
    id: str(root.id) ?? "conversation",
    title: str(root.title) ?? "Conversation",
    format,
    messages,
    activeLeafId: active && ids.has(active) ? active : messages.at(-1)?.id,
    warnings,
  };
}
function partsInput(v: unknown): unknown[] {
  return typeof v === "string" ? [{ role: "user", content: v }] : list(v);
}
export const messageText = (m: ChatMessage) =>
  m.parts
    .map((p) => p.text ?? `[${p.type}${p.name ? ": " + p.name : ""}]`)
    .join("\n");
export function chatBranch(
  chat: ChatConversation,
  leafId = chat.activeLeafId,
): ChatMessage[] {
  const byId = new Map(chat.messages.map((m) => [m.id, m]));
  const result: ChatMessage[] = [];
  const seen = new Set<string>();
  let id = leafId;
  while (id) {
    if (seen.has(id)) throw new Error("Cyclic conversation");
    seen.add(id);
    const m = byId.get(id);
    if (!m) throw new Error("Missing message: " + id);
    result.unshift(m);
    id = m.parentId;
  }
  return result;
}
