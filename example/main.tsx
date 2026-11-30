import React, { useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { Brand } from "./components/Brand";
import {
  TextProvider,
  TextScope,
  TextReader,
  TimePlot,
  RelationGraph,
  TextCards,
  TextExplorer,
  TextConversation,
  TextCollectionView,
  TextWorkbench,
  OccurrenceTracks,
  useText,
  useTextScope,
} from "../src/react";
import { targetKey, type TextTarget } from "../src";
import {
  articleScenario,
  chatScenario,
  eventsScenario,
} from "./fixtures/reader-scenarios";
import "../src/styles/reader.css";
import "../src/styles/time-plot.css";
import "../src/styles/native.css";
import "../src/styles/chat-components.css";
import "../src/styles/chat-history.css";
import "../src/styles/relation-graph.css";
import "../src/styles/composition.css";
import "../src/styles/occurrence-tracks.css";
import "../src/styles/workbench.css";
import "./reader-demo.css";

type Scene = "article" | "chat" | "events";
function SelectionStatus() {
  const { selection, select } = useText();
  return (
    <div className="selection-status">
      <span>当前选择</span>
      <output aria-label="当前选择">
        {selection
          ? `${selection.itemId}${selection.kind === "block" ? ` / ${selection.blockId}` : ""}`
          : "未选择"}
      </output>
      <button onClick={() => select(null)}>清除选择</button>
    </div>
  );
}
function ScopeControls({ scene }: { scene: Scene }) {
  const { filter, setFilter, spec } = useTextScope({ branches: "all" });
  const { index } = useText();
  const topics = [
    ...new Set(
      index.scope(spec).flatMap((t) => index.resolve(t).value.topics ?? []),
    ),
  ];
  return (
    <div className="scope-controls">
      <label>
        搜索内容
        <input
          aria-label="搜索内容"
          value={filter.query ?? ""}
          onChange={(e) => setFilter({ ...filter, query: e.target.value })}
          placeholder="筛选原文与导航"
        />
      </label>
      <label>
        主题
        <select
          aria-label="筛选主题"
          value={filter.topic ?? ""}
          onChange={(e) => setFilter({ ...filter, topic: e.target.value })}
        >
          <option value="">所有主题</option>
          {topics.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <label>
        实体
        <select
          aria-label="筛选实体"
          value={filter.entityId ?? ""}
          onChange={(e) =>
            setFilter({ ...filter, entityId: e.target.value || undefined })
          }
        >
          <option value="">所有实体</option>
          {index.data.entities.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
            </option>
          ))}
        </select>
      </label>
      {scene === "events" && (
        <>
          <label>
            时间范围
            <select
              aria-label="时间范围"
              value={
                !filter.time
                  ? "all"
                  : filter.time.field === "real_time" &&
                      filter.time.start ===
                        Date.parse("2026-06-03T11:00:00+10:00") &&
                      filter.time.end ===
                        Date.parse("2026-06-03T13:00:00+10:00")
                    ? "overlap"
                    : "custom"
              }
              onChange={(e) =>
                setFilter({
                  ...filter,
                  time:
                    e.target.value === "all"
                      ? undefined
                      : {
                          field: "real_time",
                          start: Date.parse("2026-06-03T11:00:00+10:00"),
                          end: Date.parse("2026-06-03T13:00:00+10:00"),
                          includeUnknown: filter.time?.includeUnknown ?? true,
                        },
                })
              }
            >
              <option value="all">全部时间</option>
              <option value="custom" disabled>
                自定义时间范围
              </option>
              <option value="overlap">11:00–13:00（区间相交）</option>
            </select>
          </label>
          <label className="checkbox">
            <input
              type="checkbox"
              checked={filter.time?.includeUnknown !== false}
              disabled={!filter.time}
              onChange={(e) =>
                setFilter({
                  ...filter,
                  time: filter.time
                    ? { ...filter.time, includeUnknown: e.target.checked }
                    : undefined,
                })
              }
            />
            保留未知时间
          </label>
        </>
      )}
    </div>
  );
}
function Navigator({ scene }: { scene: Scene }) {
  const { targets } = useTextScope({ branches: "all" });
  const { index, selection, select, activeLeafByItem } = useText();
  const leaf =
    scene === "chat"
      ? (activeLeafByItem.chat ?? index.initialLeaf("chat"))
      : undefined;
  const path = leaf
    ? new Set(index.path("chat", leaf).map(targetKey))
    : new Set<string>();
  return (
    <aside className={`navigator navigator-${scene}`} aria-label="联动导航">
      <header>
        <h2>
          {scene === "article"
            ? "文章段落"
            : scene === "chat"
              ? "全部回复分支"
              : "事件时间线"}
        </h2>
        <p>
          {scene === "article"
            ? "选择段落，右侧定位原文。"
            : scene === "chat"
              ? "选择回复，探索不同阅读路径。"
              : "选择事件，查看完整记录。"}
        </p>
      </header>
      {scene === "chat" && (
        <p className="branch-status" aria-label="当前分支">
          当前分支：{leaf ?? "待选择"}
        </p>
      )}
      <div className="navigator-list">
        {targets.map((t) => {
          const { item, value } = index.resolve(t);
          const block = "parts" in value ? value : null;
          const text =
            block?.parts.map((p) => p.text ?? "").join("") ?? item.title;
          const time = value.times?.real_time;
          const depth =
            scene === "chat" && t.kind === "block"
              ? index.path(t.itemId, t.blockId).length - 1
              : 0;
          return (
            <button
              key={targetKey(t)}
              data-nav={t.kind === "block" ? t.blockId : t.itemId}
              aria-pressed={
                !!selection && targetKey(selection) === targetKey(t)
              }
              onClick={() => select(t)}
              style={{ marginLeft: depth * 14 }}
            >
              <small>
                {t.kind === "block"
                  ? t.blockId
                  : !time
                    ? "未知时间"
                    : time.kind === "interval"
                      ? "持续事件"
                      : "时间点"}
                {path.has(targetKey(t)) ? " · 当前路径" : ""}
              </small>
              <span>{text}</span>
            </button>
          );
        })}
        {!targets.length && <p>没有匹配内容。</p>}
      </div>
    </aside>
  );
}
function TimeViews({ scene }: { scene: Scene }) {
  const [view, setView] = useState<"timeline" | "topics" | "sequence">(
    scene === "article" ? "sequence" : "timeline",
  );
  const [clock, setClock] = useState<
    "real_time" | "created_time" | "published_time"
  >(scene === "chat" ? "created_time" : "real_time");
  return (
    <div className="time-demo">
      <div className="time-demo-controls">
        <label>
          图形模式
          <select
            aria-label="图形模式"
            value={view}
            onChange={(e) => setView(e.target.value as typeof view)}
          >
            <option value="timeline">普通时间线</option>
            <option value="topics">主题分组</option>
            <option value="sequence">叙事顺序—时间</option>
          </select>
        </label>
        <label>
          时间字段
          <select
            aria-label="时间字段"
            value={clock}
            onChange={(e) => setClock(e.target.value as typeof clock)}
          >
            <option value="real_time">发生时间</option>
            <option value="created_time">创建时间</option>
            <option value="published_time">发布时间</option>
          </select>
        </label>
      </div>
      {view === "sequence" ? (
        <TimePlot
          mode="sequence"
          order="source"
          connect="sequence"
          timeField={clock}
          timeZone="Australia/Melbourne"
        />
      ) : (
        <TimePlot
          mode="timeline"
          groupBy={view === "topics" ? { field: "topics" } : undefined}
          timeField={clock}
          timeZone="Australia/Melbourne"
        />
      )}
    </div>
  );
}
function GraphViews({
  scene,
  onNavigate,
}: {
  scene: Scene;
  onNavigate: (target: TextTarget) => void;
}) {
  const [layout, setLayout] = useState<"layered" | "force">("layered");
  const [branches, setBranches] = useState<"all" | "active">("all");
  return (
    <div className="relation-demo">
      <label>
        关系布局
        <select
          aria-label="关系布局"
          value={layout}
          onChange={(e) => setLayout(e.target.value as typeof layout)}
        >
          <option value="layered">层次布局</option>
          <option value="force">力导向布局</option>
        </select>
      </label>
      {scene === "chat" && (
        <label>
          分支范围
          <select
            aria-label="图中分支范围"
            value={branches}
            onChange={(e) => setBranches(e.target.value as typeof branches)}
          >
            <option value="all">全部分支</option>
            <option value="active">当前分支</option>
          </select>
        </label>
      )}
      {scene === "article" ? (
        <RelationGraph
          edges="citations"
          layout={layout}
          detail="preview"
          onNavigate={onNavigate}
        />
      ) : scene === "chat" ? (
        <RelationGraph
          edges="parent"
          branches={branches}
          layout={layout}
          detail="preview"
        />
      ) : (
        <RelationGraph edges="relations" layout={layout} detail="label" />
      )}
    </div>
  );
}
function OccurrenceViews({ scene }: { scene: Scene }) {
  const [category, setCategory] = useState<"entities" | "topics">("entities");
  const [axis, setAxis] = useState<"order" | "time">("order");
  return (
    <div>
      <div className="occurrence-demo-controls">
        <label>
          轨道类别
          <select
            aria-label="轨道类别"
            value={category}
            onChange={(e) => setCategory(e.target.value as typeof category)}
          >
            <option value="entities">实体</option>
            <option value="topics">主题</option>
          </select>
        </label>
        <label>
          分布纵轴
          <select
            aria-label="分布纵轴"
            value={axis}
            onChange={(e) => setAxis(e.target.value as typeof axis)}
          >
            <option value="order">文本顺序</option>
            <option value="time">时间</option>
          </select>
        </label>
      </div>
      {axis === "time" ? (
        <OccurrenceTracks
          category={{ field: category }}
          axis="time"
          timeField={scene === "chat" ? "created_time" : "real_time"}
          timeZone="Australia/Melbourne"
        />
      ) : (
        <OccurrenceTracks category={{ field: category }} order="source" />
      )}
    </div>
  );
}
function RestoredViews({ scene }: { scene: Scene }) {
  const [mode, setMode] = useState<
    | "references"
    | "map-references"
    | "map-cards"
    | "navigation"
    | "collection"
    | "conversation"
  >("map-cards");
  const { filter, setFilter } = useTextScope();
  return (
    <details className="workbench-supplement">
      <summary>原组合视图</summary>
      <label>
        呈现方式{" "}
        <select
          aria-label="原组合视图模式"
          value={mode}
          onChange={(e) => setMode(e.target.value as typeof mode)}
        >
          <option value="references">引用列表</option>
          <option value="map-references">引用列表与缩略图</option>
          <option value="map-cards">杂志卡片与缩略图</option>
          <option value="navigation">邻接导航</option>
          <option value="collection">集合矩阵</option>
          {scene === "chat" && <option value="conversation">对话四面板</option>}
        </select>
      </label>
      {mode === "conversation" ? (
        <TextConversation />
      ) : mode === "collection" ? (
        <TextScope level="items" filter={filter} onFilterChange={setFilter}>
          <TextCollectionView
            timeField={scene === "chat" ? "created_time" : "real_time"}
          />
        </TextScope>
      ) : (
        <TextExplorer
          mode={mode}
          {...(scene === "article"
            ? { edges: "citations" }
            : scene === "chat"
              ? { edges: "parent", branches: "all" }
              : { edges: "relations" })}
        />
      )}
    </details>
  );
}
function Workspace({ scene }: { scene: Scene }) {
  const { selection, select } = useText();
  const [source, setSource] = useState<{
    target: TextTarget;
    previous: TextTarget | null;
  } | null>(null);
  const [direction, setDirection] = useState<
    "auto" | "horizontal" | "vertical"
  >("auto");
  const [arrangement, setArrangement] = useState<"grid" | "list" | "paged">(
    "grid",
  );
  const [detail, setDetail] = useState<"title" | "preview" | "full">("preview");
  const sourcePanel = useRef<HTMLElement>(null);
  const readingPane = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (source) {
      sourcePanel.current?.scrollIntoView({ block: "nearest" });
      sourcePanel.current?.focus({ preventScroll: true });
    }
  }, [source]);
  const content = (
    <>
      <ScopeControls scene={scene} />
      <div className="composition-controls" aria-label="组合布局设置">
        <label>
          工作台方向
          <select
            aria-label="工作台方向"
            value={direction}
            onChange={(e) => setDirection(e.target.value as typeof direction)}
          >
            <option value="auto">自动</option>
            <option value="horizontal">左右</option>
            <option value="vertical">上下</option>
          </select>
        </label>
        <label>
          卡片排列
          <select
            aria-label="卡片排列"
            value={arrangement}
            onChange={(e) =>
              setArrangement(e.target.value as typeof arrangement)
            }
          >
            <option value="grid">网格</option>
            <option value="list">列表</option>
            <option value="paged">逐项</option>
          </select>
        </label>
        <label>
          卡片内容
          <select
            aria-label="卡片内容"
            value={detail}
            onChange={(e) => setDetail(e.target.value as typeof detail)}
          >
            <option value="title">标题</option>
            <option value="preview">摘要</option>
            <option value="full">全文</option>
          </select>
        </label>
      </div>
      <TextWorkbench
        direction={direction === "auto" ? undefined : direction}
        height={900}
        reader={
          <div className="reading-pane" ref={readingPane} tabIndex={-1}>
            <h2>
              {scene === "article"
                ? "原文与引用"
                : scene === "chat"
                  ? "当前阅读路径"
                  : "事件详情"}
            </h2>
            <TextReader
              label="主阅读器"
              presentation={scene === "chat" ? "conversation" : "document"}
              disclosure={scene === "events" ? "selected" : "all"}
              onNavigate={(target) => {
                setSource({ target, previous: selection });
                select(target);
              }}
            />
          </div>
        }
        views={[
          {
            id: "relations",
            title: "关系",
            content: (
              <GraphViews
                scene={scene}
                onNavigate={(target) => {
                  setSource({ target, previous: selection });
                  select(target);
                }}
              />
            ),
          },
          { id: "time", title: "时间", content: <TimeViews scene={scene} /> },
          {
            id: "occurrences",
            title: "分布",
            content: <OccurrenceViews scene={scene} />,
          },
        ]}
      />
      <RestoredViews scene={scene} />
      <details className="workbench-supplement">
        <summary>卡片与源顺序导航</summary>
        <TextCards
          arrangement={arrangement}
          detail={detail}
          branches="active"
        />
        {scene !== "events" && (
          <details className="source-navigation">
            <summary>{scene === "chat" ? "全部回复分支" : "段落导航"}</summary>
            <Navigator scene={scene} />
          </details>
        )}
      </details>
    </>
  );
  return (
    <>
      <SelectionStatus />
      {scene === "events" ? (
        <TextScope level="items">{content}</TextScope>
      ) : (
        <TextScope
          level="blocks"
          itemId={scene === "article" ? "article" : "chat"}
        >
          {content}
        </TextScope>
      )}
      {source && (
        <section
          className="source-panel"
          aria-label="来源阅读区域"
          ref={sourcePanel}
          tabIndex={-1}
        >
          <header>
            <h2>来源原文</h2>
            <button
              onClick={() => {
                select(source.previous);
                setSource(null);
                readingPane.current?.scrollIntoView({ block: "nearest" });
                readingPane.current?.focus({ preventScroll: true });
              }}
            >
              返回原文
            </button>
          </header>
          <TextScope level="blocks" itemId={source.target.itemId}>
            <TextReader label="来源阅读器" />
          </TextScope>
        </section>
      )}
    </>
  );
}
function App() {
  const [scene, setScene] = useState<Scene>("article");
  const data = useMemo(
    () =>
      scene === "article"
        ? articleScenario()
        : scene === "chat"
          ? chatScenario()
          : eventsScenario(),
    [scene],
  );
  return (
    <main>
      <header className="page-header">
        <Brand context="READING LAB" />
        <h1>从结构回到原文</h1>
          <a href="./gallery.html">组件展示与 API ↗</a>
        <p>在文章、对话和事件之间，保留每一条内容的上下文。</p>
      </header>
      <nav aria-label="示例场景">
        {(
          [
            ["article", "01 带引用的文章"],
            ["chat", "02 有分支的聊天"],
            ["events", "03 事件时间线"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            aria-pressed={scene === id}
            onClick={() => setScene(id)}
          >
            {label}
          </button>
        ))}
      </nav>
      <TextProvider key={scene} data={data}>
        <Workspace scene={scene} />
      </TextProvider>
      <footer>示例内容均为虚构。选择保留对象身份；筛选只改变可见范围。</footer>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
