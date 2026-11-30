import type {
  CollectionItem,
  ContentBlock,
  ScopeFilter,
  ScopeSpec,
  TextCollection,
  TextTarget,
} from "./model";
import { TIME_FIELDS, validTimestamp } from "./model";
import { validateCollection } from "./validate";

export type ResolvedTarget =
  | {
      target: Extract<TextTarget, { kind: "item" }>;
      item: CollectionItem;
      value: CollectionItem;
    }
  | {
      target: Extract<TextTarget, { kind: "block" }>;
      item: CollectionItem;
      value: ContentBlock;
    };
export const targetKey = (target: TextTarget): string =>
  JSON.stringify(
    target.kind === "item"
      ? ["item", target.itemId]
      : ["block", target.itemId, target.blockId],
  );

/** One validated identity index shared by scopes. Input must be treated as immutable. */
export function createTextIndex(data: TextCollection) {
  validateCollection(data);
  const items = new Map(data.items.map((item) => [item.id, item]));
  const blocks = new Map(
    data.items.map((item) => [
      item.id,
      new Map(item.content.blocks.map((block) => [block.id, block])),
    ]),
  );
  function resolve(target: TextTarget): ResolvedTarget {
    const item = items.get(target.itemId);
    if (!item) throw new Error(`Unknown item: ${target.itemId}`);
    if (target.kind === "item") return { target, item, value: item };
    if (target.kind !== "block") throw new Error("Invalid target kind");
    const block = blocks.get(item.id)!.get(target.blockId);
    if (!block) throw new Error(`Unknown block: ${target.blockId}`);
    return { target, item, value: block };
  }
  function path(itemId: string, leafId: string): TextTarget[] {
    const item = resolve({ kind: "item", itemId }).item;
    if (item.content.structure !== "tree")
      throw new Error("Branch requires tree content");
    let block = resolve({ kind: "block", itemId, blockId: leafId })
      .value as ContentBlock;
    const result: TextTarget[] = [];
    while (block) {
      result.unshift({ kind: "block", itemId, blockId: block.id });
      if (!block.parentId) break;
      block = blocks.get(itemId)!.get(block.parentId)!;
    }
    return result;
  }
  function leaves(itemId: string): string[] {
    const item = resolve({ kind: "item", itemId }).item;
    if (item.content.structure !== "tree")
      throw new Error("Branch requires tree content");
    const parents = new Set(item.content.blocks.map((b) => b.parentId));
    return item.content.blocks
      .filter((b) => !parents.has(b.id))
      .map((b) => b.id);
  }
  function initialLeaf(itemId: string): string | undefined {
    const item = resolve({ kind: "item", itemId }).item;
    const endpoints = leaves(itemId);
    return (
      item.content.activeLeafId ??
      (endpoints.length === 1 ? endpoints[0] : undefined)
    );
  }
  function scope(spec: ScopeSpec): TextTarget[] {
    if (spec.level === "blocks") {
      const item = resolve({ kind: "item", itemId: spec.itemId }).item;
      return item.content.blocks.map((b) => ({
        kind: "block",
        itemId: item.id,
        blockId: b.id,
      }));
    }
    if (spec.level !== "items") throw new Error("Invalid scope level");
    const ids = spec.itemIds;
    ids?.forEach((itemId) => resolve({ kind: "item", itemId }));
    // Scope membership does not redefine source order or duplicate identities.
    return data.items
      .filter((i) => !ids || ids.includes(i.id))
      .map((i) => ({ kind: "item", itemId: i.id }));
  }
  function project(
    spec: ScopeSpec,
    options: {
      branches?: "all" | "active";
      activeLeafId?: string;
      filter?: ScopeFilter;
    } = {},
  ): TextTarget[] {
    let targets = scope(spec);
    if (spec.level === "blocks") {
      const item = items.get(spec.itemId)!;
      if (item.content.structure === "tree" && options.branches !== "all") {
        const leaf = options.activeLeafId ?? initialLeaf(item.id);
        if (!leaf && targets.length) throw new Error("Choose an active branch");
        if (leaf && !leaves(item.id).includes(leaf))
          throw new Error("Active leaf must be a tree endpoint");
        targets = leaf ? path(item.id, leaf) : [];
      }
    }
    const filter = options.filter ?? {};
    const time = filter.time;
    if (
      time &&
      (!TIME_FIELDS.includes(time.field) ||
        !validTimestamp(time.start) ||
        !validTimestamp(time.end) ||
        time.end < time.start)
    )
      throw new Error("Invalid time range");
    const query = filter.query?.trim().toLocaleLowerCase();
    return targets.filter((target) => {
      const { value } = resolve(target);
      const text =
        "content" in value
          ? [
              value.title,
              ...value.content.blocks.flatMap((b) =>
                b.parts.map((p) => p.text ?? ""),
              ),
            ].join(" ")
          : value.parts.map((p) => p.text ?? "").join(" ");
      if (
        query &&
        !`${text} ${(value.topics ?? []).join(" ")}`
          .toLocaleLowerCase()
          .includes(query)
      )
        return false;
      if (filter.topic && !value.topics?.includes(filter.topic)) return false;
      if (filter.entityId && !value.entityIds?.includes(filter.entityId))
        return false;
      if (time) {
        const v = value.times?.[time.field];
        if (!v) return time.includeUnknown !== false;
        const start = v.kind === "point" ? v.at : v.start;
        const end = v.kind === "point" ? v.at : v.end;
        return start <= time.end && end >= time.start;
      }
      return true;
    });
  }
  /** Selection and branch resolution are separate; ambiguity is explicit. */
  function branchFor(
    target: Extract<TextTarget, { kind: "block" }>,
    currentLeaf?: string,
  ) {
    resolve(target);
    const candidates = leaves(target.itemId).filter((leaf) =>
      path(target.itemId, leaf).some((t) => targetKey(t) === targetKey(target)),
    );
    if (currentLeaf && !leaves(target.itemId).includes(currentLeaf))
      throw new Error("Invalid current leaf");
    const activeLeafId =
      currentLeaf && candidates.includes(currentLeaf)
        ? currentLeaf
        : candidates.length === 1
          ? candidates[0]
          : undefined;
    return { activeLeafId, candidates };
  }
  return {
    data,
    resolve,
    scope,
    project,
    path,
    leaves,
    initialLeaf,
    branchFor,
  };
}
export type TextIndex = ReturnType<typeof createTextIndex>;
