"use client";
import "./register-transitions";
import { revealInViewports } from "./view-viewport";
import React, {
  useEffect,
  useMemo,
  useCallback,
  useRef,
  useState,
} from "react";
import type { TimeField, TextTarget } from "../collection/model";
import { TIME_LABELS, validTimestamp } from "../collection/model";
import { targetKey } from "../collection/scope";
import { type TimePlotMode } from "../collection/time-layout";
import { projectNativeTime, type TopicView } from "./bridges/time";
import { NarrativeTimeVisual } from "../native/narrative/components/features/narrative/time/time-visual";
import { NarrativeTopicVisual } from "../native/narrative/components/features/narrative/topic/topic-visual";
import { TopicViewControl } from "../native/narrative/components/features/narrative/topic/topic-display";
import { VisualizationDisplay } from "../native/narrative/components/features/narrative/shared/visualization-display";
import { CenterControlContext } from "../native/narrative/contexts/center-control-context";
import { TooltipProvider } from "../native/narrative/contexts/tooltip-context";
import { useText, useTextScope } from "./text-context";

export type TimePlotProps = TimePlotMode & {
  timeField: TimeField;
  reference?: { at: number; label: string };
  timeZone?: string;
  locale?: string;
  label?: string;
  className?: string;
  rangeSelection?: boolean;
  followSelection?: boolean;
};
const utcInput = (n: number) => new Date(n).toISOString().replace(/Z$/, "");
function RangeControls({
  domain,
  timeField,
}: {
  domain: [number, number] | null;
  timeField: TimeField;
}) {
  const { filter, setFilter } = useTextScope({ branches: "all" });
  const active = filter.time?.field === timeField ? filter.time : undefined;
  const [start, setStart] = useState(""),
    [end, setEnd] = useState(""),
    [error, setError] = useState("");
  useEffect(() => {
    setStart(active ? utcInput(active.start) : "");
    setEnd(active ? utcInput(active.end) : "");
    setError("");
  }, [active?.start, active?.end, timeField]);
  return (
    <form
      className="st-time-range"
      onSubmit={(e) => {
        e.preventDefault();
        const from = Date.parse(`${start}Z`),
          to = Date.parse(`${end}Z`);
        if (
          !start ||
          !end ||
          !validTimestamp(from) ||
          !validTimestamp(to) ||
          from > to
        ) {
          setError("请输入有效的起止时间，结束不能早于开始。");
          return;
        }
        setError("");
        setFilter({
          ...filter,
          time: {
            field: timeField,
            start: from,
            end: to,
            includeUnknown: active?.includeUnknown ?? true,
          },
        });
      }}
    >
      <label>
        开始（UTC）
        <input
          aria-label="时间筛选开始（UTC）"
          type="datetime-local"
          step="0.001"
          value={start}
          onChange={(e) => setStart(e.target.value)}
        />
      </label>
      <label>
        结束（UTC）
        <input
          aria-label="时间筛选结束（UTC）"
          type="datetime-local"
          step="0.001"
          value={end}
          onChange={(e) => setEnd(e.target.value)}
        />
      </label>
      <button type="submit" disabled={!domain}>
        应用时间范围
      </button>
      <button
        type="button"
        disabled={!filter.time}
        onClick={() => {
          setFilter({ ...filter, time: undefined });
          setStart("");
          setEnd("");
          setError("");
        }}
      >
        清除时间范围
      </button>
      <label className="st-time-unknown-control">
        <input
          type="checkbox"
          aria-label="时间图保留未知时间"
          disabled={!active}
          checked={active?.includeUnknown !== false}
          onChange={(e) =>
            setFilter({
              ...filter,
              time: { ...active!, includeUnknown: e.target.checked },
            })
          }
        />
        保留未知时间
      </label>
      {filter.time && !active && (
        <p>
          当前共享筛选使用 {TIME_LABELS[filter.time.field]}；应用范围将切换到{" "}
          {TIME_LABELS[timeField]}。
        </p>
      )}
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

export function TimePlot(props: TimePlotProps) {
  const { index, selection, select, activeLeafByItem } = useText();
  const { spec, filter } = useTextScope({ branches: "all" });
  const root = useRef<HTMLElement>(null);
  const [topicView, setTopicView] = useState<TopicView>("main");
  let leaf: string | undefined,
    pending = false;
  if (spec.level === "blocks") {
    const item = index.resolve({ kind: "item", itemId: spec.itemId }).item;
    if (item.content.structure === "tree") {
      leaf = activeLeafByItem[item.id] ?? index.initialLeaf(item.id);
      if (selection?.kind === "block" && selection.itemId === item.id)
        leaf = index.branchFor(selection, leaf).activeLeafId ?? leaf;
      pending = !leaf && item.content.blocks.length > 0;
    }
  }
  const universe = pending ? [] : index.project(spec, { activeLeafId: leaf });
  const visible = pending
    ? []
    : index.project(spec, { activeLeafId: leaf, filter });
  const isTopics =
    props.mode === "timeline" &&
    props.groupBy &&
    "field" in props.groupBy &&
    props.groupBy.field === "topics";
  const view = isTopics ? topicView : "main";
  const zone = props.timeZone ?? "UTC",
    locale = props.locale ?? "zh-CN";
  const formatter = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, {
        timeZone: zone,
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hourCycle: "h23",
      }),
    [locale, zone],
  );
  const format = useCallback((d: Date) => formatter.format(d), [formatter]);
  // Keep the native renderer mounted and its expansion state stable during selection/tooltip updates.
  const projectionKey = JSON.stringify([
    universe,
    visible,
    props.mode,
    props.mode === "sequence" ? props.order : props.groupBy,
    props.timeField,
    view,
    props.mode === "sequence" ? props.connect : null,
  ]);
  const projection = useMemo(
    () =>
      projectNativeTime(
        index,
        universe,
        visible,
        props.timeField,
        props,
        view,
        format,
      ),
    [
      index,
      projectionKey,
      format,
      props.mode === "timeline" && props.groupBy && "getValues" in props.groupBy
        ? props.groupBy.getValues
        : null,
    ],
  );
  const selected =
    selection && spec.level === "items"
      ? { kind: "item" as const, itemId: selection.itemId }
      : selection;
  const selectedKey = selected ? targetKey(selected) : "";
  const [picked, setPicked] = useState<number | null>(null);
  const selectedEventId =
    picked !== null &&
    projection.byId.get(picked) &&
    targetKey(projection.byId.get(picked)!) === selectedKey
      ? picked
      : ([...projection.byId].find(
          ([, t]) => targetKey(t) === selectedKey,
        )?.[0] ?? null);
  const setSelectedEventId = useCallback(
    (id: number | null) => {
      setPicked(id);
      if (id === null) select(null);
      else {
        const target = projection.byId.get(id);
        if (target) select(targetKey(target) === selectedKey ? null : target);
      }
    },
    [projection, select, selectedKey],
  );
  const frame = useRef(0);
  const locate = useCallback(() => {
    if (
      props.followSelection === false ||
      !selectedKey ||
      !root.current?.clientWidth
    )
      return;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const node = Array.from(
        root.current!.querySelectorAll<HTMLElement>("[data-time-target]"),
      ).find(
        (n) =>
          n.dataset.timeTarget === selectedKey &&
          getComputedStyle(n.parentElement!).opacity !== "0",
      );
      if (!node) return;
      let parent = node.parentElement;
      while (parent && parent !== root.current) {
        if (/(auto|scroll)/.test(getComputedStyle(parent).overflowY)) {
          const a = node.getBoundingClientRect(),
            b = parent.getBoundingClientRect();
          if (a.top < b.top + 40 || a.bottom > b.bottom)
            parent.scrollTop += a.top - b.top - 50;
          if (a.left < b.left || a.right > b.right)
            parent.scrollLeft += a.left - b.left - 30;
        }
        parent = parent.parentElement;
      }
      revealInViewports(node);
    });
  }, [selectedKey, props.followSelection]);
  const decorate = useCallback(
    (svg: SVGSVGElement) => {
      for (const node of Array.from(
        svg.querySelectorAll<SVGElement>(".point, .child-point-rect"),
      )) {
        const id = Number(node.getAttribute("data-event-index")),
          target = projection.byId.get(id);
        if (!target) continue;
        const key = targetKey(target);
        node.dataset.timeTarget = key;
        node.setAttribute("role", "button");
        node.setAttribute(
          "aria-label",
          projection.events.find((e) => e.index === id)?.short_text ?? key,
        );
        node.setAttribute("aria-pressed", String(key === selectedKey));
        node.setAttribute(
          "tabindex",
          (node.closest(".point-group") as any)?.__data__?.points.length > 1 &&
            !(node.closest(".point-group") as any)?.__data__?.isExpanded
            ? "-1"
            : "0",
        );
        if (key === selectedKey) node.setAttribute("stroke", "#3b82f6");
        node.onkeydown = (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            node.dispatchEvent(new MouseEvent("click", { bubbles: true }));
          }
        };
      }
      for (const node of Array.from(
        svg.querySelectorAll<SVGElement>(".parent-point[data-point-count]"),
      )) {
        if (Number(node.getAttribute("data-point-count")) < 2) continue;
        node.setAttribute("role", "button");
        node.setAttribute("tabindex", "0");
        node.setAttribute(
          "aria-label",
          `展开或收起 ${node.getAttribute("data-point-count")} 个事件`,
        );
        node.onkeydown = (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            node.dispatchEvent(new MouseEvent("click", { bubbles: true }));
          }
        };
      }
      locate();
    },
    [projection, selectedKey, locate],
  );
  const span = projection.domain
    ? projection.domain[1] - projection.domain[0]
    : 0;
  const axisFormat = useMemo(() => {
    const options: Intl.DateTimeFormatOptions =
      span > 60 * 86400000
        ? { month: "short", year: "numeric" }
        : span > 2 * 86400000
          ? { month: "short", day: "numeric" }
          : {
              hour: "2-digit",
              minute: "2-digit",
              ...(span < 60000
                ? {
                    second: "2-digit" as const,
                    fractionalSecondDigits: 3 as const,
                  }
                : {}),
              hourCycle: "h23",
            };
    const f = new Intl.DateTimeFormat(locale, { timeZone: zone, ...options });
    return (d: Date) => f.format(d);
  }, [span, locale, zone]);
  const bridge = useMemo(
    () => ({
      domain: projection.domain?.map((n) => new Date(n)) as
        [Date, Date] | undefined,
      formatDate: axisFormat,
      connections: projection.connections,
      maxOrder: projection.maxOrder,
      onRender: decorate,
    }),
    [projection, axisFormat, decorate],
  );
  useEffect(() => {
    locate();
    const observer = new ResizeObserver(locate);
    if (root.current) observer.observe(root.current);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame.current);
    };
  }, [locate, projection]);
  if (props.reference && !validTimestamp(props.reference.at))
    throw new Error("Invalid reference time");
  const metadata = useMemo(
    () => ({
      publishDate: props.reference
        ? new Date(props.reference.at).toISOString()
        : "",
    }),
    [props.reference?.at],
  );
  return (
    <section
      ref={root}
      className={`st-timeplot ${props.className ?? ""}`}
      aria-label={props.label ?? "时间图"}
      data-time-domain={JSON.stringify(projection.domain)}
      data-selected-target={selectedKey}
    >
      <div
        className="st-original st-native-time"
        data-native-time={props.mode === "sequence" ? "time" : "topic"}
      >
        <CenterControlContext.Provider
          value={{ selectedEventId, setSelectedEventId }}
        >
          <TooltipProvider resetKey={projectionKey}>
            <VisualizationDisplay
              title={
                props.label ??
                (props.mode === "sequence"
                  ? "Time X Paragraph"
                  : isTopics
                    ? "Topic X Time"
                    : "Time")
              }
              headerContent={
                isTopics ? (
                  <TopicViewControl
                    viewMode={topicView}
                    onChange={setTopicView}
                  />
                ) : undefined
              }
            >
              {pending ? (
                <p role="status">请先在阅读器中选择阅读分支。</p>
              ) : !projection.events.length ? (
                <p className="p-6 text-gray-500">
                  当前范围没有可绘制的时间或标注。
                </p>
              ) : props.mode === "sequence" ? (
                <NarrativeTimeVisual
                  events={projection.events}
                  metadata={metadata}
                  showReference={!!props.reference}
                  referenceLabel={props.reference?.label}
                  bridge={bridge}
                />
              ) : (
                <NarrativeTopicVisual
                  events={projection.events}
                  metadata={metadata}
                  viewMode={view}
                  bridge={bridge}
                  minRowHeight={40}
                />
              )}
            </VisualizationDisplay>
          </TooltipProvider>
        </CenterControlContext.Provider>
      </div>
      {projection.unknown.length > 0 && (
        <div className="st-time-unknown">
          <h3>未知时间 · {projection.unknown.length}</h3>
          {projection.unknown.map((entry) => (
            <button
              key={entry.key}
              data-time-target={entry.key}
              aria-pressed={entry.key === selectedKey}
              onClick={() => select(entry.target)}
            >
              {entry.title}
            </button>
          ))}
        </div>
      )}
      {props.rangeSelection !== false && (
        <details className="st-time-range-panel">
          <summary>
            时间范围 · {TIME_LABELS[props.timeField]} · {zone}
          </summary>
          <RangeControls
            domain={projection.domain}
            timeField={props.timeField}
          />
        </details>
      )}
    </section>
  );
}
