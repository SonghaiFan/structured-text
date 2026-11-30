import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createTextIndex, targetKey } from "../src/collection/scope";
import { projectNativeOccurrences } from "../src/react/bridges/occurrences";
import { layoutOccurrences } from "../src/collection/occurrence-layout";
import { TextProvider, TextScope, OccurrenceTracks } from "../src/react";
import {
  articleScenario,
  chatScenario,
  eventsScenario,
} from "../example/fixtures/reader-scenarios";
const article = () => {
  const index = createTextIndex(articleScenario()),
    spec = { level: "blocks" as const, itemId: "article" };
  return { index, spec, all: index.scope(spec) };
};
test("entity occurrences deduplicate annotations and preserve shared target identity", () => {
  const { index, all } = article();
  const g = layoutOccurrences(
    index,
    all,
    all,
    { field: "entities" },
    { order: "source" },
  );
  assert.equal(g.rows.length, 2);
  const p8 = g.marks.filter(
    (m) => m.target.kind === "block" && m.target.blockId === "p8",
  );
  assert.equal(p8.length, 2);
  assert.equal(p8[0].key, p8[1].key);
  assert.equal(p8[0].x, p8[1].x);
  assert.equal(g.unannotated, 2);
});
test("filters preserve ordinal positions rows and time domain", () => {
  const { index, spec, all } = article();
  const visible = index.project(spec, { filter: { entityId: "volunteers" } });
  const a = layoutOccurrences(
      index,
      all,
      all,
      { field: "entities" },
      { axis: "time", timeField: "real_time" },
    ),
    b = layoutOccurrences(
      index,
      all,
      visible,
      { field: "entities" },
      { axis: "time", timeField: "real_time" },
    );
  assert.deepEqual(a.domain, b.domain);
  assert.deepEqual(a.rows, b.rows);
  assert.equal(b.marks.find((m) => m.key.includes("p8"))!.ordinal, 7);
});
test("time distribution keeps flashbacks and unknown times explicit", () => {
  const { index, all } = article();
  const g = layoutOccurrences(
    index,
    all,
    all,
    { field: "topics" },
    { axis: "time", timeField: "real_time" },
  );
  assert.ok(
    g.marks.find((m) => m.key.includes("p2"))!.x! >
      g.marks.find((m) => m.key.includes("p3"))!.x!,
  );
  assert.ok(g.marks.find((m) => m.key.includes("p5"))!.unknown);
  assert.equal(g.marks.find((m) => m.key.includes("p5"))!.x, null);
});
test("interval occurrences use nonoverlapping lanes and unknowns remain separate", () => {
  const index = createTextIndex(eventsScenario()),
    all = index.scope({ level: "items" });
  const g = layoutOccurrences(
    index,
    all,
    all,
    { field: "entities" },
    { axis: "time", timeField: "real_time" },
  );
  const team = g.marks.filter((m) => m.row.includes("team"));
  assert.equal(team.length, 2);
  assert.notEqual(team[0].lane, team[1].lane);
  assert.ok(g.marks.find((m) => m.key.includes("inspection"))!.unknown);
});
test("same entity label never merges distinct IDs or inherits item annotations", () => {
  const data = articleScenario();
  data.entities.forEach((e) => (e.name = "同名"));
  data.items[0].entityIds = ["residents"];
  data.items[0].content.blocks[2].entityIds = [];
  data.items[0].content.blocks[0].entityIds = ["residents", "residents"];
  const index = createTextIndex(data),
    all = index.scope({ level: "blocks", itemId: "article" });
  const g = layoutOccurrences(
    index,
    all,
    all,
    { field: "entities", attribute: "name" },
    { order: "source" },
  );
  assert.equal(g.rows.length, 2);
  assert.equal(new Set(g.rows.map((r) => r.key)).size, 2);
  assert.ok(g.rows.every((r) => r.label.includes(r.value)));
  assert.equal(g.marks.filter((m) => m.key.includes("p1")).length, 1);
  assert.equal(g.marks.filter((m) => m.key.includes("p3")).length, 0);
});
test("selected clock never borrows item publication time", () => {
  const { index, all } = article();
  const g = layoutOccurrences(
    index,
    all,
    all,
    { field: "topics" },
    { axis: "time", timeField: "published_time" },
  );
  assert.equal(g.domain, null);
  assert.ok(g.marks.every((m) => m.unknown));
});
test("entity filters combine with topic and interval overlap", () => {
  const index = createTextIndex(eventsScenario());
  const targets = index.project(
    { level: "items" },
    {
      filter: {
        entityId: "team",
        topic: "社区",
        time: {
          field: "real_time",
          start: Date.parse("2026-06-03T01:00Z"),
          end: Date.parse("2026-06-03T03:00Z"),
          includeUnknown: false,
        },
      },
    },
  );
  assert.deepEqual(
    targets.map((t) => t.itemId),
    ["maintenance", "followup"],
  );
});
test("active branch source order does not flatten alternative chat replies", () => {
  const index = createTextIndex(chatScenario()),
    all = index.project(
      { level: "blocks", itemId: "chat" },
      { activeLeafId: "m7" },
    );
  const g = layoutOccurrences(
    index,
    all,
    all,
    { field: "entities" },
    { order: "source" },
  );
  assert.ok(!g.entries.some((e) => e.key.includes("m4")));
  assert.equal(
    g.entries[3].target.kind === "block" && g.entries[3].target.blockId,
    "m7",
  );
});
test("empty data and unannotated scopes remain empty without invented tracks", () => {
  const { index, all } = article();
  const empty = layoutOccurrences(
    index,
    [],
    [],
    { field: "topics" },
    { order: "source" },
  );
  assert.equal(empty.rows.length, 0);
  const only = all.filter((t) => t.kind === "block" && t.blockId === "p3");
  assert.equal(
    layoutOccurrences(
      index,
      only,
      only,
      { field: "entities" },
      { order: "source" },
    ).marks.length,
    0,
  );
  assert.throws(
    () =>
      layoutOccurrences(
        index,
        [],
        all,
        { field: "topics" },
        { order: "source" },
      ),
    /universe/,
  );
});
test("React item track contextual highlight retains block identity", () => {
  const html = renderToStaticMarkup(
    React.createElement(TextProvider, {
      data: eventsScenario(),
      selection: { kind: "block", itemId: "maintenance", blockId: "body" },
      children: React.createElement(TextScope, {
        level: "items",
        children: React.createElement(OccurrenceTracks, {
          category: { field: "entities" },
          order: "source",
        }),
      }),
    }),
  );
  assert.match(html, /data-native-occurrences="entity"/);
  assert.match(
    html,
    /data-selected-target="\[&quot;item&quot;,&quot;maintenance&quot;\]"/,
  );
});

test("native projection separates topic geometry from source entities and preserves filtered identities", () => {
  const { index, all } = article();
  const full = projectNativeOccurrences(
    index,
    all,
    all,
    { field: "topics" },
    { order: "source" },
    String,
  );
  const filtered = projectNativeOccurrences(
    index,
    all,
    [all[7]],
    { field: "topics" },
    { order: "source" },
    String,
  );
  assert.equal(filtered.events.length, 1);
  assert.equal(filtered.universeEvents.length, all.length);
  assert.deepEqual(filtered.byId, full.byId);
  assert.deepEqual(
    filtered.events[0].entities.map((e) => e.id),
    ["residents", "volunteers"],
  );
  assert.deepEqual(
    filtered.events[0].trackItems?.map((e) => JSON.parse(e.id)[0]),
    ["topics", "topics"],
  );
  assert.equal(filtered.events[0].temporal_anchoring.narrative_time, 8);
});
test("native time projection retains intervals and explicit unknown rows without borrowing clocks", () => {
  const index = createTextIndex(eventsScenario()),
    all = index.scope({ level: "items" });
  const p = projectNativeOccurrences(
    index,
    all,
    all,
    { field: "entities" },
    { axis: "time", timeField: "real_time" },
    String,
  );
  assert.ok(
    Array.isArray(
      p.events.find((e) => p.byId.get(e.index)?.itemId === "maintenance")
        ?.temporal_anchoring.real_time,
    ),
  );
  const unknown = p.events.find(
    (e) => p.byId.get(e.index)?.itemId === "inspection",
  )!;
  assert.equal(unknown.temporal_anchoring.real_time, null);
  assert.match(unknown.displayTime!, /未知时间/);
  assert.ok(p.unknownTicks.includes(unknown.temporal_anchoring.narrative_time));
  assert.ok(unknown.temporal_anchoring.narrative_time > p.domain![1]);
});
