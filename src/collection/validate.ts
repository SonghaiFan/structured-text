import {
  TIME_FIELDS,
  validTimestamp,
  type ItemTimes,
  type TextAnnotations,
  type TextCollection,
} from "./model";
export function validateCollection(data: TextCollection): TextCollection {
  if (data.version !== 1) throw new Error("Unsupported collection version");
  function unique(ids: string[], label: string) {
    if (ids.some((id) => !id) || new Set(ids).size !== ids.length)
      throw new Error(`Invalid or duplicate ${label} ID`);
  }
  function times(values: ItemTimes) {
    for (const field of TIME_FIELDS) {
      const time = values[field];
      if (time == null) continue;
      if (
        time.kind === "point"
          ? !validTimestamp(time.at)
          : time.kind !== "interval" ||
            !validTimestamp(time.start) ||
            !validTimestamp(time.end) ||
            time.end < time.start
      )
        throw new Error(`Invalid ${field}`);
    }
  }
  function annotations(value: TextAnnotations & { topics?: string[] }) {
    if (value.heading !== undefined && typeof value.heading !== "string")
      throw new Error("Invalid heading annotation");
    if (
      value.topicStructure &&
      (!value.topicStructure.main ||
        !Array.isArray(value.topicStructure.sub) ||
        [value.topicStructure.main, ...value.topicStructure.sub].some(
          (t) => typeof t !== "string" || !value.topics?.includes(t),
        ))
    )
      throw new Error("Topic structure must reference declared topics");
    if (
      value.sentiment &&
      (!["positive", "negative", "neutral"].includes(
        value.sentiment.polarity,
      ) ||
        !Number.isFinite(value.sentiment.intensity))
    )
      throw new Error("Invalid sentiment annotation");
  }
  unique(
    data.items.map((i) => i.id),
    "item",
  );
  unique(
    data.entities.map((e) => e.id),
    "entity",
  );
  unique(
    data.relations.map((r) => r.id),
    "relation",
  );
  const items = new Set(data.items.map((i) => i.id)),
    entities = new Set(data.entities.map((e) => e.id));
  for (const item of data.items) {
    if (!["article", "thread", "event"].includes(item.kind))
      throw new Error("Invalid item kind");
    if (!["sequence", "tree"].includes(item.content.structure))
      throw new Error("Invalid content structure");
    times(item.times);
    annotations(item);
    if (item.entityIds.some((id) => !entities.has(id)))
      throw new Error("Unknown entity");
    unique(
      item.content.blocks.map((b) => b.id),
      "content block",
    );
    const blocks = new Map(item.content.blocks.map((b) => [b.id, b]));
    if (
      item.content.activeLeafId !== undefined &&
      !blocks.has(item.content.activeLeafId)
    )
      throw new Error("Unknown active leaf");
    if (
      item.content.activeLeafId !== undefined &&
      (item.content.structure !== "tree" ||
        item.content.blocks.some(
          (b) => b.parentId === item.content.activeLeafId,
        ))
    )
      throw new Error("Active leaf must be a tree endpoint");
    for (const block of blocks.values()) {
      if (block.entityIds?.some((id) => !entities.has(id)))
        throw new Error("Unknown block entity");
      if (item.content.structure === "sequence" && block.parentId !== undefined)
        throw new Error("Sequence cannot contain parent links");
      times(block.times ?? {});
      annotations(block);
      let current: typeof block | undefined = block;
      const seen = new Set<string>();
      while (current) {
        if (seen.has(current.id)) throw new Error("Cyclic content");
        seen.add(current.id);
        if (current.parentId !== undefined && !blocks.has(current.parentId))
          throw new Error("Unknown parent");
        current = current.parentId ? blocks.get(current.parentId) : undefined;
      }
    }
  }
  for (const relation of data.relations)
    if (!items.has(relation.source) || !items.has(relation.target))
      throw new Error("Unknown relation endpoint");
  unique(
    (data.citations ?? []).map((c) => c.id),
    "citation",
  );
  for (const citation of data.citations ?? []) {
    const { anchor, target } = citation;
    const owner = data.items.find((i) => i.id === anchor.itemId);
    const block = owner?.content.blocks.find((b) => b.id === anchor.blockId);
    const text = block?.parts[anchor.partIndex]?.text;
    const { start, end } = anchor.range;
    if (
      !Number.isInteger(anchor.partIndex) ||
      anchor.partIndex < 0 ||
      typeof text !== "string" ||
      !Number.isInteger(start) ||
      !Number.isInteger(end) ||
      start < 0 ||
      end <= start ||
      end > text.length
    )
      throw new Error("Invalid citation anchor");
    const targetItem = data.items.find((i) => i.id === target.itemId);
    if (
      !targetItem ||
      (target.kind !== "item" && target.kind !== "block") ||
      (target.kind === "block" &&
        !targetItem.content.blocks.some((b) => b.id === target.blockId))
    )
      throw new Error("Unknown citation target");
  }
  const ranges = new Map<string, { start: number; end: number }[]>();
  for (const { anchor } of data.citations ?? []) {
    const key = JSON.stringify([
      anchor.itemId,
      anchor.blockId,
      anchor.partIndex,
    ]);
    const entries = ranges.get(key) ?? [];
    if (
      entries.some(
        (r) => anchor.range.start < r.end && anchor.range.end > r.start,
      )
    )
      throw new Error("Overlapping citation anchors");
    entries.push(anchor.range);
    ranges.set(key, entries);
  }
  return data;
}
