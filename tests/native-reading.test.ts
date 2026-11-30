import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readingRecord } from "../src/react/bridges/reading";
import { createTextIndex } from "../src/collection/scope";
import { TextProvider, TextScope, TextReader, TextCards } from "../src/react";
import {
  articleScenario,
  eventsScenario,
} from "../example/fixtures/reader-scenarios";
test("reading adapter separates repeated block IDs and never mutates source annotations", () => {
  const data = eventsScenario(),
    before = JSON.stringify(data),
    index = createTextIndex(data);
  const a = readingRecord(
    index,
    { kind: "block", itemId: "maintenance", blockId: "body" },
    0,
  );
  const b = readingRecord(
    index,
    { kind: "block", itemId: "inspection", blockId: "body" },
    0,
  );
  assert.notEqual(a.article.id, b.article.id);
  a.event.entities.push({ id: "detached", name: "Detached" });
  assert.equal(JSON.stringify(data), before);
  const unknown = readingRecord(
    index,
    { kind: "item", itemId: "inspection" },
    3,
  );
  assert.match(unknown.article.time, /Occurred.*Unknown time/);
  assert.equal(unknown.event.temporal_anchoring.real_time, null);
});
test("native reader safely renders literal markup and regex-like entity names with citations", () => {
  const data = articleScenario();
  data.entities[0].name = "(";
  data.items[0].content.blocks[1].parts[0].text =
    "<img src=x onerror=alert(1)> (";
  const html = renderToStaticMarkup(
    React.createElement(TextProvider, {
      data,
      children: React.createElement(TextScope, {
        level: "blocks",
        itemId: "article",
        children: React.createElement(TextReader),
      }),
    }),
  );
  assert.match(html, /data-native-reader="pure-text"/);
  assert.match(html, /&lt;img/);
  assert.ok(!html.includes("<img src=x"));
  assert.match(html, /引用 \[1\]/);
  assert.match(html, /font-bold/);
});
test("native cards retain citation anchors without rewriting target identity", () => {
  const data = articleScenario();
  const html = renderToStaticMarkup(
    React.createElement(TextProvider, {
      data,
      selection: { kind: "block", itemId: "article", blockId: "p8" },
      children: React.createElement(TextScope, {
        level: "blocks",
        itemId: "article",
        children: React.createElement(TextCards, { arrangement: "paged" }),
      }),
    }),
  );
  assert.match(html, /卡片引用：来源一/);
  assert.match(html, /snap-mandatory/);
  assert.match(html, /aria-label="第 8 页" aria-pressed="true"/);
  assert.equal((html.match(/data-selected="true"/g) ?? []).length, 1);
});
