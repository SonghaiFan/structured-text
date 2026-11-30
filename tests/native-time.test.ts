import test from "node:test";
import assert from "node:assert/strict";
import { createTextIndex, targetKey } from "../src/collection/scope";
import { projectNativeTime } from "../src/react/bridges/time";
import { validateCollection } from "../src/collection/validate";
import {
  articleScenario,
  chatScenario,
  eventsScenario,
} from "../example/fixtures/reader-scenarios";
const format = (d: Date) => d.toISOString();
test("native sequence retains interval endpoints, exact targets, gaps and immutable source", () => {
  const data = articleScenario(),
    before = JSON.stringify(data),
    index = createTextIndex(data),
    all = index.scope({ level: "blocks", itemId: "article" });
  const view = projectNativeTime(
    index,
    all,
    all,
    "real_time",
    { mode: "sequence", order: "source", connect: "sequence" },
    "main",
    format,
  );
  const e = view.events.find(
    (e) =>
      view.byId.get(e.index)?.kind === "block" &&
      (view.byId.get(e.index) as any).blockId === "p4",
  )!;
  assert.equal(e.temporal_anchoring.narrative_time, 4);
  assert.deepEqual(e.temporal_anchoring.real_time, [
    "2026-04-11T23:00:00.000Z",
    "2026-04-17T23:00:00.000Z",
  ]);
  assert.equal(view.unknown.length, 3);
  assert.equal(view.connections.size, 3);
  assert.ok(![...view.connections].some((pair) => pair.endsWith(":8")));
  assert.equal(JSON.stringify(data), before);
});
test("native topic occurrences map to same target, never turn topics into entities", () => {
  const index = createTextIndex(articleScenario()),
    all = index.scope({ level: "blocks", itemId: "article" });
  const view = projectNativeTime(
    index,
    all,
    all,
    "real_time",
    { mode: "timeline", groupBy: { field: "topics" } },
    "main",
    format,
  );
  const p8 = view.events.filter((e) =>
    targetKey(view.byId.get(e.index)!).includes("p8"),
  );
  assert.equal(p8.length, 2);
  assert.notEqual(p8[0].index, p8[1].index);
  assert.deepEqual(
    p8[0].entities.map((e) => e.id),
    ["residents", "volunteers"],
  );
  assert.deepEqual(p8[0].displayTopics, ["开放", "社区"]);
  const filtered = projectNativeTime(
    index,
    all,
    [all[7]],
    "real_time",
    { mode: "timeline", groupBy: { field: "topics" } },
    "main",
    format,
  );
  assert.deepEqual(filtered.domain, view.domain);
  assert.deepEqual(
    filtered.events.map((e) => e.index),
    p8.map((e) => e.index),
  );
});
test("native clocks never fall back and branches preserve source order", () => {
  const index = createTextIndex(chatScenario()),
    all = index.project(
      { level: "blocks", itemId: "chat" },
      { activeLeafId: "m7" },
    );
  assert.equal(
    projectNativeTime(
      index,
      all,
      all,
      "real_time",
      { mode: "timeline" },
      "main",
      format,
    ).events.length,
    0,
  );
  const v = projectNativeTime(
    index,
    all,
    all,
    "created_time",
    { mode: "sequence", order: "source" },
    "main",
    format,
  );
  assert.deepEqual(
    v.events.map((e) => (v.byId.get(e.index) as any).blockId),
    ["m1", "m2", "m5", "m7"],
  );
  assert.equal(v.connections.size, 0);
});
test("main/sub/sentiment are explicit optional source annotations", () => {
  const data = eventsScenario();
  data.items[0].topics = ["公告", "发布"];
  data.items[0].topicStructure = { main: "公告", sub: ["发布"] };
  data.items[0].sentiment = { polarity: "positive", intensity: 0.8 };
  const index = createTextIndex(validateCollection(data)),
    all = index.scope({ level: "items" }),
    opts = { mode: "timeline" as const, groupBy: { field: "topics" as const } };
  const sub = projectNativeTime(
      index,
      all,
      all,
      "real_time",
      opts,
      "sub",
      format,
    ),
    sentiment = projectNativeTime(
      index,
      all,
      all,
      "real_time",
      opts,
      "sentiment",
      format,
    );
  assert.equal(sub.events.length, 1);
  assert.equal(sub.events[0].topic.sub_topic[0], "发布");
  assert.equal(sentiment.events.length, 1);
  assert.equal(sentiment.events[0].topic.sentiment.polarity, "positive");
  data.items[0].topicStructure.sub = ["invented"];
  assert.throws(() => validateCollection(data), /declared topics/);
});

test('source narrative adapter retains heading, hierarchy and sentiment for original encodings', async () => {
  const {collectionFromNarrative}=await import('../src/adapters/collection');
  const source:any={metadata:{title:'Source',publishDate:'2026-01-03'},events:[{index:1,text:'Original text',short_text:'Short',lead_title:'Section',temporal_anchoring:{real_time:['2026-01-01','2026-01-02'],narrative_time:1},entities:[],topic:{main_topic:'Main',sub_topic:['Sub'],sentiment:{polarity:'negative',intensity:.7}}}]};
  const before=JSON.stringify(source),data=collectionFromNarrative(source),index=createTextIndex(data),all=index.scope({level:'items'});
  const view=projectNativeTime(index,all,all,'real_time',{mode:'sequence',order:'source'},'main',format);
  assert.equal(view.events[0].lead_title,'Section');
  assert.deepEqual(data.items[0].topicStructure,{main:'Main',sub:['Sub']});
  assert.deepEqual(view.events[0].topic.sentiment,{polarity:'negative',intensity:.7});
  assert.equal(JSON.stringify(source),before);
});
