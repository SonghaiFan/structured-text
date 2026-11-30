import { createExportDemo } from "./chatgpt-export";
import {
  collectionFromChat,
  collectionFromNews,
  collectionFromNarrative,
} from "../../src/adapters/collection";
import type { TextCollection } from "../../src/collection/model";
import { createDemoHistory } from "./chat-history";
export type DemoDataset = "export" | "chat" | "articles" | "events" | "mixed";
export function createDemoCollection(kind: DemoDataset): TextCollection {
  if (kind === "export") return createExportDemo();
  const chat = collectionFromChat(createDemoHistory());
  const articles = collectionFromNews({
    articles: [
      {
        id: "news:opening",
        title: "A new reading room opens",
        text: "The reading room opened on October 8. This report was published the following day.",
        topics: ["Reading", "Design"],
        real_time: "2026-10-08T09:00:00Z",
        published_time: "2026-10-09T08:00:00Z",
      },
      {
        id: "news:workshop",
        title: "Two days of community design",
        text: "The workshop ran on October 12–13; this article was published on October 15. The event interval and publication date are separate.",
        topics: ["Design", "Research"],
        real_time: ["2026-10-12T09:00:00Z", "2026-10-13T17:00:00Z"],
        published_time: "2026-10-15T10:00:00Z",
      },
      {
        id: "news:followup",
        title: "What readers changed",
        text: "A follow-up article references the opening report. The date of the changes was not recorded.",
        topics: ["Reading", "Research"],
        real_time: null,
        published_time: "2026-10-22T08:00:00Z",
      },
    ],
    relations: [
      {
        id: "news:citation",
        source: "news:followup",
        target: "news:opening",
        kind: "references",
        directed: true,
      },
    ],
  });
  const events = collectionFromNarrative(
    {
      metadata: {
        title: "Reading room project",
        publishDate: "2026-10-20T08:00:00Z",
      },
      events: [
        {
          index: 1,
          text: "Volunteers prepare the reading room.",
          short_text: "Room preparation",
          temporal_anchoring: {
            real_time: ["2026-10-06T09:00:00Z", "2026-10-07T17:00:00Z"],
            narrative_time: 1,
          },
          entities: [{ id: "volunteers", name: "Volunteers" }],
          topic: { main_topic: "Design", sub_topic: ["Reading"] },
        },
        {
          index: 2,
          text: "The room opens to readers.",
          short_text: "Opening day",
          temporal_anchoring: {
            real_time: "2026-10-08T09:00:00Z",
            narrative_time: 2,
          },
          entities: [{ id: "volunteers", name: "Volunteers" }],
          topic: { main_topic: "Reading", sub_topic: [] },
        },
        {
          index: 3,
          text: "Readers discuss layout changes. The occurrence date is unknown.",
          short_text: "Reader feedback",
          temporal_anchoring: { real_time: null, narrative_time: 3 },
          entities: [],
          topic: { main_topic: "Research", sub_topic: ["Design"] },
        },
      ],
    },
    "reading-room",
  );
  events.relations.push({
    id: "event:sequence",
    source: "reading-room:event:1",
    target: "reading-room:event:2",
    kind: "precedes",
    directed: true,
    provenance: "source",
  });
  if (kind === "chat") return chat;
  if (kind === "articles") return articles;
  if (kind === "events") return events;
  return {
    version: 1,
    items: [...chat.items, ...articles.items, ...events.items],
    entities: events.entities,
    relations: [...articles.relations, ...events.relations],
  };
}
