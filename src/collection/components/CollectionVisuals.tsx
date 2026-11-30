"use client";
import React, { useMemo, useState, type ReactNode } from "react";
import type { NarrativeEvent } from "../../native/narrative/types/lite";
import { CenterControlContext } from "../../native/narrative/contexts/center-control-context";
import {
  TooltipProvider,
  type TooltipState,
} from "../../native/narrative/contexts/tooltip-context";
import { NarrativeTopicVisual } from "../../native/narrative/components/features/narrative/topic/topic-visual";
import { NarrativeTimeVisual } from "../../native/narrative/components/features/narrative/time/time-visual";
import { EntityVisual } from "../../native/narrative/components/features/narrative/entity/entity-visual";
import { useCollection } from "./collection-context";
import { TIME_LABELS, formatTimeValue, geometryTime } from "../model";
import { itemPreview } from "../selectors";

/** Private geometry adapter. Public components accept history via the provider. */
function VisualBridge({
  kind,
  children,
}: {
  kind: "topics" | "tracks" | "time";
  children: (events: NarrativeEvent[]) => ReactNode;
}) {
  const { data, items, selectedId, select, timeField } = useCollection();
  const [picked, setPicked] = useState<number | null>(null);
  const projection = useMemo(() => {
    // Topic occurrences have distinct geometry IDs but map to the same stable thread ID.
    let index = 0;
    const ids = new Map<string, number>();
    data.items.forEach((t) =>
      (kind === "topics"
        ? t.topics.length
          ? [...new Set(t.topics)]
          : ["Unclassified"]
        : [""]
      ).forEach((topic) => ids.set(JSON.stringify([t.id, topic]), ++index)),
    );
    const toThread = new Map<number, string>();
    const events = items.flatMap((t, row) =>
      (kind === "topics"
        ? t.topics.length
          ? [...new Set(t.topics)]
          : ["Unclassified"]
        : [""]
      ).map((topic) => {
        const id = ids.get(JSON.stringify([t.id, topic]))!;
        toThread.set(id, t.id);
        return {
          index: id,
          text: itemPreview(t),
          short_text: t.title,
          lead_title: t.title,
          temporal_anchoring: {
            narrative_time: row + 1,
            real_time: geometryTime(t.times[timeField]),
          },
          entities: [...new Set(t.topics)].map((label) => ({
            id: label,
            name: label,
          })),
          topic: {
            main_topic: topic,
            sub_topic: [],
            sentiment: { polarity: "neutral" as const, intensity: 0 },
          },
        };
      }),
    );
    return { events, toThread };
  }, [data, items, kind, timeField]);
  const selectedEventId =
    picked !== null && projection.toThread.get(picked) === selectedId
      ? picked
      : ([...projection.toThread].find(([, id]) => id === selectedId)?.[0] ??
        null);
  const context = useMemo(
    () => ({
      selectedEventId,
      setSelectedEventId: (id: number | null) => {
        setPicked(id);
        select(id === null ? null : (projection.toThread.get(id) ?? null));
      },
    }),
    [selectedEventId, projection, select],
  );
  const tooltip = (state: TooltipState) => {
    if (!state.visible || !state.position) return null;
    const thread = data.items.find(
      (t) => t.id === projection.toThread.get(state.event?.index ?? -1),
    );
    return (
      <div
        className="chat-visual-tooltip"
        style={{
          left: Math.max(
            8,
            Math.min(state.position.x + 12, window.innerWidth - 310),
          ),
          top: Math.max(
            8,
            Math.min(state.position.y + 12, window.innerHeight - 180),
          ),
        }}
      >
        <strong>{thread?.title ?? state.entity?.name ?? "Topic"}</strong>
        {thread && (
          <>
            <p>{thread.topics.join(" · ") || "Unclassified"}</p>
            <p>
              {TIME_LABELS[timeField]}:{" "}
              {formatTimeValue(thread.times[timeField])}
            </p>
          </>
        )}
      </div>
    );
  };
  const unknown = items.filter((t) => !t.times[timeField]);
  const events =
    kind === "tracks"
      ? projection.events
      : projection.events.filter(
          (e) => e.temporal_anchoring.real_time !== null,
        );
  return (
    <CenterControlContext.Provider value={context}>
      <TooltipProvider renderTooltip={tooltip}>
        <div className="chat-visual-body">
          {events.length ? (
            children(events)
          ) : (
            <p className="chat-empty">
              {kind === "tracks"
                ? "No matching items."
                : "No dated items in this view."}
            </p>
          )}
        </div>
        {kind !== "tracks" && unknown.length > 0 && (
          <div className="chat-unknown">
            <span>Unknown time · </span>
            {unknown.map((t) => (
              <button key={t.id} onClick={() => select(t.id)}>
                {t.title}
              </button>
            ))}
          </div>
        )}
      </TooltipProvider>
    </CenterControlContext.Provider>
  );
}
function Pane({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="chat-pane">
      <header>
        <h2>{title}</h2>
        <small>{description}</small>
      </header>
      {children}
    </section>
  );
}
export function TopicTracks() {
  return (
    <Pane
      title="Topics × items"
      description="Select, pin and reorder topic tracks"
    >
      <VisualBridge kind="tracks">
        {(events) => (
          <EntityVisual
            events={events}
            selectedAttribute="name"
            rowAxisLabel="Item order"
            minColumnWidth={76}
            minHeight={240}
          />
        )}
      </VisualBridge>
    </Pane>
  );
}
export function TopicTimeline() {
  return (
    <Pane
      title="Topics over time"
      description="Every topic label · expand nearby items"
    >
      <VisualBridge kind="topics">
        {(events) => (
          <NarrativeTopicVisual
            events={events}
            viewMode="main"
            minRowHeight={32}
            metadata={{ publishDate: "" }}
          />
        )}
      </VisualBridge>
    </Pane>
  );
}
export function CollectionTimeline() {
  return (
    <Pane
      title="Items over time"
      description="Selected time field · points or intervals · unknown dates listed separately"
    >
      <VisualBridge kind="time">
        {(events) => (
          <NarrativeTimeVisual
            events={events}
            metadata={{ publishDate: "" }}
            showReference={false}
            minHeight={240}
          />
        )}
      </VisualBridge>
    </Pane>
  );
}
