"use client";
import React, {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { NarrativeSlots } from "../native/narrative/components/features/narrative/layout/narrative-slots";
import type { GridSection } from "../native/narrative/components/ui/resizable-grid";
export interface WorkbenchView {
  id: string;
  title: string;
  content: ReactNode;
}
export interface TextWorkbenchProps {
  reader: ReactNode;
  views: readonly WorkbenchView[];
  mode?: "panels" | "tabs";
  onModeChange?: (mode: "panels" | "tabs") => void;
  activeViewId?: string;
  onActiveViewChange?: (id: string) => void;
  direction?: "horizontal" | "vertical";
  defaultReaderSize?: number;
  defaultViewSizes?: Readonly<Record<string, number>>;
  onLayoutChange?: (layout: {
    readerSize: number;
    viewSizes: Record<string, number>;
  }) => void;
  height?: number;
  label?: string;
  className?: string;
}
export function validateWorkbench(
  views: readonly WorkbenchView[],
  size: number,
  height: number,
  sizes?: Readonly<Record<string, number>>,
) {
  if (
    !views.length ||
    views.some((v) => !v.id || !v.title) ||
    new Set(views.map((v) => v.id)).size !== views.length
  )
    throw new Error("Workbench requires uniquely identified, titled views");
  if (!Number.isFinite(size) || size < 20 || size > 80)
    throw new Error("defaultReaderSize must be 20–80");
  if (!Number.isFinite(height) || height < 400)
    throw new Error("Workbench height must be at least 400");
  if (sizes && Object.values(sizes).some((n) => !Number.isFinite(n) || n <= 0))
    throw new Error("View size weights must be positive");
}
export function TextWorkbench(props: TextWorkbenchProps) {
  const { views, reader, defaultReaderSize = 50, height = 800 } = props;
  validateWorkbench(views, defaultReaderSize, height, props.defaultViewSizes);
  const [localMode, setMode] = useState<"panels" | "tabs">("panels"),
    [localActive, setActive] = useState(views[0].id),
    [reset, setReset] = useState(0);
  const uid = useId(),
    root = useRef<HTMLElement>(null);
  const [compact, setCompact] = useState(false);
  useEffect(() => {
    const n = root.current;
    if (!n) return;
    const observer = new ResizeObserver(() => setCompact(n.clientWidth < 720));
    observer.observe(n);
    return () => observer.disconnect();
  }, []);
  const mode = props.mode ?? localMode;
  if (!["panels", "tabs"].includes(mode)) throw Error("Invalid workbench mode");
  if (props.direction && !["horizontal", "vertical"].includes(props.direction))
    throw Error("Invalid workbench direction");
  if (
    props.activeViewId !== undefined &&
    !views.some((v) => v.id === props.activeViewId)
  )
    throw Error("Unknown active view");
  const active = views.some((v) => v.id === (props.activeViewId ?? localActive))
    ? (props.activeViewId ?? localActive)
    : views[0].id;
  const direction = props.direction ?? (compact ? "vertical" : "horizontal");
  const slot = (i: number): GridSection =>
    i === 0 ? "topRight" : i === 1 ? "bottomRight" : "bottomLeft";
  const choose = (id: string) => {
    if (props.activeViewId === undefined) setActive(id);
    props.onActiveViewChange?.(id);
  };
  const switchMode = (next: "panels" | "tabs") => {
    if (props.mode === undefined) setMode(next);
    props.onModeChange?.(next);
  };
  const view = (v: WorkbenchView, i: number) => (
    <section
      key={v.id}
      id={`${uid}-view-${encodeURIComponent(v.id)}`}
      role={mode === "tabs" ? "tabpanel" : "region"}
      aria-label={v.title}
      aria-labelledby={
        mode === "tabs" ? `${uid}-tab-${encodeURIComponent(v.id)}` : undefined
      }
      data-workbench-view={v.id}
      className="st-workbench-view"
      hidden={mode === "tabs" && active !== v.id}
      inert={mode === "tabs" && active !== v.id}
    >
      <h3 className="st-workbench-view-title">{v.title}</h3>
      {v.content}
    </section>
  );
  const weight = (i: number) => props.defaultViewSizes?.[views[i]?.id] ?? 1;
  return (
    <section
      ref={root}
      className={`st-workbench ${props.className ?? ""}`}
      aria-label={props.label ?? "文本工作台"}
      data-mode={mode}
      data-direction={direction}
      style={{ height }}
    >
      <header className="st-workbench-toolbar">
        <strong>{props.label ?? "文本工作台"}</strong>
        <div aria-label="工作台显示模式">
          <button
            aria-pressed={mode === "panels"}
            onClick={() => switchMode("panels")}
          >
            多面板
          </button>
          <button
            aria-pressed={mode === "tabs"}
            onClick={() => switchMode("tabs")}
          >
            标签页
          </button>
        </div>
        <button
          onClick={() => {
            switchMode("panels");
            setReset((n) => n + 1);
          }}
        >
          重置面板比例
        </button>
      </header>
      <div
        className="st-workbench-tabs"
        role="tablist"
        aria-label="分析视图"
        hidden={mode !== "tabs"}
      >
        {views.map((v, i) => (
          <button
            key={v.id}
            role="tab"
            id={`${uid}-tab-${encodeURIComponent(v.id)}`}
            aria-controls={`${uid}-view-${encodeURIComponent(v.id)}`}
            aria-selected={active === v.id}
            tabIndex={active === v.id ? 0 : -1}
            onClick={() => choose(v.id)}
            onKeyDown={(e) => {
              let n = i;
              if (e.key === "ArrowRight") n = (i + 1) % views.length;
              else if (e.key === "ArrowLeft")
                n = (i + views.length - 1) % views.length;
              else if (e.key === "Home") n = 0;
              else if (e.key === "End") n = views.length - 1;
              else return;
              e.preventDefault();
              choose(views[n].id);
              document
                .getElementById(`${uid}-tab-${encodeURIComponent(views[n].id)}`)
                ?.focus();
            }}
          >
            {v.title}
          </button>
        ))}
      </div>
      <div className="st-original st-workbench-native">
        <NarrativeSlots
          slots={{
            reader,
            topRight: view(views[0], 0),
            bottomRight: views[1] ? view(views[1], 1) : null,
            bottomLeft: views.slice(2).map((v, i) => view(v, i + 2)),
          }}
          bridge={{
            direction,
            leftSize: defaultReaderSize,
            rightTopSize: props.defaultViewSizes
              ? (100 * weight(0)) / (weight(0) + weight(1))
              : undefined,
            resetKey: reset,
            focus:
              mode === "tabs"
                ? slot(views.findIndex((v) => v.id === active))
                : null,
            onExpand: (section) => {
              if (mode === "tabs" && !section) switchMode("panels");
            },
            onLayout: (layout) => {
              const areas = views.map((_, i) =>
                i === 0
                  ? ((100 - layout.horizontal[0]) * layout.right[0]) / 100
                  : i === 1
                    ? ((100 - layout.horizontal[0]) * layout.right[1]) / 100
                    : (layout.horizontal[0] * layout.left[1]) /
                      100 /
                      Math.max(1, views.length - 2),
              );
              const total = areas.reduce((a, b) => a + b, 0);
              props.onLayoutChange?.({
                readerSize: layout.horizontal[0],
                viewSizes: Object.fromEntries(
                  views.map((v, i) => [
                    v.id,
                    total ? (areas[i] / total) * 100 : 0,
                  ]),
                ),
              });
            },
          }}
        />
      </div>
    </section>
  );
}
