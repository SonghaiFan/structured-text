import { test } from "node:test";
import assert from "node:assert/strict";
import { createDemoCollection } from "./fixtures/collections";
import { createDemoHistory } from "./fixtures/chat-history";
import {
  collectionFromChat,
  collectionFromArticles,
  collectionFromDataset,
} from "../src/adapters/collection";
import {
  itemContent,
  selectItems,
  sharedTopicRelations,
} from "../src/collection/selectors";
import { geometryTime } from "../src/collection/model";
import { validateCollection } from "../src/collection/validate";
import { parseFlexibleDate } from "../src/native/narrative/components/features/narrative/shared/visualization-utils";

test("adapters preserve thread identity, branching and source objects", () => {
  const history = createDemoHistory(),
    before = structuredClone(history);
  const data = collectionFromChat(history);
  assert.equal(data.items.length, 14);
  assert.equal(data.items[0].content.blocks.length, 5);
  assert.equal(itemContent(data.items[0]).length, 4);
  assert.equal(
    itemContent(data.items[0], data.items[0].content.blocks.at(-1)!.id).length,
    2,
  );
  assert.equal(data.items[0].times.created_time?.kind, "point");
  assert.equal(data.items[0].times.real_time, undefined);
  data.items[0].content.blocks[0].parts[0].text = "changed";
  assert.deepEqual(history, before);
});
test("publication, occurrence and record clocks stay distinct including intervals and unknowns", () => {
  const data = createDemoCollection("mixed");
  validateCollection(data);
  const news = data.items.find((i) => i.id === "news:workshop")!;
  assert.deepEqual(news.times.real_time, {
    kind: "interval",
    start: Date.parse("2026-10-12T09:00:00Z"),
    end: Date.parse("2026-10-13T17:00:00Z"),
  });
  assert.deepEqual(news.times.published_time, {
    kind: "point",
    at: Date.parse("2026-10-15T10:00:00Z"),
  });
  assert.deepEqual(geometryTime(news.times.real_time), [
    "2026-10-12T09:00:00.000Z",
    "2026-10-13T17:00:00.000Z",
  ]);
  const sorted = selectItems(data, "", "", "real_time");
  assert.equal(sorted[0].id, "news:workshop");
  assert.equal(geometryTime(data.items[0].times.real_time), null); // No fallback to thread creation/update.
  assert.equal(
    data.items.find((i) => i.id === "news:followup")!.times.real_time,
    null,
  );
  assert.deepEqual(
    new Set(sorted.map((i) => i.id)),
    new Set(data.items.map((i) => i.id)),
  );
  const range = geometryTime(news.times.real_time) as [string, string];
  assert.deepEqual(
    range.map((date, i) => parseFlexibleDate(date, i === 1)?.getTime()),
    [Date.parse("2026-10-12T09:00:00Z"), Date.parse("2026-10-13T17:00:00Z")],
  );
});
test("source directed relations coexist with undirected evidence-based topic links", () => {
  const data = createDemoCollection("mixed"),
    before = structuredClone(data);
  const derived = sharedTopicRelations(data.items);
  assert.equal(
    data.relations.find((r) => r.kind === "references")?.directed,
    true,
  );
  assert.ok(derived.length);
  assert.ok(
    derived.every(
      (r) => !r.directed && r.provenance === "derived" && r.evidence!.length,
    ),
  );
  assert.equal(new Set(derived.map((r) => r.id)).size, derived.length);
  assert.deepEqual(data, before);
});
test("legacy adapters require explicit semantics, preserve edges and do not infer article dates", () => {
  const data = collectionFromArticles(
    {
      nodes: [
        { id: 1, title: "A", content: "Text", time: "2026-10-01T00:00:00Z" },
        { id: 2, title: "B", content: "More" },
      ],
      links: [{ source: 2, target: 1 }],
    },
    { timeField: "published_time", relationKind: "references", directed: true },
  );
  assert.equal(data.items[0].times.real_time, undefined);
  assert.equal(data.relations[0].kind, "references");
  const grouped = collectionFromDataset(
    {
      version: 1,
      documents: [{ id: "doc", title: "Article" }],
      blocks: [
        {
          id: "b",
          documentId: "doc",
          text: "Event",
          order: 1,
          time: "2026-10-01T00:00:00Z",
        },
      ],
      entities: [],
      links: [],
    },
    {
      unit: "article",
      timeField: "real_time",
      relationKind: "related",
      directed: false,
    },
  );
  assert.equal(grouped.items[0].times.real_time, null);
  assert.equal(
    grouped.items[0].content.blocks[0].times?.real_time?.kind,
    "point",
  );
});
test("collection validation rejects collisions, dangling references, cycles and reversed intervals", () => {
  const data = createDemoCollection("chat");
  assert.throws(
    () =>
      validateCollection({ ...data, items: [data.items[0], data.items[0]] }),
    /duplicate/,
  );
  const broken = structuredClone(data);
  broken.items[0].times.real_time = { kind: "interval", start: 10, end: 1 };
  assert.throws(() => validateCollection(broken), /Invalid real_time/);
  const cyclic = structuredClone(data);
  cyclic.items[0].content.blocks[0].parentId =
    cyclic.items[0].content.blocks[0].id;
  assert.throws(() => validateCollection(cyclic), /Cyclic/);
  assert.throws(
    () =>
      validateCollection({
        ...data,
        relations: [
          {
            id: "r",
            source: data.items[0].id,
            target: "missing",
            kind: "reference",
            directed: true,
            provenance: "source",
          },
        ],
      }),
    /endpoint/,
  );
});
