"use client";
import "./register-transitions";
import { revealInViewports } from "./view-viewport";
import React, { useEffect, useMemo, useRef, useState } from "react";
import type { TextTarget } from "../collection/model";
import { targetKey } from "../collection/scope";
import {
  projectRelations,
  type RelationProjection,
  type RelationLayout,
} from "../collection/relation-layout";
import DagLayout from "../native/articles/components/DagLayout";
import ForceLayout from "../native/articles/components/ForceLayout";
import { CoreContext } from "../native/articles/contexts/CoreContext";
import { formatTimeValue, TIME_FIELDS, TIME_LABELS } from "../collection/model";
import { useText, useTextScope } from "./text-context";
export type RelationGraphProps = RelationProjection &
  RelationLayout & {
    detail?: "mark" | "label" | "preview";
    label?: string;
    className?: string;
    followSelection?: boolean;
    onNavigate?: (target: TextTarget) => void;
  };
export function RelationGraph(props: RelationGraphProps) {
  const { index, selection, select, activeLeafByItem, setActiveLeaf } =
    useText();
  const { spec, filter } = useTextScope({ branches: "all" });
  const scroll = useRef<HTMLDivElement>(null);
  const [edgeId, setEdgeId] = useState<string | null>(null);
  let leaf =
    spec.level === "blocks" ? activeLeafByItem[spec.itemId] : undefined;
  if (
    spec.level === "blocks" &&
    index.resolve({ kind: "item", itemId: spec.itemId }).item.content
      .structure === "tree"
  ) {
    leaf ??= index.initialLeaf(spec.itemId);
    if (selection?.kind === "block" && selection.itemId === spec.itemId)
      leaf = index.branchFor(selection, leaf).activeLeafId ?? leaf;
  }
  const pending =
    props.edges === "parent" && props.branches === "active" && !leaf;
  const visible = pending
    ? []
    : index.project(spec, {
        branches: props.edges === "parent" ? (props.branches ?? "all") : "all",
        activeLeafId: leaf,
        filter,
      });
  const graph = projectRelations(index, spec, visible, props);
  let error = "";
  if (props.layout !== "force") {
    const remaining = new Map(graph.nodes.map((n) => [n.key, 0]));
    graph.edges.forEach((e) =>
      remaining.set(e.target, remaining.get(e.target)! + 1),
    );
    const queue = graph.nodes
      .filter((n) => !remaining.get(n.key))
      .map((n) => n.key);
    for (let i = 0; i < queue.length; i++)
      for (const edge of graph.edges) {
        if (edge.source !== queue[i]) continue;
        remaining.set(edge.target, remaining.get(edge.target)! - 1);
        if (!remaining.get(edge.target)) queue.push(edge.target);
      }
    if (queue.length !== graph.nodes.length)
      error = "层次布局不支持环路，请选择 force 布局。";
  }
  // Stable detached data: D3 may mutate simulation records, never the collection or scope.
  const signature = JSON.stringify(graph);
  const nativeData = useMemo(
    () => ({
      nodes: graph.nodes.map((n) => {
        const { value } = index.resolve(n.target);
        const blocks = "content" in value ? value.content.blocks : [value];
        return {
          ...n,
          id: n.key,
          title: n.label,
          content: blocks
            .flatMap((b) => b.parts.map((p) => p.text ?? ""))
            .join("\n"),
          date: TIME_FIELDS.filter((f) => value.times?.[f])
            .map(
              (f) => `${TIME_LABELS[f]}: ${formatTimeValue(value.times?.[f])}`,
            )
            .join(" · "),
          disabled: n.external && !props.onNavigate,
        };
      }),
      links: graph.edges.map((e) => ({ ...e })),
    }),
    [signature, index, !!props.onNavigate],
  );
  const chosen =
    selection && spec.level === "items"
      ? { kind: "item" as const, itemId: selection.itemId }
      : selection;
  const selectedKey = chosen ? targetKey(chosen) : "";
  const activeArticle = useMemo(
    () => nativeData.nodes.find((n) => n.id === selectedKey) ?? null,
    [nativeData, selectedKey],
  );
  const setActiveArticle = (n: (typeof nativeData.nodes)[number]) => {
    if (n.external) {
      props.onNavigate?.(n.target);
      return;
    }
    if (props.edges === "parent" && n.target.kind === "block") {
      const next = index.branchFor(n.target, leaf).activeLeafId;
      if (next) setActiveLeaf(n.target.itemId, next);
    }
    select(n.target);
  };
  const setArticlePositions = useMemo(() => () => {}, []);
  useEffect(() => {
    const pane = scroll.current;
    if (props.followSelection === false || !activeArticle || !pane) return;
    let frame = 0;
    const locate = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const node = Array.from(
          pane.querySelectorAll<HTMLElement>("[data-graph-target]"),
        ).find((n) => n.dataset.graphTarget === selectedKey);
        if (node) revealInViewports(node);
      });
    };
    locate();
    const observer = new ResizeObserver(locate);
    observer.observe(pane);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [activeArticle, props.followSelection, props.layout, selectedKey]);
  const nodeMap = new Map(graph.nodes.map((n) => [n.key, n]));
  const edge = graph.edges.find((e) => e.id === edgeId);
  return (
    <section
      className={`st-relation-graph ${props.className ?? ""}`}
      aria-label={props.label ?? "关系图"}
    >
      <header>
        <h3>{props.label ?? "关系图"}</h3>
        <span>
          {graph.nodes.length} 个节点 · {graph.edges.length} 条关系
        </span>
      </header>
      {error ? (
        <p role="alert">{error}</p>
      ) : pending ? (
        <p>请选择阅读分支。</p>
      ) : !graph.nodes.length ? (
        <p>没有匹配内容。</p>
      ) : (
        <div
          className="st-original st-native-graph"
          data-selected-target={selectedKey}
          ref={scroll}
        >
          <CoreContext.Provider
            value={{ activeArticle, setActiveArticle, setArticlePositions }}
          >
            {props.layout === "force" ? (
              <ForceLayout
                mode={props.detail === "mark" ? "mini" : "default"}
                data={nativeData}
                selectedId={selectedKey}
                onSelect={setActiveArticle}
                followSelection={props.followSelection}
              />
            ) : (
              <DagLayout
                data={nativeData}
                direction={props.direction ?? "horizontal"}
                mode={props.detail === "mark" ? "mini" : "default"}
                clickable
                showTooltip
                followSelection={props.followSelection}
              />
            )}
          </CoreContext.Provider>
        </div>
      )}
      <details className="st-graph-edges">
        <summary>关系详情（{graph.edges.length}）</summary>
        {graph.edges.map((e) => (
          <button
            type="button"
            key={e.id}
            aria-pressed={edgeId === e.id}
            onClick={() => setEdgeId(e.id)}
          >
            {nodeMap.get(e.source)?.label.slice(0, 24)} {e.directed ? "→" : "—"}{" "}
            {nodeMap.get(e.target)?.label.slice(0, 24)} · {e.kind}
          </button>
        ))}
        {edge && (
          <p role="status">
            {edge.kind} · {edge.directed ? "有向" : "无向"} ·{" "}
            {edge.provenance === "source" ? "来源记录" : "显式派生"}
            {edge.evidence.length ? ` · ${edge.evidence.join("；")}` : ""}
          </p>
        )}
      </details>
      {selection && !nodeMap.has(selectedKey) && (
        <p className="st-graph-note">当前选择在此图范围之外或已被筛选隐藏。</p>
      )}
    </section>
  );
}
