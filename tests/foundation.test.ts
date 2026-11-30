import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  createTextIndex,
  targetKey,
  validateCollection,
  type CollectionItem,
  type TextCollection,
  type TextTarget,
} from "../src/index";
import { TextProvider, TextScope, useText, useTextScope } from "../src/react";

const block = (id: string, text: string, parentId?: string) => ({
  id,
  kind: "message" as const,
  parts: [{ type: "text", text }],
  ...(parentId ? { parentId } : {}),
});
const item = (id: string): CollectionItem => ({
  id,
  kind: "article",
  title: id,
  topics: [],
  entityIds: [],
  times: {},
  content: { structure: "sequence", blocks: [] },
});
function scenarios(): TextCollection {
  const article = item("article");
  article.times.published_time = { kind: "point", at: 1000 };
  article.content.blocks = [
    {
      ...block("p1", "项目于 3 月启动[1]。"),
      times: { real_time: { kind: "point", at: 10 } },
    },
  ];
  const chat = item("chat");
  chat.kind = "thread";
  chat.content = {
    structure: "tree",
    activeLeafId: "m4",
    blocks: [
      block("m1", "question"),
      block("m2", "A or B", "m1"),
      block("m3", "A", "m2"),
      block("m4", "answer A", "m3"),
      block("m5", "B", "m2"),
      block("m6", "answer B", "m5"),
    ],
  };
  const notice = item("notice");
  notice.kind = "event";
  notice.times.real_time = { kind: "point", at: 9 };
  const maintenance = item("maintenance");
  maintenance.kind = "event";
  maintenance.topics = ["ops", "release"];
  maintenance.times.real_time = { kind: "interval", start: 10, end: 12 };
  const unknown = item("unknown");
  unknown.kind = "event";
  unknown.times.real_time = null;
  return {
    version: 1,
    items: [article, item("source"), chat, notice, maintenance, unknown],
    entities: [],
    relations: [],
    citations: [
      {
        id: "c1",
        anchor: {
          itemId: "article",
          blockId: "p1",
          partIndex: 0,
          range: { start: 9, end: 12 },
        },
        target: { kind: "item", itemId: "source" },
      },
    ],
  };
}
const ids = (targets: TextTarget[]) =>
  targets.map((t) => (t.kind === "block" ? t.blockId : t.itemId));
test("article: block scope resolves citations outside scope without substituting publication time", () => {
  const data = scenarios(),
    before = structuredClone(data),
    index = createTextIndex(data);
  const scope = { level: "blocks", itemId: "article" } as const;
  assert.deepEqual(
    ids(
      index.project(scope, {
        filter: {
          time: {
            field: "real_time",
            start: 9,
            end: 11,
            includeUnknown: false,
          },
        },
      }),
    ),
    ["p1"],
  );
  assert.deepEqual(
    index.project(scope, {
      filter: {
        time: {
          field: "published_time",
          start: 999,
          end: 1001,
          includeUnknown: false,
        },
      },
    }),
    [],
  );
  assert.equal(index.resolve(data.citations![0].target).item.id, "source");
  assert.deepEqual(data, before);
  const duplicate = item("other");
  duplicate.content.blocks = [block("p1", "other")];
  data.items.push(duplicate);
  const other = createTextIndex(data);
  assert.notEqual(
    targetKey(other.scope(scope)[0]),
    targetKey(other.scope({ level: "blocks", itemId: "other" })[0]),
  );
});
test("citation validation rejects broken anchors, endpoints and block annotations", () => {
  for (const mutate of [
    (d: TextCollection) => {
      d.citations![0].anchor.range.end = 99;
    },
    (d: TextCollection) => {
      d.citations![0].target = {
        kind: "block",
        itemId: "source",
        blockId: "p1",
      };
    },
    (d: TextCollection) => {
      d.items[0].content.blocks[0].entityIds = ["missing"];
    },
  ]) {
    const data = scenarios();
    mutate(data);
    assert.throws(() => validateCollection(data));
  }
});
test("chat: full graph and active path coexist; selection of ancestor retains branch; ambiguity is explicit", () => {
  const data = scenarios(),
    index = createTextIndex(data),
    scope = { level: "blocks", itemId: "chat" } as const;
  assert.deepEqual(ids(index.project(scope)), ["m1", "m2", "m3", "m4"]);
  assert.equal(index.project(scope, { branches: "all" }).length, 6);
  assert.deepEqual(
    index.branchFor({ kind: "block", itemId: "chat", blockId: "m2" }, "m4"),
    { activeLeafId: "m4", candidates: ["m4", "m6"] },
  );
  assert.equal(
    index.branchFor({ kind: "block", itemId: "chat", blockId: "m6" }, "m4")
      .activeLeafId,
    "m6",
  );
  assert.equal(
    index.branchFor({ kind: "block", itemId: "chat", blockId: "m2" })
      .activeLeafId,
    undefined,
  );
  assert.deepEqual(ids(index.project(scope, { activeLeafId: "m6" })), [
    "m1",
    "m2",
    "m5",
    "m6",
  ]);
  assert.throws(() => index.project(scope, { activeLeafId: "m2" }));
  delete data.items[2].content.activeLeafId;
  assert.throws(() => createTextIndex(data).project(scope), /Choose/);
});
test("events: overlap filtering preserves unknowns, source order and stable multi-topic identity", () => {
  const data = scenarios(),
    index = createTextIndex(data),
    scope = {
      level: "items",
      itemIds: ["unknown", "maintenance", "notice"],
    } as const;
  const time = { field: "real_time", start: 11, end: 13 } as const;
  assert.deepEqual(ids(index.project(scope, { filter: { time } })), [
    "maintenance",
    "unknown",
  ]);
  assert.deepEqual(
    ids(
      index.project(scope, {
        filter: { time: { ...time, includeUnknown: false } },
      }),
    ),
    ["maintenance"],
  );
  assert.equal(
    targetKey(index.project(scope, { filter: { topic: "ops" } })[0]),
    targetKey(index.project(scope, { filter: { topic: "release" } })[0]),
  );
  assert.throws(() => index.scope({ level: "items", itemIds: ["absent"] }));
  assert.throws(() =>
    index.project(scope, { filter: { time: { ...time, end: 0 } } }),
  );
  assert.deepEqual(
    index.project(
      { level: "blocks", itemId: "maintenance" },
      { filter: { topic: "ops" } },
    ),
    [],
  );
});
test("React: independent scopes share selection; tree projections differ without changing branch", () => {
  function Probe({ all = false }: { all?: boolean }) {
    const { targets } = useTextScope({ branches: all ? "all" : "active" });
    const { selection } = useText();
    return React.createElement(
      "output",
      null,
      `${ids(targets).join(",")}|${selection?.itemId}`,
    );
  }
  const html = renderToStaticMarkup(
    React.createElement(TextProvider, {
      data: scenarios(),
      selection: { kind: "block", itemId: "chat", blockId: "m4" },
      children: [
        React.createElement(TextScope, {
          key: "chat",
          level: "blocks",
          itemId: "chat",
          children: [
            React.createElement(Probe, { key: "reader" }),
            React.createElement(Probe, { key: "graph", all: true }),
          ],
        }),
        React.createElement(TextScope, {
          key: "events",
          level: "items",
          itemIds: ["notice"],
          filter: { query: "absent" },
          children: React.createElement(Probe),
        }),
      ],
    }),
  );
  assert.match(html, /m1,m2,m3,m4\|chat/);
  assert.match(html, /m1,m2,m3,m4,m5,m6\|chat/);
  assert.match(html, /<output>\|chat<\/output>/);
});
