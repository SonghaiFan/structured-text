"use client";
import React, { useEffect, useRef, useState } from "react";
import NewsCard from "../native/articles/components/NewsCard";
import MagazineLayout from "../native/articles/components/MagazineLayout";
import FlashCard from "../native/articles/components/FlashCard";
import { CoreContext } from "../native/articles/contexts/CoreContext";
import { readingRecord } from "./bridges/reading";
import { revealInViewports } from "./view-viewport";
import type { Citation, TextTarget } from "../collection/model";
import { targetKey } from "../collection/scope";
import { useText, useTextScope } from "./text-context";
export interface TextCardsProps {
  arrangement?: "grid" | "list" | "paged";
  detail?: "title" | "preview" | "full";
  branches?: "active" | "all";
  followSelection?: boolean;
  label?: string;
  className?: string;
}
export function TextCards({
  arrangement = "grid",
  detail = "preview",
  branches = "active",
  followSelection = true,
  label = "文本卡片",
  className = "",
}: TextCardsProps) {
  const { index, selection, select, activeLeafByItem, setActiveLeaf } =
    useText();
  const { spec, filter } = useTextScope({ branches: "all" });
  const [preview, setPreview] = useState<{
    citation: Citation;
    left: number;
    top: number;
  } | null>(null);
  const previewRef = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  useEffect(() => {
    setPreview(null);
  }, [index, filter, arrangement, detail]);
  useEffect(() => {
    if (!preview) return;
    const close = (e: Event) => {
      if (
        e.type !== "pointerdown" ||
        (!previewRef.current?.contains(e.target as Node) &&
          !trigger.current?.contains(e.target as Node))
      )
        setPreview(null);
    };
    document.addEventListener("pointerdown", close);
    window.addEventListener("resize", close);
    return () => {
      document.removeEventListener("pointerdown", close);
      window.removeEventListener("resize", close);
    };
  }, [preview]);
  const scroll = useRef<HTMLDivElement>(null);
  let leaf: string | undefined,
    pending = false;
  if (
    spec.level === "blocks" &&
    index.resolve({ kind: "item", itemId: spec.itemId }).item.content
      .structure === "tree"
  ) {
    leaf = activeLeafByItem[spec.itemId] ?? index.initialLeaf(spec.itemId);
    if (selection?.kind === "block" && selection.itemId === spec.itemId)
      leaf = index.branchFor(selection, leaf).activeLeafId ?? leaf;
    pending = branches === "active" && !leaf && index.scope(spec).length > 0;
  }
  const targets = pending
    ? []
    : index.project(spec, { branches, activeLeafId: leaf, filter });
  const key = selection
    ? targetKey(
        spec.level === "items"
          ? { kind: "item", itemId: selection.itemId }
          : selection,
      )
    : null;
  const selectedIndex = targets.findIndex((t) => targetKey(t) === key);
  const signature = targets.map(targetKey).join("|");
  useEffect(() => {
    const pane = scroll.current;
    if (!pane || !followSelection || !key) return;
    const locate = () => {
      const node = Array.from(
        pane.querySelectorAll<HTMLElement>("[data-card-target]"),
      ).find((n) => n.dataset.cardTarget === key);
      if (!node) return;
      if (arrangement === "paged") {
        revealInViewports(pane);
        return;
      }
      let parent = node.parentElement;
      while (parent && parent !== pane) {
        if (/auto|scroll/.test(getComputedStyle(parent).overflowY)) {
          const a = node.getBoundingClientRect(),
            b = parent.getBoundingClientRect();
          if (a.top < b.top || a.bottom > b.bottom)
            parent.scrollTop += a.top - b.top - 8;
        }
        parent = parent.parentElement;
      }
      const a = node.getBoundingClientRect(),
        b = pane.getBoundingClientRect();
      if (a.top < b.top || a.bottom > b.bottom)
        pane.scrollTop += a.top - b.top - 8;
      revealInViewports(node);
    };
    locate();
    const observer = new ResizeObserver(locate);
    observer.observe(pane);
    return () => observer.disconnect();
  }, [key, signature, arrangement, detail, followSelection]);
  const choose = (position: number) => {
    const target = targets[position];
    if (!target) return;
    if (
      target.kind === "block" &&
      index.resolve(target).item.content.structure === "tree"
    ) {
      const next = index.branchFor(target, leaf).activeLeafId;
      if (next) setActiveLeaf(target.itemId, next);
    }
    select(target);
  };
  const records = targets.map((target, i) => readingRecord(index, target, i));
  const cardContent = (target: TextTarget) => {
    const { value } = index.resolve(target),
      blocks = "content" in value ? value.content.blocks : [value];
    return blocks.map((block) => (
      <React.Fragment key={block.id}>
        {block.parts.map((part, partIndex) => {
          if (part.text === undefined)
            return <span key={partIndex}>[{part.name ?? part.type}]</span>;
          const anchors = (index.data.citations ?? [])
            .filter(
              (c) =>
                c.anchor.itemId === target.itemId &&
                c.anchor.blockId === block.id &&
                c.anchor.partIndex === partIndex,
            )
            .sort((a, b) => a.anchor.range.start - b.anchor.range.start);
          let cursor = 0;
          const children: React.ReactNode[] = [];
          for (const c of anchors) {
            children.push(part.text.slice(cursor, c.anchor.range.start));
            const show = (button: HTMLButtonElement) => {
              trigger.current = button;
              const r = button.getBoundingClientRect();
              setPreview({
                citation: c,
                left: Math.max(8, Math.min(r.left, innerWidth - 388)),
                top:
                  r.bottom + 248 < innerHeight
                    ? r.bottom + 8
                    : Math.max(8, r.top - 248),
              });
            };
            children.push(
              <button
                key={c.id}
                className="st-reader-citation"
                aria-label={`卡片引用：${index.resolve(c.target).item.title}`}
                aria-expanded={preview?.citation.id === c.id}
                onMouseEnter={(e) => show(e.currentTarget)}
                onFocus={(e) => show(e.currentTarget)}
                onClick={(e) => {
                  e.stopPropagation();
                  show(e.currentTarget);
                }}
              >
                {part.text.slice(c.anchor.range.start, c.anchor.range.end)}
              </button>,
            );
            cursor = c.anchor.range.end;
          }
          children.push(part.text.slice(cursor));
          return (
            <React.Fragment key={partIndex}>
              {children}
              {"\n"}
            </React.Fragment>
          );
        })}
      </React.Fragment>
    ));
  };
  const renderCard = (article: ReturnType<typeof readingRecord>["article"]) => {
    const position = records.findIndex((r) => r.article.id === article.id);
    return (
      <div data-card-target={article.id} data-selected={key === article.id}>
        <NewsCard
          article={{
            ...article,
            content:
              detail === "title" ? "" : cardContent(records[position].target),
          }}
          variant={
            detail === "full" ||
            (arrangement === "paged" && detail === "preview")
              ? "detailed"
              : detail === "title"
                ? "preview"
                : "compact"
          }
          onClick={() => choose(position)}
        />
      </div>
    );
  };
  return (
    <section
      className={`st-cards ${className}`}
      aria-label={label}
      onKeyDown={(e) => {
        if (e.key === "Escape" && preview) {
          e.preventDefault();
          setPreview(null);
          trigger.current?.focus();
          setPreview(null);
        }
      }}
    >
      {pending ? (
        <p>请选择阅读分支，或显示全部分支。</p>
      ) : !targets.length ? (
        <p>没有匹配内容。</p>
      ) : (
        <div
          ref={scroll}
          className="st-original st-native-cards"
          data-native-cards={arrangement === "paged" ? "flash" : "magazine"}
        >
          {arrangement === "paged" ? (
            <CoreContext.Provider value={{ setActiveArticle: () => {} }}>
              <FlashCard
                data={{ nodes: records.map((r) => r.article) }}
                bridge={{
                  selectedId: key,
                  followSelection,
                  onChoose: (
                    article: ReturnType<typeof readingRecord>["article"],
                  ) =>
                    choose(
                      records.findIndex((r) => r.article.id === article.id),
                    ),
                  renderCard,
                }}
              />
            </CoreContext.Provider>
          ) : (
            <MagazineLayout
              data={{ nodes: records.map((r) => r.article) }}
              arrangement={arrangement}
              renderCard={renderCard}
            />
          )}
        </div>
      )}
      {preview && (
        <aside
          ref={previewRef}
          className="st-reader-preview st-original"
          style={{ left: preview.left, top: preview.top }}
          aria-label="卡片引用预览"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            aria-label="关闭卡片引用预览"
            onClick={() => setPreview(null)}
          >
            关闭
          </button>
          <NewsCard
            article={readingRecord(index, preview.citation.target, 0).article}
            variant="compact"
          />
        </aside>
      )}
      {selection && selectedIndex < 0 && (
        <p className="st-cards-note">当前选择在卡片范围之外或已被筛选隐藏。</p>
      )}
    </section>
  );
}
