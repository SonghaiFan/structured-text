import { rendererEntities } from "./entities";
import { geometryTime, TIME_LABELS, type TextTarget } from "../../collection/model";
import { targetKey, type TextIndex } from "../../collection/scope";
import {
  layoutOccurrences,
  type OccurrenceCategory,
  type OccurrenceAxis,
} from "../../collection/occurrence-layout";
import type { NarrativeEvent } from "../../native/narrative/types/lite";

/** Detached renderer records. trackItems are geometry categories, entities remain real entities. */
export function projectNativeOccurrences(
  index: TextIndex,
  universe: TextTarget[],
  visible: TextTarget[],
  category: OccurrenceCategory,
  axis: OccurrenceAxis,
  format: (d: Date) => string,
) {
  const layout = layoutOccurrences(index, universe, visible, category, axis);
  const visibleKeys = new Set(visible.map(targetKey));
  const byId = new Map<number, TextTarget>();
  const unknown = layout.entries.filter((e) => e.start === undefined);
  const span = layout.domain ? layout.domain[1] - layout.domain[0] : 1;
  const unknownStart = layout.domain ? layout.domain[1] + span * 0.15 : 1;
  const unknownStep = span * 0.1;
  const unknownPositions = new Map(
    unknown.map((e, i) => [e.key, unknownStart + i * unknownStep]),
  );
  const universeEvents: NarrativeEvent[] = layout.entries.map((entry) => {
    const { value } = index.resolve(entry.target),
      id = entry.ordinal + 1;
    byId.set(id, entry.target);
    const entities = rendererEntities(index, [...new Set(value.entityIds ?? [])]);
    const blocks = "content" in value ? value.content.blocks : [value];
    const time =
      axis.axis === "time" ? value.times?.[axis.timeField] : undefined;
    return {
      index: id,
      text: blocks.flatMap((b) => b.parts.map((p) => p.text ?? "")).join("\n"),
      short_text: entry.label,
      temporal_anchoring: {
        real_time: geometryTime(time),
        narrative_time:
          axis.axis === "time"
            ? (entry.start ?? unknownPositions.get(entry.key)!)
            : entry.ordinal + 1,
      },
      displayTime:
        axis.axis === "time"
          ? `${TIME_LABELS[axis.timeField]} · ${entry.start === undefined ? "未知时间" : format(new Date(entry.start)) + (entry.interval ? " — " + format(new Date(entry.end!)) : "")}`
          : undefined,
      displayTopics: [...(value.topics ?? [])],
      entities,
      trackItems:
        category.field === "topics"
          ? [...new Set(value.topics ?? [])].map((topic) => ({
              id: JSON.stringify(["topics", topic]),
              name: topic,
            }))
          : entities.map((entity) => ({
              ...entity,
              id: JSON.stringify(["entities", entity.id]),
            })),
      topic: {
        main_topic: value.topicStructure?.main ?? value.topics?.[0] ?? "",
        sub_topic: value.topicStructure?.sub ?? [],
        sentiment: value.sentiment ?? { polarity: "neutral", intensity: 0 },
      },
    };
  });
  return {
    universeEvents,
    events: universeEvents.filter((e) =>
      visibleKeys.has(targetKey(byId.get(e.index)!)),
    ),
    byId,
    domain: layout.domain,
    unannotated: layout.unannotated,
    timeDomain:
      axis.axis === "time"
        ? ([
            layout.domain?.[0] ?? 0,
            unknown.length
              ? unknownStart + unknown.length * unknownStep
              : (layout.domain?.[1] ?? 1),
          ] as [number, number])
        : null,
    unknownTicks: [...unknownPositions.values()],
  };
}
