import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  createTextIndex,
  targetKey,
  type ScopeSpec,
  type TextCollection,
} from "../src";
import { layoutTimePlot } from "../src/collection/time-layout";
import { TextProvider, TextScope, TimePlot } from "../src/react";
import {
  articleScenario,
  chatScenario,
  eventsScenario,
} from "../example/fixtures/reader-scenarios";

test("timeline positions exact points/intervals, separates overlaps, and never mutates source", () => {
  const data = eventsScenario(),
    before = structuredClone(data),
    index = createTextIndex(data),
    all = index.scope({ level: "items" });
  const view = layoutTimePlot(index, all, all, "real_time", {
    mode: "timeline",
  });
  const maintenance = view.marks.find(
      (m) => m.target.itemId === "maintenance",
    )!,
    followup = view.marks.find((m) => m.target.itemId === "followup")!;
  assert.notEqual(maintenance.row, followup.row);
  assert.equal(maintenance.end - maintenance.start, 7200000);
  assert.equal(view.unknown[0].target.itemId, "inspection");
  assert.ok(view.marks.every((m) => Number.isFinite(view.x(m.start))));
  assert.deepEqual(data, before);
});
test("topic groups duplicate geometry, not identity; duplicate labels are deduplicated", () => {
  const data = eventsScenario();
  data.items[1].topics.push("维护");
  const index = createTextIndex(data),
    all = index.scope({ level: "items" });
  const view = layoutTimePlot(index, all, all, "real_time", {
    mode: "timeline",
    groupBy: { field: "topics" },
  });
  const instances = view.marks.filter((m) => m.target.itemId === "maintenance");
  assert.equal(instances.length, 2);
  assert.equal(new Set(instances.map((m) => targetKey(m.target))).size, 1);
  assert.equal(view.rows.filter((r) => r.label === "维护").length, 1);
});
test("sequence preserves flashbacks and does not connect across unknown or filtered passages", () => {
  const index = createTextIndex(articleScenario()),
    all = index.scope({ level: "blocks", itemId: "article" });
  const options = {
    mode: "sequence",
    order: "source",
    connect: "sequence",
  } as const;
  const view = layoutTimePlot(index, all, all, "real_time", options);
  assert.deepEqual(
    view.marks.map((m) => m.sourceOrder),
    [0, 1, 2, 3, 7],
  );
  assert.ok(view.marks[1].start > view.marks[2].start);
  assert.equal(view.connections.length, 3);
  assert.ok(!view.connections.some((c) => c.to.sourceOrder === 7));
  const filtered = layoutTimePlot(
    index,
    all,
    all.filter((t) => t.kind === "block" && t.blockId !== "p2"),
    "real_time",
    options,
  );
  assert.equal(filtered.connections.length, 1);
  assert.deepEqual(filtered.domain, view.domain);
  assert.equal(filtered.rows.find((r) => r.ordinal === 8)?.label, "8");
});
test("explicit time sorting is stable, unknowns last, and does not change source input", () => {
  const index = createTextIndex(articleScenario()),
    all = index.scope({ level: "blocks", itemId: "article" });
  const sorted = layoutTimePlot(index, all, all, "real_time", {
    mode: "sequence",
    order: { by: "time", field: "real_time", direction: "asc" },
  });
  assert.deepEqual(
    sorted.marks.map((m) => m.sourceOrder),
    [0, 2, 1, 3, 7],
  );
  assert.deepEqual(
    all.map((t) => (t.kind === "block" ? t.blockId : "")),
    ["p1", "p2", "p3", "p4", "p5", "p6", "p7", "p8"],
  );
});
test("time filtering intersects intervals and does not rescale time domain", () => {
  const index = createTextIndex(eventsScenario()),
    scope = { level: "items" } as const,
    all = index.scope(scope);
  const visible = index.project(scope, {
    filter: {
      time: {
        field: "real_time",
        start: Date.parse("2026-06-03T11:30:00+10:00"),
        end: Date.parse("2026-06-03T11:45:00+10:00"),
        includeUnknown: false,
      },
    },
  });
  const full = layoutTimePlot(index, all, all, "real_time", {
      mode: "timeline",
    }),
    filtered = layoutTimePlot(index, all, visible, "real_time", {
      mode: "timeline",
    });
  assert.deepEqual(filtered.domain, full.domain);
  assert.deepEqual(
    filtered.marks.map((m) => m.target.itemId),
    ["maintenance", "followup"],
  );
  assert.equal(filtered.unknown.length, 0);
});
test("missing selected clock is unknown, never replaced by publication or item time", () => {
  const index = createTextIndex(articleScenario()),
    all = index.scope({ level: "blocks", itemId: "article" });
  const view = layoutTimePlot(index, all, all, "published_time", {
    mode: "timeline",
  });
  assert.equal(view.domain, null);
  assert.equal(view.marks.length, 0);
  assert.equal(view.unknown.length, 8);
});
test("empty and single-time domains remain finite at timestamp limits", () => {
  const data = eventsScenario();
  data.items = data.items.slice(0, 1);
  data.relations = [];
  for (const at of [0, 8.64e15, -8.64e15]) {
    data.items[0].times.real_time = { kind: "point", at };
    const index = createTextIndex(data),
      all = index.scope({ level: "items" }),
      view = layoutTimePlot(index, all, all, "real_time", { mode: "timeline" });
    assert.ok(view.domain![0] < view.domain![1]);
    assert.ok(Number.isFinite(view.x(at)));
  }
  const index = createTextIndex({ ...data, items: [] });
  assert.equal(
    layoutTimePlot(index, [], [], "real_time", { mode: "timeline" }).domain,
    null,
  );
});
test("block grouping never inherits item topics", () => {
  const data = articleScenario();
  data.items[0].topics = ["parent only"];
  data.items[0].content.blocks.forEach((b) => delete b.topics);
  const index = createTextIndex(data),
    all = index.scope({ level: "blocks", itemId: "article" });
  const view = layoutTimePlot(index, all, all, "real_time", {
    mode: "timeline",
    groupBy: { field: "topics" },
  });
  assert.equal(view.rows[0].label, "未分类");
  assert.ok(!view.rows.some((r) => r.label === "parent only"));
});
function render(data: TextCollection, scope: ScopeSpec, selection?: any) {
  return renderToStaticMarkup(
    React.createElement(TextProvider, {
      data,
      selection,
      children: React.createElement(TextScope, {
        ...scope,
        children: React.createElement(TimePlot, {
          mode: "sequence",
          order: "source",
          connect: "sequence",
          timeField:
            scope.level === "blocks" && scope.itemId === "chat"
              ? "created_time"
              : "real_time",
        }),
      }),
    }),
  );
}
test("TimePlot renders accessible selection, unknowns and tree branch pending state", () => {
  const events = render(
    eventsScenario(),
    { level: "items" },
    { kind: "item", itemId: "maintenance" },
  );
  assert.match(
    events,
    /data-selected-target="\[&quot;item&quot;,&quot;maintenance&quot;\]"/,
  );
  assert.match(events, /未知时间/);
  assert.match(events, /开始（UTC）/);
  const data = chatScenario();
  delete data.items[0].content.activeLeafId;
  assert.match(
    render(data, { level: "blocks", itemId: "chat" }),
    /请先在阅读器中选择阅读分支/,
  );
  const selected = render(
    data,
    { level: "blocks", itemId: "chat" },
    { kind: "block", itemId: "chat", blockId: "m6" },
  );
  assert.match(selected, /data-native-time="time"/);
  assert.ok(!selected.includes("准备种子"));
});
test("runtime checks reject invalid clocks and incompatible projection modes", () => {
  const index = createTextIndex(eventsScenario()),
    all = index.scope({ level: "items" });
  assert.throws(
    () =>
      layoutTimePlot(index, all, all, "invalid" as any, { mode: "timeline" }),
    /timeField/,
  );
  assert.throws(
    () =>
      layoutTimePlot(index, all, all, "real_time", {
        mode: "sequence",
        order: "source",
        groupBy: { field: "topics" },
      } as any),
    /cannot group/,
  );
});
