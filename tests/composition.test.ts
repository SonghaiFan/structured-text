import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TextProvider, TextScope, TextCards, TextOverview } from "../src/react";
import type { TextCardsProps } from "../src/react";
import type { TextTarget, ScopeFilter } from "../src";
import {
  articleScenario,
  chatScenario,
  eventsScenario,
} from "../example/fixtures/reader-scenarios";
const render = (
  scene: "article" | "chat" | "events",
  props: TextCardsProps = {},
  selection: TextTarget | null = null,
  filter: ScopeFilter = {},
) =>
  renderToStaticMarkup(
    React.createElement(TextProvider, {
      data:
        scene === "article"
          ? articleScenario()
          : scene === "chat"
            ? chatScenario()
            : eventsScenario(),
      selection,
      children: React.createElement(TextScope, {
        ...(scene === "events"
          ? { level: "items" as const }
          : { level: "blocks" as const, itemId: scene }),
        filter,
        children: React.createElement(TextCards, props),
      }),
    }),
  );
test("cards retain identities and source order for all arrangements", () => {
  for (const arrangement of ["grid", "list", "paged"] as const) {
    const html = render("article", { arrangement });
    assert.equal((html.match(/data-card-target=/g) ?? []).length, 8);
    assert.ok(html.indexOf("p1") < html.indexOf("p8"));
  }
});
test("paged cards follow externally selected target", () => {
  const html = render(
    "article",
    { arrangement: "paged" },
    { kind: "block", itemId: "article", blockId: "p8" },
  );
  assert.match(html, /data-native-cards="flash"/);
  assert.equal((html.match(/aria-label="第 [0-9]+ 页"/g) ?? []).length, 8);
  assert.equal((html.match(/aria-pressed="true"/g) ?? []).length, 1);
});
test("item cards preserve block selection as containing-item highlight", () => {
  const html = render(
    "events",
    {},
    { kind: "block", itemId: "maintenance", blockId: "body" },
  );
  assert.equal((html.match(/data-selected="true"/g) ?? []).length, 1);
  assert.match(html, /维护步道/);
});
test("hidden selection is retained while cards filter to visible scope", () => {
  const html = render(
    "article",
    {},
    { kind: "block", itemId: "article", blockId: "p8" },
    { topic: "规划" },
  );
  assert.equal((html.match(/data-card-target=/g) ?? []).length, 3);
  assert.match(html, /已被筛选隐藏/);
  assert.doesNotMatch(html, /data-selected="true"/);
});
test("chat cards default to active branch and can explicitly show all", () => {
  assert.equal((render("chat").match(/data-card-target=/g) ?? []).length, 4);
  assert.equal(
    (render("chat", { branches: "all" }).match(/data-card-target=/g) ?? [])
      .length,
    7,
  );
  assert.match(
    render("chat", {}, { kind: "block", itemId: "chat", blockId: "m7" }),
    /形式 B2/,
  );
});
test("detail controls plain-text density without interpreting content markup", () => {
  const data = articleScenario();
  data.items[0].content.blocks[0].parts[0].text = "<script>alert(1)</script>";
  data.citations = [];
  const html = renderToStaticMarkup(
    React.createElement(TextProvider, {
      data,
      children: React.createElement(TextScope, {
        level: "blocks",
        itemId: "article",
        children: React.createElement(TextCards, { detail: "full" }),
      }),
    }),
  );
  assert.match(html, /&lt;script&gt;/);
  assert.doesNotMatch(render("article", { detail: "title" }), /社区花园\[1\]/);
});
test("overview keeps slot order stable while exposing layout configuration", () => {
  for (const layout of ["split", "stacked"] as const)
    for (const overviewPosition of ["start", "end"] as const) {
      const html = renderToStaticMarkup(
        React.createElement(TextOverview, {
          content: "reader-slot",
          overview: "analysis-slot",
          layout,
          overviewPosition,
          contentRatio: 70,
        }),
      );
      assert.ok(html.indexOf("reader-slot") < html.indexOf("analysis-slot"));
      assert.match(html, /70fr/);
    }
});
test("overview rejects invalid ratios instead of producing broken geometry", () => {
  for (const contentRatio of [0, 100, NaN, Infinity])
    assert.throws(
      () =>
        renderToStaticMarkup(
          React.createElement(TextOverview, {
            content: "a",
            overview: "b",
            contentRatio,
          }),
        ),
      /contentRatio/,
    );
});

test("cards distinguish an empty tree from an unresolved nonempty branch", () => {
  const data = chatScenario();
  delete data.items[0].content.activeLeafId;
  const renderTree = () =>
    renderToStaticMarkup(
      React.createElement(TextProvider, {
        data,
        children: React.createElement(TextScope, {
          level: "blocks",
          itemId: "chat",
          children: React.createElement(TextCards),
        }),
      }),
    );
  assert.match(renderTree(), /请选择阅读分支/);
  data.items[0].content.blocks = [];
  assert.match(renderTree(), /没有匹配内容/);
  assert.doesNotMatch(renderTree(), /请选择阅读分支/);
});
