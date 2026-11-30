import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { TextWorkbench } from "../src/react";
import { validateWorkbench } from "../src/react/TextWorkbench";
const views = [
  {
    id: "time",
    title: "时间",
    content: React.createElement("input", { defaultValue: "kept" }),
  },
  { id: "relations", title: "关系", content: "graph" },
  { id: "tracks", title: "分布", content: "tracks" },
];
test("workbench renders independently of data providers with all stable view slots", () => {
  const html = renderToStaticMarkup(
    React.createElement(TextWorkbench, { reader: "reader", views }),
  );
  assert.equal((html.match(/data-workbench-view=/g) ?? []).length, 3);
  assert.match(html, /调整四面板/);
  assert.match(html, /data-native-grid="true"/);
  assert.equal((html.match(/aria-label="Expand section"/g)??[]).length,3);
});
test("tab mode keeps hidden views mounted and inaccessible to interaction", () => {
  const html = renderToStaticMarkup(
    React.createElement(TextWorkbench, {
      reader: "reader",
      views,
      mode: "tabs",
      activeViewId: "relations",
    }),
  );
  assert.equal((html.match(/data-workbench-view=/g) ?? []).length, 3);
  assert.equal((html.match(/inert=""/g) ?? []).length, 2);
  assert.match(html, /value="kept"/);
  assert.equal((html.match(/aria-selected="true"/g) ?? []).length, 1);
});
test("duplicate and missing view identities reject clearly", () => {
  assert.throws(() => validateWorkbench([], 50, 800), /identified/);
  assert.throws(
    () => validateWorkbench([views[0], views[0]], 50, 800),
    /identified/,
  );
  assert.throws(
    () => validateWorkbench([{ ...views[0], id: "" }], 50, 800),
    /identified/,
  );
});
test("sizes enforce usable minimums and positive weights", () => {
  for (const n of [0, 100, NaN])
    assert.throws(() => validateWorkbench(views, n, 800), /ReaderSize/);
  assert.throws(() => validateWorkbench(views, 50, 300), /height/);
  assert.throws(
    () => validateWorkbench(views, 50, 800, { time: 0 }),
    /weights/,
  );
});
test("controlled active view must exist while local view may fall back after removal", () => {
  assert.throws(
    () =>
      renderToStaticMarkup(
        React.createElement(TextWorkbench, {
          reader: "x",
          views,
          activeViewId: "absent",
        }),
      ),
    /Unknown active/,
  );
  const html = renderToStaticMarkup(
    React.createElement(TextWorkbench, {
      reader: "x",
      views: [views[0]],
      mode: "tabs",
    }),
  );
  assert.equal((html.match(/role="tab"/g) ?? []).length, 1);
});
test("explicit direction and height are exported through public component", () => {
  const html = renderToStaticMarkup(
    React.createElement(TextWorkbench, {
      reader: "x",
      views,
      direction: "vertical",
      height: 950,
      defaultReaderSize: 65,
      defaultViewSizes: { time: 2, relations: 1, tracks: 1 },
    }),
  );
  assert.match(html, /data-direction="vertical"/);
  assert.match(html, /height:950px/);
});

test("view ids cannot collide with reader panel or break ARIA references", () => {
  const html = renderToStaticMarkup(
    React.createElement(TextWorkbench, {
      reader: "reader",
      views: [
        { id: "reader", title: "Reader analysis", content: "x" },
        { id: "a b", title: "Space id", content: "y" },
      ],
      mode: "tabs",
    }),
  );
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(ids).size, ids.length);
  assert.ok(ids.every((id) => !id.includes(" ")));
});
