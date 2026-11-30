import test from "node:test";
import assert from "node:assert/strict";
import { importChat, chatBranch } from "../src/adapters/chat/import";
import {collectionFromChat} from "../src";
import type {ChatConversation} from "../src/adapters/chat/model";
const toCollection = (conversation: ChatConversation) => collectionFromChat({warnings: [], threads: [{id:conversation.id, title:conversation.title, topics:[], conversation}]});
test("Claude keeps mixed text/tool blocks and system context without mutation", () => {
  const source = {
    system: "Be concise",
    messages: [
      {
        role: "assistant",
        content: [
          { type: "text", text: "Checking" },
          { type: "tool_use", id: "c", name: "lookup", input: { q: "a" } },
        ],
      },
      {
        role: "user",
        content: [{ type: "tool_result", tool_use_id: "c", content: "Found" }],
      },
    ],
  };
  const before = JSON.stringify(source);
  const c = importChat(source, "claude-messages");
  assert.equal(c.messages.length, 3);
  assert.equal(c.messages[1].parts[1].callId, "c");
  assert.equal(c.messages[2].parts[0].callId, "c");
  assert.equal(JSON.stringify(source), before);
  assert.equal(toCollection(c).items[0].content.blocks.length, c.messages.length);
});
test("Responses retains non-message items and unknown multimodal content", () => {
  const c = importChat(
    {
      input: "hello",
      output: [
        {
          type: "function_call",
          id: "f",
          call_id: "call",
          name: "search",
          arguments: "{}",
        },
        { type: "function_call_output", call_id: "call", output: "result" },
        {
          type: "message",
          id: "a",
          role: "assistant",
          content: [
            { type: "output_text", text: "Done" },
            { type: "future_media", blob: "opaque" },
          ],
        },
      ],
    },
    "openai-responses",
  );
  assert.equal(c.messages.length, 4);
  assert.equal(c.messages[1].parts[0].callId, "call");
  assert.equal(c.messages[2].role, "tool");
  assert.equal(c.messages[3].parts[1].type, "future_media");
});
test("ChatGPT mapping preserves branches and skips structural nodes", () => {
  const m = (text: string) => ({
    author: { role: "assistant" },
    content: { parts: [text] },
  });
  const c = importChat(
    {
      mapping: {
        root: { message: null },
        u: { parent: "root", message: m("hello") },
        a: { parent: "u", message: m("first") },
        b: { parent: "u", message: m("alternative") },
      },
      current_node: "b",
    },
    "chatgpt-export",
  );
  assert.deepEqual(
    chatBranch(c).map((m) => m.id),
    ["u", "b"],
  );
  assert.equal(c.messages.length, 3);
  assert.equal(toCollection(c).items[0].content.blocks.filter(b => b.parentId).length, 2);
});
test("reject malformed, duplicate and cyclic input", () => {
  assert.throws(() => importChat({}, "claude-messages"));
  assert.throws(() => importChat([{ id: "a" }, { id: "a" }], "openai-chat"));
  assert.throws(() =>
    importChat(
      {
        mapping: {
          a: { parent: "b", message: {} },
          b: { parent: "a", message: {} },
        },
      },
      "chatgpt-export",
    ),
  );
});
