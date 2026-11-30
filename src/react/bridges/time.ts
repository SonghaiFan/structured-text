import { rendererEntities } from "./entities";
import {
  geometryTime,
  TIME_LABELS,
  type TimeField,
  type TextTarget,
} from "../../collection/model";
import { targetKey, type TextIndex } from "../../collection/scope";
import { layoutTimePlot, type TimePlotMode } from "../../collection/time-layout";
import type { NarrativeEvent } from "../../native/narrative/types/lite";
export type TopicView = "main" | "sub" | "sentiment";

/** Only this private bridge uses numeric geometry IDs. Public identity stays TextTarget. */
export function projectNativeTime(
  index: TextIndex,
  universe: TextTarget[],
  visible: TextTarget[],
  field: TimeField,
  options: TimePlotMode,
  view: TopicView,
  format: (date: Date) => string,
) {
  const layout = layoutTimePlot(index, universe, visible, field, options);
  const byId = new Map<number, TextTarget>();
  const events: NarrativeEvent[] = [];
  const visibleKeys = new Set(visible.map(targetKey));
  const rank = new Map(
    layout.rows
      .filter((r) => r.ordinal !== undefined)
      .map((r, i) => [layout.marks.find((m) => m.row === i)?.key, r.ordinal!]),
  );
  let serial = 0;
  const labels = (target: TextTarget) => {
    const { value } = index.resolve(target);
    if (options.mode === "sequence" || !options.groupBy) return ["Events"];
    const group = options.groupBy;
    if ("getValues" in group) return group.getValues(target);
    if (group.field === "entities")
      return (value.entityIds ?? []).map((id) => {
        const entity = index.data.entities.find((e) => e.id === id)!;
        return String(
          !group.attribute || group.attribute === "name"
            ? entity.name
            : (entity.attributes?.[group.attribute] ?? "未提供属性"),
        );
      });
    if (view === "sentiment")
      return value.sentiment ? [value.sentiment.polarity] : [];
    if (view === "sub") return value.topicStructure?.sub ?? [];
    return value.topicStructure
      ? [value.topicStructure.main]
      : (value.topics ?? []);
  };
  for (const entry of layout.entries) {
    const { value } = index.resolve(entry.target);
    const projected = [...new Set(labels(entry.target))];
    const categories = projected.length
      ? projected
      : view === "main" || options.mode === "sequence"
        ? ["未分类"]
        : [];
    for (const category of categories) {
      const id = ++serial;
      byId.set(id, entry.target);
      if (!visibleKeys.has(entry.key) || entry.start === undefined) continue;
      const blocks = "content" in value ? value.content.blocks : [value];
      const time = value.times?.[field];
      events.push({
        index: id,
        text: blocks
          .flatMap((b) => b.parts.map((p) => p.text ?? ""))
          .join("\n"),
        short_text: entry.title,
        lead_title: value.heading,
        displayTopics: [...(value.topics ?? [])],
        temporal_anchoring: {
          real_time: geometryTime(time),
          narrative_time: rank.get(entry.key) ?? entry.sourceOrder + 1,
        },
        displayTime: `${TIME_LABELS[field]} · ${format(new Date(entry.start))}${entry.interval ? " — " + format(new Date(entry.end!)) : ""}`,
        entities: rendererEntities(index, value.entityIds ?? []),
        // Neutral is only a private white-fill fallback. Missing annotations are excluded from sentiment mode.
        topic: {
          main_topic: category,
          sub_topic: [category],
          sentiment: value.sentiment ?? { polarity: "neutral", intensity: 0 },
        },
      });
    }
  }
  const eventByKey = new Map(
    events.map((e) => [targetKey(byId.get(e.index)!), e.index]),
  );
  const connections = new Set(
    layout.connections.map(
      (c) => `${eventByKey.get(c.from.key)}:${eventByKey.get(c.to.key)}`,
    ),
  );
  return {
    events,
    byId,
    connections,
    domain: layout.domain,
    unknown: layout.unknown,
    maxOrder: universe.length,
  };
}
