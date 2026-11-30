import type { ScopeSpec, TextTarget } from "./model";
import { targetKey, type TextIndex } from "./scope";

export type RelationProjection =
  | { edges: "relations"; relationKinds?: readonly string[]; branches?: never }
  | { edges: "parent"; branches?: "all" | "active"; relationKinds?: never }
  | { edges: "citations"; branches?: never; relationKinds?: never };
export type RelationLayout =
  | { layout?: "layered"; direction?: "horizontal" | "vertical" }
  | { layout: "force"; direction?: never };
export interface GraphNode {
  key: string;
  target: TextTarget;
  label: string;
  external: boolean;
}
export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  kind: string;
  directed: boolean;
  provenance: "source" | "derived";
  evidence: readonly string[];
}

/** Explicit projection, then induced visible subgraph. No inferred edges or identity remapping. */
export function projectRelations(
  index: TextIndex,
  spec: ScopeSpec,
  visible: TextTarget[],
  options: RelationProjection,
) {
  if (!["relations", "parent", "citations"].includes(options.edges))
    throw new Error("Invalid edge projection");
  if (options.edges === "relations" && spec.level !== "items")
    throw new Error("relations requires item scope");
  if (options.edges !== "relations" && spec.level !== "blocks")
    throw new Error(`${options.edges} requires block scope`);
  if (
    options.edges === "parent" &&
    spec.level === "blocks" &&
    index.resolve({ kind: "item", itemId: spec.itemId }).item.content
      .structure !== "tree"
  )
    throw new Error("parent requires tree content");
  const nodes: GraphNode[] = [];
  const nodeMap = new Map<string, GraphNode>();
  function add(target: TextTarget, external = false) {
    const key = targetKey(target);
    if (nodeMap.has(key)) return key;
    const { value } = index.resolve(target);
    const label =
      "title" in value
        ? value.title
        : value.parts.map((p) => p.text ?? "").join(" ") || value.id;
    const node = { key, target, label, external };
    nodes.push(node);
    nodeMap.set(key, node);
    return key;
  }
  visible.forEach((t) => add(t));
  const edges: GraphEdge[] = [];
  if (options.edges === "relations") {
    for (const r of index.data.relations) {
      const source = targetKey({ kind: "item", itemId: r.source }),
        target = targetKey({ kind: "item", itemId: r.target });
      if (
        nodeMap.has(source) &&
        nodeMap.has(target) &&
        (!options.relationKinds || options.relationKinds.includes(r.kind))
      )
        edges.push({ ...r, source, target, evidence: r.evidence ?? [] });
    }
  } else if (options.edges === "parent" && spec.level === "blocks") {
    for (const t of visible) {
      const { value } = index.resolve(t);
      if ("parentId" in value && value.parentId) {
        const source = targetKey({
            kind: "block",
            itemId: spec.itemId,
            blockId: value.parentId,
          }),
          target = targetKey(t);
        if (nodeMap.has(source))
          edges.push({
            id: target,
            source,
            target,
            kind: "parent",
            directed: true,
            provenance: "source",
            evidence: [],
          });
      }
    }
  } else if (spec.level === "blocks") {
    const members = new Set(index.scope(spec).map(targetKey));
    for (const c of index.data.citations ?? []) {
      const source = targetKey({
        kind: "block",
        itemId: c.anchor.itemId,
        blockId: c.anchor.blockId,
      });
      const target = targetKey(c.target);
      if (c.anchor.itemId !== spec.itemId || !nodeMap.has(source)) continue;
      // A filtered in-scope destination must not return as an external node.
      if (members.has(target) && !nodeMap.has(target)) continue;
      add(c.target, !members.has(target));
      edges.push({
        id: c.id,
        source,
        target,
        kind: "citation",
        directed: true,
        provenance: "source",
        evidence: [
          `part ${c.anchor.partIndex} [${c.anchor.range.start}, ${c.anchor.range.end})`,
        ],
      });
    }
  }
  return { nodes, edges };
}
