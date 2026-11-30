import test from "node:test";
import assert from "node:assert/strict";
import {
  importChatHistory,
  historyTopics,
  chronologicalThreads,
} from "../src/adapters/chat/history";
test("history unit is thread; duplicate titles remain distinct and real dates determine order", () => {
  const h = importChatHistory({
    threads: [
      {
        id: "a",
        title: "Daily notes",
        create_time: 100,
        update_time: 400,
        topics: ["Work"],
      },
      {
        id: "b",
        title: "Daily notes",
        create_time: 200,
        update_time: 300,
        topics: ["Work", "Design"],
      },
      { id: "c", title: "Undated" },
    ],
  });
  assert.deepEqual(
    chronologicalThreads(h.threads).map((t) => t.id),
    ["a", "b", "c"],
  );
  assert.deepEqual(
    chronologicalThreads(h.threads, "createdAt").map((t) => t.id),
    ["b", "a", "c"],
  );
  assert.deepEqual(historyTopics(h).get("Work"), ["a", "b"]);
  assert.equal(h.threads[2].createdAt, undefined);
});
test("does not confuse a messages array with multiple threads", () => {
  assert.throws(() => importChatHistory([{ role: "user", content: "hi" }]));
  assert.throws(() =>
    importChatHistory({
      threads: [
        { id: "a", title: "A" },
        { id: "a", title: "B" },
      ],
    }),
  );
});
