import {test} from "node:test";
import assert from "node:assert/strict";
import {collectionFromArticles, collectionFromNarrative, validateCollection} from "../src";
import articles from "./data/articles";
import narrative from "./data/narrative.json";

test("source adapters go directly to TextCollection without mutating input", () => {
  const before = JSON.stringify([articles, narrative]);
  const articleData = collectionFromArticles(articles, {timeField:"published_time", relationKind:"references", directed:true});
  assert.equal(articleData.items.length, articles.nodes.length);
  assert.equal(articleData.items[0].content.blocks[0].parts[0].text, articles.nodes[0].content);
  assert.equal(articleData.relations[0].source, String(articles.links[0].source));
  assert.equal(articleData.relations[0].target, String(articles.links[0].target));
  const data = collectionFromNarrative(narrative);
  assert.equal(data.items.length, narrative.events.length);
  data.items.forEach((item, i) => {
    assert.deepEqual(item.metadata?.source, narrative.events[i]);
    assert.equal(item.metadata?.narrativeOrder, narrative.events[i].temporal_anchoring.narrative_time);
  });
  assert.equal(validateCollection(data), data);
  assert.equal(JSON.stringify([articles, narrative]), before);
});

test("original DAG adapter preserves links without mutating its source", async () => {
  const { createDagData } =
    await import("../src/native/articles/utils/dagUtils");
  const original = JSON.stringify(articles);
  const nodes = createDagData(articles);
  assert.equal(nodes.length, articles.nodes.length);
  for (const node of nodes)
    assert.deepEqual(
      node.parentIds,
      articles.links
        .filter((link) => String(link.target) === node.id)
        .map((link) => String(link.source)),
    );
  assert.equal(JSON.stringify(articles), original);
});
test("original force interaction parameters remain unchanged", async () => {
  const { NODE, FORCE, ZOOM, ANIMATION } =
    await import("../src/native/articles/utils/layoutConstants");
  assert.deepEqual(NODE, { WIDTH: 100, HEIGHT: 50 });
  assert.deepEqual(FORCE, {
    LINK_DISTANCE: 125,
    CHARGE_STRENGTH: -312.5,
    COLLISION_RADIUS: 100,
    LINK_WIDTH: 2.5,
    LINK_STRENGTH: 0.1,
  });
  assert.deepEqual(ZOOM, { MIN: 0.1, MAX: 4, INITIAL: 0.3, MINI_SCALE: 2 });
  assert.deepEqual(ANIMATION, { DURATION: 750, DELAY: 100 });
});

