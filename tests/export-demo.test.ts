import { test } from "node:test";
import assert from "node:assert/strict";
import {
  chatgptExportFixture,
  createExportDemo,
} from "./fixtures/chatgpt-export";
import { itemContent } from "../src/collection/selectors";
test("anonymous export fixture goes through production adapters without losing messages or branches", () => {
  const before = structuredClone(chatgptExportFixture),
    data = createExportDemo(false);
  assert.equal(data.items.length, 5);
  assert.equal(data.items.flatMap((i) => i.content.blocks).length, 22);
  assert.equal(
    data.items
      .flatMap((i) => i.content.blocks)
      .filter((b) => b.role === "assistant").length,
    16,
  );
  const first = data.items[0],
    source = chatgptExportFixture[0];
  assert.deepEqual(first.times.created_time, {
    kind: "point",
    at: source.create_time * 1000,
  });
  assert.equal(first.content.activeLeafId, source.current_node);
  assert.equal(
    first.content.blocks.some((b) => b.id.endsWith("-root")),
    false,
  );
  const leaves = first.content.blocks.filter(
    (b) => !first.content.blocks.some((other) => other.parentId === b.id),
  );
  assert.equal(leaves.length, 2);
  assert.notDeepEqual(
    itemContent(first, leaves[0].id),
    itemContent(first, leaves[1].id),
  );
  assert.ok(data.items.every((i) => i.topics.length === 0));
  assert.deepEqual(data.relations, []);
  assert.ok(createExportDemo().items.every((i) => i.topics.length > 0));
  assert.deepEqual(chatgptExportFixture, before);
});
