import { rendererEntities } from "./entities";
import type { TextIndex } from "../../collection/scope";
import { targetKey } from "../../collection/scope";
import {
  TIME_FIELDS,
  TIME_LABELS,
  formatTimeValue,
  type TextTarget,
} from "../../collection/model";
import type { NarrativeEvent } from "../../native/narrative/types/lite";
/** Detached presentation records. IDs encode the complete target, never block ID alone. */
export function readingRecord(
  index: TextIndex,
  target: TextTarget,
  ordinal: number,
) {
  const { item, value } = index.resolve(target),
    blocks = "content" in value ? value.content.blocks : [value];
  const text = blocks
    .flatMap((b) => b.parts.map((p) => p.text ?? `[${p.name ?? p.type}]`))
    .join("\n\n");
  const title =
    "title" in value
      ? value.title
      : (value.heading ??
        `${value.role ? value.role + " · " : ""}${item.title} · ${value.id}`);
  const time = TIME_FIELDS.filter(
    (f) => value.times && Object.hasOwn(value.times, f),
  )
    .map((f) => `${TIME_LABELS[f]} · ${formatTimeValue(value.times?.[f])}`)
    .join(" · ");
  const event: NarrativeEvent = {
    index: ordinal + 1,
    text,
    short_text: title,
    lead_title: value.heading,
    entities: rendererEntities(index, value.entityIds ?? []),
    temporal_anchoring: { real_time: null, narrative_time: ordinal + 1 },
    topic: {
      main_topic: value.topicStructure?.main ?? value.topics?.[0] ?? "",
      sub_topic: value.topicStructure?.sub ?? [],
      sentiment: value.sentiment ?? { polarity: "neutral", intensity: 0 },
    },
  };
  return {
    event,
    article: { id: targetKey(target), title, content: text, time },
    target,
  };
}

/** Renderer DTO only; never owns selection or branch state. */
export function chatMessage(
  block: import("../../collection/model").ContentBlock,
): import("../../adapters/chat/model").ChatMessage {
  return {
    id: block.id,
    role: block.role ?? block.kind,
    parentId: block.parentId,
    parts: block.parts.map((part) => ({ ...part, raw: part.raw ?? part })),
    raw: block,
  };
}
