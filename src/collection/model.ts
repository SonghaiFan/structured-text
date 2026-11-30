/** Semantic clock names are never substituted for one another. */
export type TimeField =
  "real_time" | "published_time" | "created_time" | "updated_time";
export type TimeValue =
  | { kind: "point"; at: number }
  | { kind: "interval"; start: number; end: number };
export type ItemTimes = Partial<Record<TimeField, TimeValue | null>>;
export interface ContentPart {
  type: string;
  text?: string;
  name?: string;
  callId?: string;
  raw?: unknown;
}
/** Optional source annotations; absence is not neutral sentiment or a topic hierarchy. */
export interface TextAnnotations {
  heading?: string;
  topicStructure?: { main: string; sub: string[] };
  sentiment?: {
    polarity: "positive" | "negative" | "neutral";
    intensity: number;
  };
}
export interface ContentBlock extends TextAnnotations {
  id: string;
  kind: "message" | "paragraph" | "event";
  role?: string;
  parentId?: string;
  times?: ItemTimes;
  topics?: string[];
  entityIds?: string[];
  parts: ContentPart[];
}
export interface CollectionItem extends TextAnnotations {
  id: string;
  kind: "thread" | "article" | "event";
  title: string;
  topics: string[];
  entityIds: string[];
  times: ItemTimes;
  content: {
    structure: "sequence" | "tree";
    blocks: ContentBlock[];
    activeLeafId?: string;
  };
  metadata?: Record<string, unknown>;
}
export interface CollectionRelation {
  id: string;
  source: string;
  target: string;
  /** e.g. references, causes, follows, shared-topic. No implicit causality. */
  kind: string;
  directed: boolean;
  provenance: "source" | "derived";
  evidence?: string[];
}
export interface TextCollection {
  version: 1;
  items: CollectionItem[];
  entities: {
    id: string;
    name: string;
    attributes?: Record<string, unknown>;
  }[];
  relations: CollectionRelation[];
  citations?: Citation[];
}
export const TIME_LABELS: Record<TimeField, string> = {
  real_time: "Occurred",
  published_time: "Published",
  created_time: "Created",
  updated_time: "Updated",
};
export const TIME_FIELDS = Object.keys(TIME_LABELS) as TimeField[];
export const validTimestamp = (t: unknown): t is number =>
  typeof t === "number" && Number.isFinite(t) && Math.abs(t) <= 8.64e15;
export function point(at?: number): TimeValue | null {
  return validTimestamp(at) ? { kind: "point", at } : null;
}
export function timeStart(time?: TimeValue | null): number | undefined {
  return time?.kind === "point" ? time.at : time?.start;
}
export function formatTimeValue(time?: TimeValue | null): string {
  if (!time) return "Unknown time";
  return time.kind === "point"
    ? new Date(time.at).toLocaleString()
    : `${new Date(time.start).toLocaleString()} – ${new Date(time.end).toLocaleString()}`;
}
/** Only the private geometry bridge converts milliseconds to ISO strings. */
export function geometryTime(
  time?: TimeValue | null,
): string | [string, string] | null {
  if (!time) return null;
  return time.kind === "point"
    ? new Date(time.at).toISOString()
    : [new Date(time.start).toISOString(), new Date(time.end).toISOString()];
}

/** Block identities are local to their owning item. */
export type TextTarget =
  | { kind: "item"; itemId: string }
  | { kind: "block"; itemId: string; blockId: string };
export interface Citation {
  id: string;
  anchor: {
    itemId: string;
    blockId: string;
    partIndex: number;
    /** UTF-16 offsets into the original text part, half-open. */
    range: { start: number; end: number };
  };
  target: TextTarget;
}
export type ScopeSpec =
  | { level: "items"; itemIds?: readonly string[] }
  | { level: "blocks"; itemId: string };
export interface ScopeFilter {
  query?: string;
  topic?: string;
  entityId?: string;
  time?: {
    field: TimeField;
    start: number;
    end: number;
    includeUnknown?: boolean;
  };
}
