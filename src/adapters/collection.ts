import type { ChatHistory } from "./chat/history";
import type { ArticleGraph, Narrative, Dataset } from "./source-types";
import {
  point,
  type TextCollection,
  type TimeField,
  type TimeValue,
  type CollectionRelation,
  type CollectionItem,
} from "../collection/model";
import { validateCollection } from "../collection/validate";
const textPart = (text: string) => [{ type: "text", text }];
/** Numeric normalized values are milliseconds. Source adapters must convert seconds before calling. */
function sourceTime(value: unknown): TimeValue | null {
  if (Array.isArray(value) && value.length === 2) {
    const start = sourceTime(value[0]),
      end = sourceTime(value[1]);
    return start?.kind === "point" && end?.kind === "point"
      ? { kind: "interval", start: start.at, end: end.at }
      : null;
  }
  return point(
    typeof value === "string"
      ? Date.parse(value)
      : typeof value === "number"
        ? value
        : undefined,
  );
}
export function collectionFromChat(history: ChatHistory): TextCollection {
  return validateCollection({
    version: 1,
    entities: [],
    relations: [],
    items: history.threads.map((t) => ({
      id: t.id,
      kind: "thread",
      title: t.title,
      topics: [...t.topics],
      entityIds: [],
      times: {
        created_time: point(t.createdAt),
        updated_time: point(t.updatedAt),
      },
      content: {
        structure: "tree",
        activeLeafId: t.conversation?.activeLeafId,
        blocks: (t.conversation?.messages ?? []).map((m) => ({
          id: m.id,
          kind: "message",
          role: m.role,
          parentId: m.parentId,
          times: { created_time: point(m.createdAt) },
          parts: structuredClone(m.parts),
        })),
      },
      metadata: {
        format: t.conversation?.format,
        warnings: [...history.warnings, ...(t.conversation?.warnings ?? [])],
      },
    })),
  });
}
/** The legacy graph's unqualified time and links require explicit source semantics. */
export function collectionFromArticles(
  input: ArticleGraph,
  semantics: { timeField: TimeField; relationKind: string; directed: boolean },
): TextCollection {
  return validateCollection({
    version: 1,
    entities: [],
    items: input.nodes.map((n) => ({
      id: String(n.id),
      kind: "article",
      title: n.title,
      topics: [],
      entityIds: [],
      times: { [semantics.timeField]: sourceTime(n.time) },
      content: {
        structure: "sequence",
        blocks: [
          { id: `${n.id}:body`, kind: "paragraph", parts: textPart(n.content) },
        ],
      },
    })),
    relations: input.links.map((l, i) => ({
      id: `source:${i}`,
      source: String(l.source),
      target: String(l.target),
      kind: semantics.relationKind,
      directed: semantics.directed,
      provenance: "source",
    })),
  });
}
export function collectionFromNarrative(
  input: Narrative,
  documentId = "narrative",
): TextCollection {
  const entities = new Map<string, TextCollection["entities"][number]>();
  const items: CollectionItem[] = input.events.map((event) => {
    event.entities.forEach((e) =>
      entities.set(e.id, {
        id: e.id,
        name: e.name,
        attributes: structuredClone(e),
      }),
    );
    return {
      id: `${documentId}:event:${event.index}`,
      kind: "event",
      title: event.lead_title ?? event.short_text ?? event.text,
      topics: event.topic
        ? [...new Set([event.topic.main_topic, ...event.topic.sub_topic])]
        : [],
      heading: typeof event.lead_title === "string" && event.lead_title.trim() ? event.lead_title : undefined,
      topicStructure: event.topic
        ? { main: event.topic.main_topic, sub: [...event.topic.sub_topic] }
        : undefined,
      sentiment: event.topic?.sentiment
        ? {
            ...event.topic.sentiment,
            polarity: event.topic.sentiment.polarity as NonNullable<
              CollectionItem["sentiment"]
            >["polarity"],
          }
        : undefined,
      entityIds: event.entities.map((e) => e.id),
      times: {
        real_time: sourceTime(event.temporal_anchoring.real_time),
        published_time: sourceTime(input.metadata.publishDate),
      },
      content: {
        structure: "sequence",
        blocks: [
          {
            id: String(event.index),
            kind: "event",
            parts: textPart(event.text),
          },
        ],
      },
      metadata: {
        documentId,
        narrativeOrder: event.temporal_anchoring.narrative_time,
        source: structuredClone(event),
      },
    };
  });
  return validateCollection({
    version: 1,
    items,
    entities: [...entities.values()],
    relations: [],
  });
}
/** Explicit granularity prevents treating paragraphs as articles or thread messages as threads. */
export function collectionFromDataset(
  data: Dataset,
  options: {
    unit: "article" | "event";
    timeField: TimeField;
    relationKind: string;
    directed: boolean;
  },
): TextCollection {
  const owner = new Map<string, string>();
  const items: CollectionItem[] =
    options.unit === "article"
      ? data.documents.map((doc) => {
          const blocks = data.blocks
            .filter((b) => b.documentId === doc.id)
            .sort((a, b) => a.order - b.order);
          owner.set(doc.id, doc.id);
          blocks.forEach((b) => owner.set(b.id, doc.id));
          // Never invent an article date by taking the first event/paragraph date.
          return {
            id: doc.id,
            kind: "article",
            title: doc.title,
            topics: [...new Set(blocks.flatMap((b) => b.topics ?? []))],
            entityIds: [...new Set(blocks.flatMap((b) => b.entityIds ?? []))],
            times: {
              [options.timeField]: sourceTime(
                doc.metadata?.[options.timeField],
              ),
            },
            content: {
              structure: "sequence",
              blocks: blocks.map((b) => ({
                id: b.id,
                kind: "paragraph",
                times: { [options.timeField]: sourceTime(b.time) },
                parts: textPart(b.text),
              })),
            },
            metadata: structuredClone(doc.metadata),
          };
        })
      : data.blocks.map((b) => {
          owner.set(b.id, b.id);
          return {
            id: b.id,
            kind: "event",
            title: b.title ?? b.text,
            topics: [...(b.topics ?? [])],
            entityIds: [...(b.entityIds ?? [])],
            times: { [options.timeField]: sourceTime(b.time) },
            content: {
              structure: "sequence",
              blocks: [{ id: b.id, kind: "event", parts: textPart(b.text) }],
            },
            metadata: structuredClone(b.metadata),
          };
        });
  const relations: CollectionRelation[] = data.links.map((l, i) => {
    const source = owner.get(l.source),
      target = owner.get(l.target);
    if (!source || !target)
      throw new Error("Link endpoint has no item at the requested granularity");
    return {
      id: `source:${i}`,
      source,
      target,
      kind: options.relationKind,
      directed: options.directed,
      provenance: "source",
    };
  });
  return validateCollection({
    version: 1,
    items,
    entities: structuredClone(data.entities),
    relations,
  });
}

export interface NewsSource {
  articles: {
    id: string;
    title: string;
    text: string;
    topics?: string[];
    published_time?: string | null;
    real_time?: string | [string, string] | null;
  }[];
  relations: {
    id: string;
    source: string;
    target: string;
    kind: string;
    directed: boolean;
  }[];
}
/** News source timestamps are ISO strings. real_time describes the reported event, not publication. */
export function collectionFromNews(input: NewsSource): TextCollection {
  return validateCollection({
    version: 1,
    entities: [],
    items: input.articles.map((article) => ({
      id: article.id,
      kind: "article",
      title: article.title,
      topics: [...(article.topics ?? [])],
      entityIds: [],
      times: {
        real_time: sourceTime(article.real_time),
        published_time: sourceTime(article.published_time),
      },
      content: {
        structure: "sequence",
        blocks: [
          {
            id: `${article.id}:body`,
            kind: "paragraph",
            parts: textPart(article.text),
          },
        ],
      },
    })),
    relations: input.relations.map((r) => ({ ...r, provenance: "source" })),
  });
}
