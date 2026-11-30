"use client";
import { chatMessage } from "./bridges/reading";
import { ChatReader } from "../chat/ChatReader";
import { readingRecord } from "./bridges/reading";
import { PureTextDisplay } from "../native/narrative/components/features/narrative/pure-text/pure-text-display";
import { CenterControlContext } from "../native/narrative/contexts/center-control-context";
import NewsCard from "../native/articles/components/NewsCard";
import { revealInViewports } from "./view-viewport";
import React, {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type {
  Citation,
  CollectionItem,
  ContentBlock,
  TextTarget,
} from "../collection/model";
import { TIME_FIELDS, TIME_LABELS, formatTimeValue } from "../collection/model";
import { targetKey } from "../collection/scope";
import { useText, useTextScope } from "./text-context";

export interface TextReaderProps {
  presentation?: "document" | "conversation";
  disclosure?: "all" | "selected";
  branch?: "active";
  citations?: { preview: "popover" };
  followSelection?: boolean;
  onNavigate?: (target: TextTarget) => void;
  label?: string;
  className?: string;
}
const same = (a: TextTarget | null, b: TextTarget) =>
  a !== null && targetKey(a) === targetKey(b);
const plain = (blocks: ContentBlock[]) =>
  blocks.flatMap((b) => b.parts.map((p) => p.text ?? "")).join("\n\n");

/** Resolve visible path independently from the full scope. Ambiguity stays visible. */
function ReadingBlocks({
  item,
  allowed,
  render,
}: {
  item: CollectionItem;
  allowed?: Set<string>;
  render: (blocks: ContentBlock[]) => ReactNode;
}) {
  const { index, selection, select, activeLeafByItem, setActiveLeaf } =
    useText();
  const tree = item.content.structure === "tree";
  const current = tree
    ? (activeLeafByItem[item.id] ?? index.initialLeaf(item.id))
    : undefined;
  const relevant =
    tree && selection?.kind === "block" && selection.itemId === item.id;
  const decision = relevant ? index.branchFor(selection, current) : undefined;
  const leaf = decision?.activeLeafId ?? current;
  const ambiguous =
    decision && !decision.activeLeafId ? decision.candidates : undefined;
  useEffect(() => {
    if (decision?.activeLeafId && decision.activeLeafId !== current)
      setActiveLeaf(item.id, decision.activeLeafId);
  }, [decision?.activeLeafId, current, item.id, setActiveLeaf]);
  const blocks = tree
    ? leaf
      ? index
          .path(item.id, leaf)
          .map((t) => index.resolve(t).value as ContentBlock)
      : []
    : item.content.blocks;
  const leaves = tree ? index.leaves(item.id) : [];
  const choose = (next: string) => {
    setActiveLeaf(item.id, next);
    if (
      !selection ||
      !index.path(item.id, next).some((t) => same(selection, t))
    )
      select({ kind: "block", itemId: item.id, blockId: next });
  };
  const shown = blocks.filter((b) => !allowed || allowed.has(b.id));
  return (
    <>
      {tree && leaves.length > 1 && (
        <div className="st-reader-branches">
          <label>
            阅读分支{" "}
            <select
              aria-label={`阅读分支：${item.title}`}
              value={leaf ?? ""}
              onChange={(e) => choose(e.target.value)}
            >
              {!leaf && (
                <option value="" disabled>
                  请选择分支
                </option>
              )}
              {leaves.map((id) => (
                <option key={id} value={id}>
                  {id} ·{" "}
                  {plain([
                    index.resolve({
                      kind: "block",
                      itemId: item.id,
                      blockId: id,
                    }).value as ContentBlock,
                  ]).slice(0, 48)}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}
      {ambiguous && (
        <div className="st-reader-ambiguity" role="status">
          所选消息有多个后续分支，请选择阅读路径。
          {ambiguous.map((id) => (
            <button key={id} onClick={() => choose(id)}>
              选择分支 {id}
            </button>
          ))}
        </div>
      )}
      {!leaf && tree && blocks.length === 0 && (
        <p className="st-reader-empty">
          {leaves.length ? "请选择阅读分支。" : "暂无内容。"}
        </p>
      )}
      {(leaf || !tree) && render(shown)}
      {!!blocks.length && !shown.length && (
        <p className="st-reader-empty">没有匹配内容；筛选未改变阅读分支。</p>
      )}
    </>
  );
}

export function TextReader({
  presentation = "document",
  disclosure = "all",
  citations = { preview: "popover" },
  followSelection = true,
  onNavigate,
  label = "文本阅读器",
  className = "",
}: TextReaderProps) {
  const { index, selection, select, activeLeafByItem } = useText();
  // Always obtain all matching blocks first, so unresolved branches can show a picker.
  const { spec, targets, filter, setFilter } = useTextScope({
    branches: "all",
  });
  const scrollRef = useRef<HTMLDivElement>(null);
  const nodes = useRef(new Map<string, HTMLElement>());
  const [savedPreview, setPreview] = useState<Citation | null>(null);
  const preview =
    savedPreview && index.data.citations?.includes(savedPreview)
      ? savedPreview
      : null;
  const trigger = useRef<HTMLButtonElement | null>(null);
  const previewId = useId();
  const previewRef = useRef<HTMLElement>(null);
  const [previewPosition, setPreviewPosition] = useState({ left: 8, top: 8 });
  const showPreview = (citation: Citation, button: HTMLButtonElement) => {
    trigger.current = button;
    const rect = button.getBoundingClientRect();
    setPreviewPosition({
      left: Math.max(8, Math.min(rect.left, window.innerWidth - 388)),
      top:
        rect.bottom + 248 < window.innerHeight
          ? rect.bottom + 8
          : Math.max(8, rect.top - 248),
    });
    setPreview(citation);
  };
  useEffect(() => {
    if (!preview) return;
    const outside = (event: PointerEvent) => {
      if (
        !previewRef.current?.contains(event.target as Node) &&
        !trigger.current?.contains(event.target as Node)
      )
        setPreview(null);
    };
    const dismiss = () => setPreview(null);
    document.addEventListener("pointerdown", outside);
    window.addEventListener("resize", dismiss);
    const scroller = scrollRef.current;
    scroller?.addEventListener("scroll", dismiss, true);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("resize", dismiss);
      scroller?.removeEventListener("scroll", dismiss, true);
    };
  }, [preview]);
  const restoringFocus = useRef(false);
  const selectedKey = selection ? targetKey(selection) : null;
  const targetSignature = JSON.stringify(targets);
  const branchSignature = JSON.stringify(activeLeafByItem);
  // Runs after child path/disclosure changes; scroll only this reader, never the page.
  useEffect(() => {
    if (!followSelection || !selectedKey) return;
    const container = scrollRef.current,
      node =
        nodes.current.get(selectedKey) ??
        container?.querySelector<HTMLElement>(".st-reader-ambiguity");
    if (!container || !node) return;
    const locate = () => {
      let parent = node.parentElement;
      while (parent && parent !== container) {
        if (/auto|scroll/.test(getComputedStyle(parent).overflowY)) {
          const a = node.getBoundingClientRect(),
            b = parent.getBoundingClientRect();
          if (a.top < b.top || a.bottom > b.bottom)
            parent.scrollTop += a.top - b.top - 16;
        }
        parent = parent.parentElement;
      }
      const rect = node.getBoundingClientRect(),
        bounds = container.getBoundingClientRect();
      if (rect.top < bounds.top || rect.bottom > bounds.bottom)
        container.scrollTo({
          top: container.scrollTop + rect.top - bounds.top - 16,
          behavior: "auto",
        });
      revealInViewports(node);
    };
    locate();
    const observer = new ResizeObserver(locate);
    observer.observe(container);
    return () => observer.disconnect();
  }, [
    selectedKey,
    followSelection,
    targetSignature,
    branchSignature,
    disclosure,
  ]);
  useEffect(() => {
    setPreview(null);
  }, [
    index,
    spec.level,
    spec.level === "blocks" ? spec.itemId : undefined,
    targetSignature,
    branchSignature,
  ]);
  const ref = (target: TextTarget) => (node: HTMLElement | null) => {
    const key = targetKey(target);
    if (node) nodes.current.set(key, node);
    else nodes.current.delete(key);
  };
  const closePreview = (restore = false) => {
    setPreview(null);
    if (restore) {
      restoringFocus.current = true;
      trigger.current?.focus();
      restoringFocus.current = false;
    }
  };
  function highlight(text: string, block: ContentBlock): ReactNode {
    const names = (block.entityIds ?? [])
      .map((id) => index.data.entities.find((e) => e.id === id)!.name)
      .filter(Boolean);
    const terms = (filter.query ?? "")
      .trim()
      .split(/\s+/)
      .filter((t) => t.length >= 2);
    const tokens = [...new Set([...names, ...terms])].sort(
      (a, b) => b.length - a.length,
    );
    if (!tokens.length) return text;
    const escape = (v: string) => v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return text
      .split(
        new RegExp(
          `(${[...names.map((n) => `\\b${escape(n)}\\b`), ...terms.map(escape)].join("|")})`,
          "gi",
        ),
      )
      .map((v, i) =>
        terms.some((t) => t.toLowerCase() === v.toLowerCase()) ? (
          <mark key={i} className="bg-yellow-200 rounded px-0.5">
            {v}
          </mark>
        ) : names.some((n) => n.toLowerCase() === v.toLowerCase()) ? (
          <span key={i} className="font-bold" style={{ color: "#374151" }}>
            {v}
          </span>
        ) : (
          v
        ),
      );
  }
  function renderPart(itemId: string, block: ContentBlock, partIndex: number) {
    const part = block.parts[partIndex];
    if (part.text === undefined)
      return (
        <details key={partIndex}>
          <summary>{part.name ?? part.type}</summary>
          <pre>{JSON.stringify(part.raw ?? null, null, 2)}</pre>
        </details>
      );
    const anchors = citations
      ? (index.data.citations ?? [])
          .filter(
            (c) =>
              c.anchor.itemId === itemId &&
              c.anchor.blockId === block.id &&
              c.anchor.partIndex === partIndex,
          )
          .sort((a, b) => a.anchor.range.start - b.anchor.range.start)
      : [];
    const children: ReactNode[] = [];
    let cursor = 0;
    for (const citation of anchors) {
      children.push(
        highlight(part.text.slice(cursor, citation.anchor.range.start), block),
      );
      const text = part.text.slice(
        citation.anchor.range.start,
        citation.anchor.range.end,
      );
      const source = index.resolve(citation.target);
      children.push(
        <button
          key={citation.id}
          className="st-reader-citation"
          aria-label={`引用 ${text}：${source.item.title}`}
          aria-expanded={preview?.id === citation.id}
          aria-controls={previewId}
          onMouseEnter={(e) => {
            showPreview(citation, e.currentTarget);
          }}
          onFocus={(e) => {
            if (!restoringFocus.current) {
              showPreview(citation, e.currentTarget);
            }
          }}
          onClick={(e) => {
            e.stopPropagation();
            showPreview(citation, e.currentTarget);
          }}
        >
          {text}
        </button>,
      );
      cursor = citation.anchor.range.end;
    }
    children.push(highlight(part.text.slice(cursor), block));
    return (
      <p
        key={partIndex}
        style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
      >
        {children}
      </p>
    );
  }
  const renderBlock = (item: CollectionItem) => (blocks: ContentBlock[]) => {
    if (presentation === "conversation")
      return (
        <div data-native-reader="chat" className="st-native-reader">
          <ChatReader
            messages={blocks.map(chatMessage)}
            selectedId={
              selection?.kind === "block" && selection.itemId === item.id
                ? selection.blockId
                : undefined
            }
            onSelect={(id) =>
              select({ kind: "block", itemId: item.id, blockId: id })
            }
            renderPart={(message, i) =>
              renderPart(
                item.id,
                blocks.find((b) => b.id === message.id)!,
                i,
              )
            }
            targetKeyFor={(id) =>
              targetKey({ kind: "block", itemId: item.id, blockId: id })
            }
            onNode={(id, node) =>
              ref({ kind: "block", itemId: item.id, blockId: id })(node)
            }
          />
        </div>
      );
    const records = blocks.map((block) =>
      readingRecord(
        index,
        { kind: "block", itemId: item.id, blockId: block.id },
        item.content.blocks.indexOf(block),
      ),
    );
    const events = records.map((r) => r.event);
    const chosen =
      records.find((r) => same(selection, r.target))?.event.index ?? null;
    return (
      <div
        className="st-original st-native-reader"
        data-native-reader="pure-text"
      >
        <CenterControlContext.Provider
          value={{
            selectedEventId: chosen,
            setSelectedEventId: (id) => {
              const r = records.find((r) => r.event.index === id);
              select(r?.target ?? null);
            },
          }}
        >
          <PureTextDisplay
            events={events}
            metadata={{
              title: item.title,
              description: "",
              topic: "",
              author: "",
              publishDate:
                item.times.published_time?.kind === "point"
                  ? new Date(item.times.published_time.at).toISOString()
                  : "",
            }}
            bridge={{
              query: filter.query ?? "",
              onQuery: (query) =>
                setFilter({ ...filter, query: query || undefined }),
              targetKey: (event) =>
                targetKey(
                  records.find((r) => r.event.index === event.index)!.target,
                ),
              label: (event) => `选择 ${blocks[events.indexOf(event)].id}`,
              ref: (event, node) =>
                ref(records.find((r) => r.event.index === event.index)!.target)(
                  node,
                ),
              renderContent: (event) => {
                const block = blocks[events.indexOf(event)];
                return (
                  <>
                    {block.parts.map((_, i) => renderPart(item.id, block, i))}
                  </>
                );
              },
            }}
          />
        </CenterControlContext.Provider>
      </div>
    );
  };
  let content: ReactNode;
  if (spec.level === "blocks") {
    const item = index.resolve({ kind: "item", itemId: spec.itemId }).item;
    content = (
      <ReadingBlocks
        item={item}
        allowed={
          new Set(
            targets.flatMap((t) => (t.kind === "block" ? [t.blockId] : [])),
          )
        }
        render={renderBlock(item)}
      />
    );
  } else
    content = targets.map((target) => {
      const item = index.resolve(target).item;
      const expanded = disclosure === "all" || selection?.itemId === item.id;
      return (
        <section
          key={item.id}
          ref={ref(target)}
          data-target={targetKey(target)}
          data-selected={same(selection, target)}
          className="st-reader-item st-original"
        >
          <NewsCard
            article={{
              id: item.id,
              title: item.title,
              time: readingRecord(index, target, 0).article.time,
              content: "",
            }}
            variant="preview"
            onClick={() => select(same(selection, target) ? null : target)}
          />
          {expanded ? (
            <ReadingBlocks item={item} render={renderBlock(item)} />
          ) : (
            <NewsCard
              article={{
                id: item.id,
                title: "",
                time: "",
                content: plain(item.content.blocks.slice(0, 1)).slice(0, 160),
              }}
              variant="compact"
            />
          )}
        </section>
      );
    });
  const source = preview ? index.resolve(preview.target) : null;
  const previewBlocks = source
    ? "content" in source.value
      ? source.value.content.blocks
      : [source.value]
    : [];
  return (
    <section
      className={`st-reader st-reader-${presentation} ${className}`}
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key === "Escape" && preview) {
          e.preventDefault();
          closePreview(true);
        }
      }}
    >
      <div className="st-reader-scroll" ref={scrollRef} tabIndex={0}>
        {targets.length || spec.level === "blocks" ? (
          content
        ) : (
          <p className="st-reader-empty">
            没有匹配内容。调整筛选后可继续阅读。
          </p>
        )}
      </div>
      {preview && source && (
        <aside
          id={previewId}
          ref={previewRef}
          style={previewPosition}
          className="st-reader-preview st-original"
          role="region"
          aria-label="引用预览"
        >
          <header>
            <button
              aria-label="关闭引用预览"
              onClick={() => closePreview(true)}
            >
              关闭
            </button>
          </header>
          <NewsCard
            article={{
              id: targetKey(preview.target),
              title: source.item.title,
              time: readingRecord(index, preview.target, 0).article.time,
              content:
                plain(previewBlocks).slice(0, 1200) || "此来源暂无文本内容。",
            }}
            variant="compact"
          />
          {onNavigate && (
            <button
              onClick={() => {
                onNavigate(preview.target);
                closePreview();
              }}
            >
              打开来源
            </button>
          )}
        </aside>
      )}
    </section>
  );
}
