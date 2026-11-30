import type { TextTarget, TimeField } from "./model";
import { targetKey, type TextIndex } from "./scope";
import { layoutTimePlot } from "./time-layout";
export type OccurrenceCategory =
  { field: "topics" } | { field: "entities"; attribute?: string };
export type OccurrenceAxis =
  | { axis?: "order"; order?: "source"; timeField?: never }
  | { axis: "time"; timeField: TimeField; order?: never };
export interface OccurrenceRow {
  key: string;
  label: string;
  value: string;
}
export function layoutOccurrences(
  index: TextIndex,
  universe: TextTarget[],
  visible: TextTarget[],
  category: OccurrenceCategory,
  axis: OccurrenceAxis,
  width = 600,
) {
  if (!["topics", "entities"].includes(category.field))
    throw new Error("Invalid occurrence category");
  if (!Number.isFinite(width) || width <= 0)
    throw new Error("Invalid track width");
  if (axis.axis !== undefined && !["time", "order"].includes(axis.axis))
    throw new Error("Invalid occurrence axis");
  if (axis.axis !== "time" && axis.timeField !== undefined)
    throw new Error("Order axis has no timeField");
  if (axis.axis === "time" && axis.order !== undefined)
    throw new Error("Time axis has no order");
  if (axis.order !== undefined && axis.order !== "source")
    throw new Error("Occurrence order must be source");
  const rows: OccurrenceRow[] = [],
    seen = new Set<string>();
  const entities = new Map(index.data.entities.map((e) => [e.id, e]));
  const memberships = new Map<string, string[]>();
  for (const target of universe) {
    const value = index.resolve(target).value;
    const values = [
      ...new Set(
        category.field === "topics"
          ? (value.topics ?? [])
          : (value.entityIds ?? []),
      ),
    ];
    const keys = values.map((value) => {
      const key = JSON.stringify([category.field, value]);
      if (!seen.has(key)) {
        seen.add(key);
        const e = entities.get(value);
        const attr =
          category.field === "entities" ? category.attribute : undefined;
        const a = attr && attr !== "name" ? e?.attributes?.[attr] : undefined;
        rows.push({
          key,
          value,
          label:
            category.field === "topics"
              ? value
              : typeof a === "string" || typeof a === "number"
                ? String(a)
                : (e?.name ?? value),
        });
      }
      return key;
    });
    memberships.set(targetKey(target), keys);
  }
  if (category.field === "entities") {
    const counts = new Map<string, number>();
    rows.forEach((row) =>
      counts.set(row.label, (counts.get(row.label) ?? 0) + 1),
    );
    rows.forEach((row) => {
      if (counts.get(row.label)! > 1) row.label = `${row.label} (${row.value})`;
    });
  }
  const known = new Set(universe.map(targetKey));
  if (visible.some((t) => !known.has(targetKey(t))))
    throw new Error("Visible targets must belong to the universe");
  const temporal =
    axis.axis === "time"
      ? layoutTimePlot(
          index,
          universe,
          visible,
          axis.timeField,
          { mode: "timeline" },
          width,
        )
      : null;
  const visibleKeys = new Set(visible.map(targetKey));
  const entries = universe.map((target, ordinal) => {
    const value = index.resolve(target).value;
    const text =
      "title" in value
        ? value.title
        : value.parts.map((p) => p.text ?? "").join(" ") || value.id;
    const t = temporal?.entries[ordinal];
    return {
      target,
      key: targetKey(target),
      ordinal,
      label: text,
      start: t?.start,
      end: t?.end,
      interval: t?.interval ?? false,
    };
  });
  const marks = entries
    .filter((e) => visibleKeys.has(e.key))
    .flatMap((e) =>
      (memberships.get(e.key) ?? []).map((row) => ({
        ...e,
        row,
        unknown: axis.axis === "time" && e.start === undefined,
        x:
          axis.axis === "time"
            ? e.start === undefined
              ? null
              : temporal!.x(e.start)
            : (e.ordinal + 0.5) / Math.max(1, universe.length),
        endX:
          axis.axis === "time"
            ? e.end === undefined
              ? null
              : temporal!.x(e.end)
            : (e.ordinal + 0.5) / Math.max(1, universe.length),
        lane: 0,
      })),
    );
  // Pack overlapping time intervals/points within their semantic row, without losing occurrences.
  const lanes = new Map<string, number[]>();
  for (const mark of [...marks]
    .filter((m) => !m.unknown)
    .sort((a, b) => a.x! - b.x! || a.ordinal - b.ordinal)) {
    const ends = lanes.get(mark.row) ?? [];
    const start = mark.x! * width - 10,
      end = Math.max(mark.endX! * width + 10, start + 24);
    let lane = ends.findIndex((e) => e + 6 < start);
    if (lane < 0) lane = ends.length;
    ends[lane] = end;
    mark.lane = lane;
    lanes.set(mark.row, ends);
  }
  return {
    rows,
    marks,
    domain: temporal?.domain ?? null,
    entries,
    laneCounts: new Map(
      rows.map((r) => [
        r.key,
        Math.max(
          1,
          lanes.get(r.key)?.length ?? 0,
          marks.filter((m) => m.row === r.key && m.unknown).length,
        ),
      ]),
    ),
    unannotated: visible.filter((t) => !memberships.get(targetKey(t))?.length)
      .length,
  };
}
