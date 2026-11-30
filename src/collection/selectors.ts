import type {
  CollectionItem,
  CollectionRelation,
  TextCollection,
  TimeField,
} from "./model";
import { timeStart } from "./model";
export const blockText = (block: CollectionItem["content"]["blocks"][number]) =>
  block.parts.map((p) => p.text ?? "").join(" ");
export function itemContent(
  item: CollectionItem,
  leafId = item.content.activeLeafId,
) {
  const { blocks, structure } = item.content;
  if (structure === "sequence") return blocks;
  const parents = new Set(blocks.map((b) => b.parentId));
  let current =
    blocks.find((b) => b.id === leafId) ??
    blocks.filter((b) => !parents.has(b.id)).at(-1);
  const path = [];
  const seen = new Set<string>();
  const byId = new Map(blocks.map((b) => [b.id, b]));
  while (current && !seen.has(current.id)) {
    path.unshift(current);
    seen.add(current.id);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return path;
}
export function itemPreview(item: CollectionItem) {
  const content = itemContent(item);
  return (
    blockText(
      content.find((b) => b.role === "user") ??
        content[0] ?? { parts: [], id: "", kind: "paragraph" },
    ) || "Content not loaded"
  );
}
export function selectItems(
  data: TextCollection,
  query = "",
  topic = "",
  timeField: TimeField = "updated_time",
) {
  const needle = query.trim().toLocaleLowerCase();
  return data.items
    .filter(
      (item) =>
        (!topic || item.topics.includes(topic)) &&
        (!needle ||
          `${item.title} ${item.topics.join(" ")} ${itemContent(item).map(blockText).join(" ")}`
            .toLocaleLowerCase()
            .includes(needle)),
    )
    .sort(
      (a, b) =>
        (timeStart(b.times[timeField]) ?? -Infinity) -
          (timeStart(a.times[timeField]) ?? -Infinity) ||
        a.id.localeCompare(b.id),
    );
}
/** Optional derived edges: never overwrite source relations or invent reply/causal links. */
export function sharedTopicRelations(
  items: CollectionItem[],
): CollectionRelation[] {
  return items.flatMap((item, i) =>
    items.slice(i + 1).flatMap((other) => {
      const evidence = [
        ...new Set(item.topics.filter((t) => other.topics.includes(t))),
      ];
      return evidence.length
        ? [
            {
              id: `shared-topic:${JSON.stringify([item.id, other.id].sort())}`,
              source: item.id,
              target: other.id,
              kind: "shared-topic",
              directed: false,
              provenance: "derived" as const,
              evidence,
            },
          ]
        : [];
    }),
  );
}
