import type { TextTarget, TimeField } from "./model";
import { TIME_FIELDS } from "./model";
import { targetKey, type TextIndex } from "./scope";

export type CategoryProjection =
  | { field: "topics" }
  | { field: "entities"; attribute?: string }
  | { key: string; label: string; getValues: (target: TextTarget) => string[] };
export type OrderSpec =
  "source" | { by: "time"; field: TimeField; direction: "asc" | "desc" };
export type TimePlotMode =
  | {
      mode: "timeline";
      groupBy?: CategoryProjection;
      order?: never;
      connect?: never;
    }
  | {
      mode: "sequence";
      order: OrderSpec;
      connect?: "none" | "sequence";
      groupBy?: never;
    };
export interface TimeEntry {
  target: TextTarget;
  key: string;
  title: string;
  start?: number;
  end?: number;
  interval: boolean;
  sourceOrder: number;
}
export interface TimeMark extends TimeEntry {
  start: number;
  end: number;
  row: number;
  group: string;
}
export interface TimeRow {
  label: string;
  group: string;
  ordinal?: number;
}

/** Pure layout; universe determines the stable time domain and source order.
 * Visible targets only affect drawing, never chronology or source data. */
export function layoutTimePlot(
  index: TextIndex,
  universe: TextTarget[],
  visible: TextTarget[],
  timeField: TimeField,
  options: TimePlotMode,
  plotWidth = 600,
) {
  if (!TIME_FIELDS.includes(timeField))
    throw new Error("TimePlot requires a valid timeField");
  if (options.mode !== "timeline" && options.mode !== "sequence")
    throw new Error("Invalid TimePlot mode");
  if (
    options.mode === "timeline" &&
    (options.order !== undefined || options.connect !== undefined)
  )
    throw new Error("Timeline has no narrative order");
  if (
    options.mode === "sequence" &&
    (options.groupBy !== undefined || !options.order)
  )
    throw new Error("Sequence requires order and cannot group");
  if (!Number.isFinite(plotWidth) || plotWidth <= 0)
    throw new Error("Invalid plot width");
  const entries: TimeEntry[] = universe.map((target, sourceOrder) => {
    const { value, item } = index.resolve(target),
      time = value.times?.[timeField];
    return {
      target,
      key: targetKey(target),
      title:
        "content" in value
          ? item.title
          : value.parts
              .map((p) => p.text ?? "")
              .join(" ")
              .trim() ||
            value.role ||
            value.kind,
      start: time?.kind === "point" ? time.at : time?.start,
      end: time?.kind === "point" ? time.at : time?.end,
      interval: time?.kind === "interval",
      sourceOrder,
    };
  });
  const visibleKeys = new Set(visible.map(targetKey));
  if (visible.some((t) => !entries.some((e) => e.key === targetKey(t))))
    throw new Error("Visible targets must belong to the universe");
  let low = Infinity,
    high = -Infinity;
  for (const e of entries)
    if (e.start !== undefined) {
      low = Math.min(low, e.start);
      high = Math.max(high, e.end!);
    }
  const hasTime = Number.isFinite(low);
  const padding = hasTime
    ? high === low
      ? 1000
      : Math.max(1, (high - low) * 0.04)
    : 0;
  const domain: [number, number] | null = hasTime
    ? [Math.max(-8.64e15, low - padding), Math.min(8.64e15, high + padding)]
    : null;
  const x = (value: number) =>
    domain ? (value - domain[0]) / (domain[1] - domain[0]) : 0;
  const marks: TimeMark[] = [],
    rows: TimeRow[] = [];
  const unknown = entries.filter(
    (e) => visibleKeys.has(e.key) && e.start === undefined,
  );
  const connections: { from: TimeMark; to: TimeMark }[] = [];
  if (options.mode === "sequence") {
    const order = options.order;
    if (
      order !== "source" &&
      (order.by !== "time" ||
        !TIME_FIELDS.includes(order.field) ||
        !["asc", "desc"].includes(order.direction))
    )
      throw new Error("Invalid order");
    const ordered = [...entries];
    if (order !== "source") {
      const start = (e: TimeEntry) => {
        const v = index.resolve(e.target).value.times?.[order.field];
        return v?.kind === "point" ? v.at : v?.start;
      };
      ordered.sort((a, b) => {
        const av = start(a),
          bv = start(b);
        if (av === undefined || bv === undefined)
          return av === bv
            ? a.sourceOrder - b.sourceOrder
            : av === undefined
              ? 1
              : -1;
        return (
          (av - bv) * (order.direction === "asc" ? 1 : -1) ||
          a.sourceOrder - b.sourceOrder
        );
      });
    }
    const byKey = new Map<string, TimeMark>();
    ordered.forEach((e, ordinal) => {
      if (!visibleKeys.has(e.key)) return;
      const row = rows.length;
      rows.push({
        label: `${ordinal + 1}`,
        ordinal: ordinal + 1,
        group: "sequence",
      });
      if (e.start !== undefined) {
        const mark = {
          ...e,
          start: e.start,
          end: e.end!,
          row,
          group: "sequence",
        };
        marks.push(mark);
        byKey.set(e.key, mark);
      }
    });
    if (options.connect === "sequence")
      for (let i = 1; i < ordered.length; i++) {
        const from = byKey.get(ordered[i - 1].key),
          to = byKey.get(ordered[i].key);
        // Never bridge unknown timestamps or filtered-out narrative steps.
        if (from && to) connections.push({ from, to });
      }
  } else {
    const groups = new Map<string, { label: string; entries: TimeEntry[] }>();
    for (const e of entries) {
      if (e.start === undefined || !visibleKeys.has(e.key)) continue;
      const { value } = index.resolve(e.target),
        projection = options.groupBy;
      let labels: string[] = [];
      if (projection) {
        if ("getValues" in projection) labels = projection.getValues(e.target);
        else if (projection.field === "topics") labels = value.topics ?? [];
        else
          labels = (value.entityIds ?? []).map((id) => {
            const entity = index.data.entities.find((v) => v.id === id)!;
            return String(
              !projection.attribute || projection.attribute === "name"
                ? entity.name
                : (entity.attributes?.[projection.attribute] ?? "未提供属性"),
            );
          });
      }
      const categories = projection
        ? labels.length
          ? [...new Set(labels)].map((label) => ({
              id: JSON.stringify(["value", label]),
              label,
            }))
          : [{ id: "unclassified", label: "未分类" }]
        : [{ id: "all", label: "事件" }];
      for (const category of categories) {
        const g = groups.get(category.id) ?? {
          label: category.label,
          entries: [],
        };
        g.entries.push(e);
        groups.set(category.id, g);
      }
    }
    for (const [group, { label, entries: groupEntries }] of groups) {
      const laneEnds: number[] = [];
      const offset = rows.length;
      for (const e of [...groupEntries].sort(
        (a, b) => a.start! - b.start! || a.sourceOrder - b.sourceOrder,
      )) {
        // Minimum 24px keyboard/click target, with 8px spacing; actual time glyph remains exact.
        const left = x(e.start!) * plotWidth - 12,
          right = Math.max(x(e.end!) * plotWidth + 12, left + 24);
        let lane = laneEnds.findIndex((end) => end + 8 < left);
        if (lane < 0) {
          lane = laneEnds.length;
          laneEnds.push(right);
        } else laneEnds[lane] = right;
        marks.push({
          ...e,
          start: e.start!,
          end: e.end!,
          row: offset + lane,
          group,
        });
      }
      laneEnds.forEach((_, i) =>
        rows.push({ label: i === 0 ? label : "", group }),
      );
    }
  }
  return { domain, entries, marks, rows, unknown, connections, x };
}
