export interface Entity {
  id: string;
  name: string;
  attributes?: Record<string, unknown>;
}
export interface Block {
  id: string;
  documentId: string;
  text: string;
  order: number;
  title?: string;
  metadata?: Record<string, unknown>;
  entityIds?: string[];
  topics?: string[];
  time?: string | [string, string] | null;
  sentiment?: { polarity: string; intensity: number };
}
export interface Dataset {
  version: 1;
  documents: {
    id: string;
    title: string;
    metadata?: Record<string, unknown>;
  }[];
  blocks: Block[];
  entities: Entity[];
  links: { source: string; target: string }[];
}
export interface ArticleGraph {
  nodes: {
    id: string | number;
    title: string;
    content: string;
    time?: string;
  }[];
  links: { source: string | number; target: string | number }[];
}
export interface Narrative {
  metadata: { title: string; [key: string]: unknown };
  events: {
    index: number;
    text: string;
    short_text?: string;
    lead_title?: string;
    temporal_anchoring: {
      real_time: string | [string, string] | null;
      narrative_time: number;
    };
    entities: { id: string; name: string; [key: string]: unknown }[];
    topic?: {
      main_topic: string;
      sub_topic: string[];
      sentiment?: { polarity: string; intensity: number };
    };
  }[];
}
