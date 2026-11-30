"use client";
import "./register-transitions";
import React, { useMemo, useState } from "react";
import { useText, useTextScope } from "./text-context";
import { targetKey } from "../collection/scope";
import { readingRecord } from "./bridges/reading";
import {
  projectRelations,
  type RelationProjection,
} from "../collection/relation-layout";
import { CoreContext } from "../native/articles/contexts/CoreContext";
import References from "../native/articles/components/ReferenceSummaryLayout";
import MapReferences from "../native/articles/components/MapReferenceSummaryLayout";
import MapCards from "../native/articles/components/MapMagazineLayout";
import Navigation from "../native/articles/components/NavMapLayout";
import type { TextTarget } from "../collection/model";
export type TextExplorerProps = RelationProjection & {
  mode: "references" | "map-references" | "map-cards" | "navigation";
  onNavigate?: (target: TextTarget) => void;
  height?: number;
  label?: string;
};
export function TextExplorer(props: TextExplorerProps) {
  const { index, selection, select, activeLeafByItem } = useText(),
    { spec, filter } = useTextScope({ branches: "all" });
  const leaf =
    spec.level === "blocks" &&
    index.resolve({ kind: "item", itemId: spec.itemId }).item.content
      .structure === "tree"
      ? (activeLeafByItem[spec.itemId] ?? index.initialLeaf(spec.itemId))
      : undefined;
  const visible = index.project(spec, {
    filter,
    branches: props.edges === "parent" ? (props.branches ?? "all") : undefined,
    activeLeafId: leaf,
  });
  const graph = projectRelations(index, spec, visible, props),
    signature = JSON.stringify(graph);
  const data = useMemo(
    () => ({
      nodes: graph.nodes.map((n, i) => ({
        ...readingRecord(index, n.target, i).article,
        target: n.target,
        external: n.external,
      })),
      links: graph.edges.map((e) => ({ ...e })),
    }),
    [index, signature],
  );
  const [articlePositions, setArticlePositions] = useState(new Map());
  const selected = selection
    ? targetKey(
        spec.level === "items"
          ? { kind: "item", itemId: selection.itemId }
          : selection,
      )
    : "";
  const active =
    data.nodes.find((n) => n.id === selected) ??
    (props.mode === "navigation" ? data.nodes[0] : null);
  const choose = (id: string) => {
    const n = data.nodes.find((n) => n.id === id);
    if (!n) return;
    select(n.target);
    if (n.external) props.onNavigate?.(n.target);
  };
  const segments: { text: string; ref?: string }[] = [];
  const ids = new Set<string>();
  const labels: Record<string, string> = {};
  for (const t of visible) {
    const { value } = index.resolve(t);
    const blocks = "content" in value ? value.content.blocks : [value];
    for (const b of blocks)
      b.parts.forEach((part, partIndex) => {
        if (part.text === undefined) return;
        let cursor = 0;
        const refs = (index.data.citations ?? [])
          .filter(
            (c) =>
              c.anchor.itemId === t.itemId &&
              c.anchor.blockId === b.id &&
              c.anchor.partIndex === partIndex,
          )
          .sort((a, b) => a.anchor.range.start - b.anchor.range.start);
        for (const c of refs) {
          const id = targetKey(c.target);
          if (!data.nodes.some((n) => n.id === id)) continue;
          segments.push({
            text: part.text!.slice(cursor, c.anchor.range.start),
          });
          const text = part.text!.slice(
            c.anchor.range.start,
            c.anchor.range.end,
          );
          segments.push({ text, ref: id });
          ids.add(id);
          labels[id] = text.replace(/^\[|\]$/g, "");
          cursor = c.anchor.range.end;
        }
        segments.push({ text: part.text.slice(cursor) + "\n\n" });
      });
  }
  const references =
    props.edges === "citations"
      ? data.nodes.filter((n) => ids.has(n.id))
      : data.nodes;
  data.nodes.forEach((n, i) => {
    labels[n.id] ??= String(i + 1);
  });
  const bridge = {
    segments,
    references,
    labels,
    onChoose: choose,
    selectionKey: selected,
  };
  return (
    <section
      className="st-original st-native-explorer"
      aria-label={props.label ?? "原组合视图"}
      data-explorer-mode={props.mode}
      style={{ height: props.height ?? 600, position: "relative" }}
    >
      <CoreContext.Provider
        value={{
          activeArticle: active,
          setActiveArticle: (n: (typeof data.nodes)[number]) =>
            n && choose(n.id),
          articlePositions,
          setArticlePositions,
        }}
      >
        {!data.nodes.length ? (
          <p>没有匹配内容。</p>
        ) : props.mode === "references" ? (
          <References data={data} bridge={bridge} />
        ) : props.mode === "map-references" ? (
          <MapReferences data={data} bridge={bridge} />
        ) : props.mode === "map-cards" ? (
          <MapCards data={data} bridge={bridge} />
        ) : (
          <Navigation data={data} bridge={bridge} />
        )}
      </CoreContext.Provider>
    </section>
  );
}
