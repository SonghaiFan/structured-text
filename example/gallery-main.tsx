import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import {
  TextProvider,
  TextScope,
  TextReader,
  TextCards,
  TimePlot,
  RelationGraph,
  OccurrenceTracks,
  TextOverview,
  TextWorkbench,
  TextExplorer,
  TextCollectionView,
  TextConversation,
  useText,
  useTextScope,
} from "../src/react";
import type { ScopeFilter } from "../src/collection/model";
import LayoutContainer from "./components/LayoutContainer";
import { Brand } from "./components/Brand";
import {
  articleScenario,
  chatScenario,
  eventsScenario,
} from "./fixtures/reader-scenarios";
import {
  galleryEntries,
  galleryGroups,
  galleryScope,
  galleryUsage,
  type GalleryScene,
  type GalleryEntry,
} from "./gallery-catalog";
import "../src/styles/native.css";
import "../src/styles/reader.css";
import "../src/styles/time-plot.css";
import "../src/styles/relation-graph.css";
import "../src/styles/occurrence-tracks.css";
import "../src/styles/composition.css";
import "../src/styles/workbench.css";
import "../src/styles/chat-components.css";
import "../src/styles/chat-history.css";
import "./gallery.css";
const fixtures = {
  article: articleScenario(),
  chat: chatScenario(),
  events: eventsScenario(),
};
function Preview({ scene, id }: { scene: GalleryScene; id: string }) {
  const clock = scene === "chat" ? "created_time" : "real_time";
  const edge =
    scene === "article"
      ? { edges: "citations" as const }
      : scene === "chat"
        ? { edges: "parent" as const }
        : { edges: "relations" as const };
  const [ratio, setRatio] = useState(60);
  const graph = <RelationGraph {...edge} layout="layered" />;
  if (id === "reader")
    return (
      <TextReader
        presentation={scene === "chat" ? "conversation" : "document"}
      />
    );
  if (id.startsWith("cards-"))
    return <TextCards arrangement={id.slice(6) as "grid" | "list" | "paged"} />;
  if (id.startsWith("graph-"))
    return (
      <RelationGraph
        {...edge}
        layout={id === "graph-force" ? "force" : "layered"}
      />
    );
  if (id === "time-sequence")
    return <TimePlot mode="sequence" order="source" timeField={clock} />;
  if (id.startsWith("time-"))
    return (
      <TimePlot
        mode="timeline"
        timeField={clock}
        groupBy={id === "time-topics" ? { field: "topics" } : undefined}
      />
    );
  if (id.startsWith("tracks-")) {
    const [, field, axis] = id.split("-");
    return (
      <OccurrenceTracks
        category={{ field: field as "topics" | "entities" }}
        {...(axis === "time"
          ? { axis: "time", timeField: clock }
          : { order: "source" })}
      />
    );
  }
  if (id === "overview")
    return (
      <>
        <label>
          文本占比{" "}
          <input
            aria-label="文本占比"
            type="range"
            min={20}
            max={80}
            value={ratio}
            onChange={(e) => setRatio(Number(e.target.value))}
          />
          {ratio}%
        </label>
        <TextOverview
          contentRatio={ratio}
          content={
            <div style={{ height: 600 }}>
              <TextReader />
            </div>
          }
          overview={graph}
        />
      </>
    );
  if (id === "workbench")
    return (
      <TextWorkbench
        reader={
          <TextReader
            presentation={scene === "chat" ? "conversation" : "document"}
          />
        }
        views={[
          { id: "relations", title: "关系", content: graph },
          {
            id: "time",
            title: "时间",
            content: <TimePlot mode="timeline" timeField={clock} />,
          },
          {
            id: "tracks",
            title: "分布",
            content: <OccurrenceTracks category={{ field: "entities" }} />,
          },
        ]}
      />
    );
  if (id.startsWith("collection-"))
    return (
      <TextCollectionView
        mode={id.slice(11) as "reader" | "cards" | "graph" | "matrix"}
        timeField={clock}
      />
    );
  if (id === "conversation") return <TextConversation />;
  return (
    <TextExplorer
      {...edge}
      mode={id as "references" | "map-references" | "map-cards" | "navigation"}
    />
  );
}
function Controls() {
  const { index, selection, select } = useText(),
    { filter, setFilter, spec } = useTextScope();
  const values = index.scope(spec).map((t) => index.resolve(t).value);
  return (
    <div className="gallery-controls">
      <label>
        共享搜索{" "}
        <input
          aria-label="Gallery 搜索"
          value={filter.query ?? ""}
          onChange={(e) => setFilter({ ...filter, query: e.target.value })}
        />
      </label>
      <label>
        主题{" "}
        <select
          aria-label="Gallery 主题"
          value={filter.topic ?? ""}
          onChange={(e) =>
            setFilter({ ...filter, topic: e.target.value || undefined })
          }
        >
          <option value="">所有主题</option>
          {[...new Set(values.flatMap((v) => v.topics ?? []))].map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <label>
        实体{" "}
        <select
          aria-label="Gallery 实体"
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
      <output aria-label="Gallery 选择">
        {selection
          ? `${selection.itemId}${selection.kind === "block" ? " / " + selection.blockId : ""}`
          : "未选择"}
      </output>
      <button onClick={() => select(null)}>清除选择</button>
      <button onClick={() => setFilter({})}>清除筛选</button>
    </div>
  );
}
function Sample({
  scene,
  entry,
}: {
  scene: GalleryScene;
  entry: GalleryEntry;
}) {
  const [filter, setFilter] = useState<ScopeFilter>({}),
    [copied, setCopied] = useState("");
  const spec = galleryScope(scene, entry),
    usage = galleryUsage(scene, entry.id);
  const imports = [
    ...new Set((usage.match(/<[A-Z][A-Za-z]+/g) ?? []).map((s) => s.slice(1))),
  ].join(", ");
  const code = `import { TextProvider, TextScope, ${imports} } from "structured-text/react";\nimport "structured-text/styles.css";\nimport { collection } from "./data"; // 当前示例的 TextCollection\n\nexport default function Example() {\n  return (\n<TextProvider data={collection}>\n  <TextScope level="${spec.level}"${spec.level === "blocks" ? ` itemId="${spec.itemId}"` : ""}>\n    <div style={{height:800}}>\n      ${usage.replace(/\n/g, "\n      ")}\n    </div>\n  </TextScope>\n</TextProvider>\n  );\n}`;
  return (
    <TextProvider data={fixtures[scene]}>
      <TextScope {...spec} filter={filter} onFilterChange={setFilter}>
        <Controls />
        <div className="gallery-ontology">
          <span>视觉形式：{entry.form}</span>
          <span>语义投影：{entry.projection}</span>
          <span>布局：{entry.layout}</span>
          <span>Scope：{spec.level}</span>
        </div>
        <div
          className="gallery-stage st-original"
          data-gallery-preview={entry.id}
        >
          <LayoutContainer
            title={entry.title}
            indicatorType={["hover", "click"]}
          >
            <Preview scene={scene} id={entry.id} />
          </LayoutContainer>
        </div>
        <details className="gallery-api" open>
          <summary>API 用法 · {entry.title}</summary>
          <button
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(code);
                setCopied(code);
              } catch {
                setCopied("");
              }
            }}
          >
            {copied === code ? "已复制" : "复制代码"}
          </button>
          <pre>
            <code>{code}</code>
          </pre>
          <p>
            原渲染器：{entry.native}。切换组件沿用同一 Provider
            的选择与筛选；切换示例启用对应数据集。
          </p>
        </details>
        <details className="gallery-api">
          <summary>当前 TextCollection 数据</summary>
          <pre>{JSON.stringify(fixtures[scene], null, 2)}</pre>
        </details>
      </TextScope>
    </TextProvider>
  );
}
function Gallery() {
  const [scene, setScene] = useState<GalleryScene>("article"),
    [id, setId] = useState("reader");
  const entry = galleryEntries.find((e) => e.id === id)!;
  const valid = entry.chatOnly && scene !== "chat" ? galleryEntries[0] : entry;
  return (
    <main className="gallery">
      <header className="gallery-heading">
        <div>
          <Brand context="COMPONENT GALLERY" />
          <h1>原组件，同一模型</h1>
          <p>视觉形式、语义投影与布局分别组织；预览直接运行原渲染器。</p>
        </div>
        <a href="./playground.html">联动工作台 ↗</a>
        <a href="./docs.html">文档 ↗</a>
      </header>
      <nav className="gallery-scenes" aria-label="Gallery 示例">
        {(["article", "chat", "events"] as const).map((s, i) => (
          <button
            key={s}
            aria-pressed={scene === s}
            onClick={() => {
              setScene(s);
              if (entry.chatOnly && s !== "chat") setId("reader");
            }}
          >
            {["文章", "聊天", "事件"][i]}
          </button>
        ))}
      </nav>
      <div className="gallery-body">
        <aside aria-label="组件目录">
          {galleryGroups.map((group) => (
            <section key={group}>
              <h2>{group}</h2>
              {galleryEntries
                .filter((e) => e.group === group)
                .map((e) => (
                  <button
                    key={e.id}
                    disabled={e.chatOnly && scene !== "chat"}
                    aria-current={valid.id === e.id ? "page" : undefined}
                    onClick={() => setId(e.id)}
                  >
                    {e.title}
                    {e.chatOnly ? "（聊天）" : ""}
                  </button>
                ))}
            </section>
          ))}
        </aside>
        <section className="gallery-content">
          <Sample key={scene} scene={scene} entry={valid} />
        </section>
      </div>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<Gallery />);
