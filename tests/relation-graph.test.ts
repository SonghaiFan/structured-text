import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createTextIndex, targetKey } from "../src/collection/scope";
import { projectRelations } from "../src/collection/relation-layout";
import { TextProvider, TextScope, RelationGraph } from "../src/react";
import {
  articleScenario,
  chatScenario,
  eventsScenario,
} from "../example/fixtures/reader-scenarios";
test("citations preserve exact anchors, external identities and input", () => {
  const data = articleScenario(),
    before = JSON.stringify(data),
    index = createTextIndex(data),
    spec = { level: "blocks" as const, itemId: "article" };
  const g = projectRelations(index, spec, index.scope(spec), {
    edges: "citations",
  });
  assert.equal(g.nodes.length, 10);
  assert.equal(g.edges.length, 2);
  assert.equal(g.nodes.filter((n) => n.external).length, 2);
  assert.equal(g.edges[0].target, targetKey(data.citations![0].target));
  assert.match(g.edges[0].evidence[0], /part 0/);
  assert.equal(JSON.stringify(data), before);
});
test("citation filtering removes orphan sources but preserves visible isolated paragraphs", () => {
  const index = createTextIndex(articleScenario()),
    spec = { level: "blocks" as const, itemId: "article" };
  const g = projectRelations(
    index,
    spec,
    index.project(spec, { filter: { topic: "开放" } }),
    { edges: "citations" },
  );
  assert.equal(g.nodes.length, 2);
  assert.equal(g.edges[0].id, "cite-2");
});
test("in-scope filtered citation endpoint does not reappear as external", () => {
  const data = articleScenario();
  data.citations![0].target = {
    kind: "block",
    itemId: "article",
    blockId: "p8",
  };
  const index = createTextIndex(data),
    spec = { level: "blocks" as const, itemId: "article" };
  const g = projectRelations(
    index,
    spec,
    index.project(spec, { filter: { topic: "规划" } }),
    { edges: "citations" },
  );
  assert.equal(g.edges.length, 0);
  assert.equal(g.nodes.length, 3);
});
test("parent projection respects full tree and never bridges filtered parents", () => {
  const index = createTextIndex(chatScenario()),
    spec = { level: "blocks" as const, itemId: "chat" };
  const all = projectRelations(index, spec, index.scope(spec), {
    edges: "parent",
  });
  assert.equal(all.edges.length, 6);
  const filtered = projectRelations(
    index,
    spec,
    index.project(spec, { branches: "all", filter: { query: "形式" } }),
    { edges: "parent" },
  );
  assert.equal(filtered.nodes.length, 3);
  assert.equal(filtered.edges.length, 2);
  const leafOnly = projectRelations(
    index,
    spec,
    [{ kind: "block", itemId: "chat", blockId: "m7" }],
    { edges: "parent" },
  );
  assert.equal(leafOnly.edges.length, 0);
});
test("relations retain direction provenance evidence and kind filter", () => {
  const data = eventsScenario();
  data.relations[1].provenance = "derived";
  const index = createTextIndex(data),
    spec = { level: "items" as const };
  const g = projectRelations(index, spec, index.scope(spec), {
    edges: "relations",
    relationKinds: ["associated"],
  });
  assert.equal(g.edges.length, 1);
  assert.equal(g.edges[0].directed, false);
  assert.equal(g.edges[0].provenance, "derived");
  assert.ok(g.edges[0].evidence.length);
});
test("time scope uses interval overlap and removes incident edges", () => {
  const index = createTextIndex(eventsScenario()),
    spec = { level: "items" as const };
  const visible = index.project(spec, {
    filter: {
      time: {
        field: "real_time",
        start: Date.parse("2026-06-03T01:00Z"),
        end: Date.parse("2026-06-03T03:00Z"),
        includeUnknown: false,
      },
    },
  });
  const g = projectRelations(index, spec, visible, { edges: "relations" });
  assert.equal(g.nodes.length, 2);
  assert.equal(g.edges.length, 1);
});
test("layered rejects cycles while force keeps every relation", () => {
  const data = eventsScenario();
  data.relations.push({
    id: "cycle",
    source: "inspection",
    target: "notice",
    kind: "related",
    directed: true,
    provenance: "source",
  });
  const render = (layout: "layered" | "force") =>
    renderToStaticMarkup(
      React.createElement(TextProvider, {
        data,
        children: React.createElement(TextScope, {
          level: "items",
          children: React.createElement(RelationGraph, {
            edges: "relations",
            layout,
          }),
        }),
      }),
    );
  assert.match(render("layered"), /环路/);
  const force = render("force");
  assert.match(force, /data-native-renderer="force"/);
  assert.doesNotMatch(force, /role="alert"/);
  assert.match(force, /related/);
});
test("invalid scope combinations reject explicitly", () => {
  const index = createTextIndex(articleScenario());
  assert.throws(
    () => projectRelations(index, { level: "items" }, [], { edges: "parent" }),
    /block scope/,
  );
  assert.throws(
    () =>
      projectRelations(index, { level: "blocks", itemId: "article" }, [], {
        edges: "parent",
      }),
    /tree/,
  );
  assert.throws(
    () =>
      projectRelations(index, { level: "blocks", itemId: "article" }, [], {
        edges: "relations",
      }),
    /item scope/,
  );
});
test("item graph highlights containing item without rewriting block identity", () => {
  const html = renderToStaticMarkup(
    React.createElement(TextProvider, {
      data: eventsScenario(),
      selection: { kind: "block", itemId: "maintenance", blockId: "body" },
      children: React.createElement(TextScope, {
        level: "items",
        children: React.createElement(RelationGraph, { edges: "relations" }),
      }),
    }),
  );
  assert.match(
    html,
    /data-selected-target="\[&quot;item&quot;,&quot;maintenance&quot;\]"/,
  );
  assert.match(html, /maintenance/);
});
test("empty scope renders an empty state without invoking native layout", () => {
  const html = renderToStaticMarkup(
    React.createElement(TextProvider, {
      data: eventsScenario(),
      children: React.createElement(TextScope, {
        level: "items",
        itemIds: [],
        children: React.createElement(RelationGraph, { edges: "relations" }),
      }),
    }),
  );
  assert.match(html, /没有匹配内容/);
  assert.doesNotMatch(html, /data-native-renderer/);
});
