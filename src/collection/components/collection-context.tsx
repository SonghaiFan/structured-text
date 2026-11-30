"use client";
import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { useText, useTextScope } from "../../react/text-context";
import { sharedTopicRelations } from "../selectors";
import { TIME_FIELDS, TIME_LABELS, type TimeField } from "../model";

/** Presentation bridge only. Identity, filters and branches belong to TextProvider/TextScope. */
function useCollectionBridge(timeField: TimeField) {
  const { index, selection, select, activeLeafByItem, setActiveLeaf } =
      useText(),
    { spec, targets, filter, setFilter } = useTextScope();
  const [clock, setTimeField] = useState<TimeField | undefined>(timeField);
  useEffect(() => setTimeField(timeField), [timeField]);
  const [showSharedTopics, setShowSharedTopics] = useState(false);
  if (spec.level !== "items")
    throw Error("TextCollectionView requires items scope");
  const ids = new Set(targets.map((t) => t.itemId)),
    items = index.data.items.filter((i) => ids.has(i.id));
  const relations = [
    ...index.data.relations.filter(
      (r) => ids.has(r.source) && ids.has(r.target),
    ),
    ...(showSharedTopics ? sharedTopicRelations(items) : []),
  ];
  const selected = index.data.items.find((i) => i.id === selection?.itemId);
  const value = {
    data: index.data,
    items,
    relations,
    selected,
    selectedId: selected?.id ?? null,
    select: (next: React.SetStateAction<string | null>) => {
      const id =
        typeof next === "function" ? next(selection?.itemId ?? null) : next;
      select(id ? { kind: "item", itemId: id } : null);
    },
    branches: activeLeafByItem,
    setBranches: (next: React.SetStateAction<Record<string, string>>) => {
      const branches =
        typeof next === "function" ? next(activeLeafByItem) : next;
      Object.entries(branches).forEach(([id, leaf]) => setActiveLeaf(id, leaf));
    },
    query: filter.query ?? "",
    setQuery: (q: React.SetStateAction<string>) =>
      setFilter({
        ...filter,
        query: typeof q === "function" ? q(filter.query ?? "") : q,
      }),
    topic: filter.topic ?? "",
    setTopic: (t: React.SetStateAction<string>) =>
      setFilter({
        ...filter,
        topic:
          (typeof t === "function" ? t(filter.topic ?? "") : t) || undefined,
      }),
    timeField: clock ?? timeField,
    setTimeField,
    timeFields: TIME_FIELDS.filter((f) =>
      index.data.items.some((i) => Object.hasOwn(i.times, f)),
    ),
    showSharedTopics,
    setShowSharedTopics,
  };
  return value;
}
const CollectionContext = createContext<ReturnType<
  typeof useCollectionBridge
> | null>(null);
export function CollectionBridge({
  children,
  timeField = "real_time",
}: {
  children: ReactNode;
  timeField?: TimeField;
}) {
  const value = useCollectionBridge(timeField);
  return (
    <CollectionContext.Provider value={value}>
      {children}
    </CollectionContext.Provider>
  );
}
export function useCollection() {
  const state = useContext(CollectionContext);
  if (!state)
    throw new Error(
      "Collection renderer requires CollectionBridge inside TextProvider and TextScope",
    );
  return state;
}
export function CollectionToolbar() {
  const {
    data,
    items,
    query,
    setQuery,
    topic,
    setTopic,
    timeField,
    setTimeField,
    timeFields,
    selectedId,
    select,
    showSharedTopics,
    setShowSharedTopics,
  } = useCollection();
  const topics = [...new Set(data.items.flatMap((i) => i.topics))].sort();
  return (
    <div className="chat-controls">
      <label>
        Search items
        <input
          aria-label="Search items"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Title, content or topic"
        />
      </label>
      <label>
        Topic
        <select
          aria-label="Filter topic"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
        >
          <option value="">All topics</option>
          {topics.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
      </label>
      <label>
        Time axis
        <select
          aria-label="Time axis"
          value={timeField}
          onChange={(e) => setTimeField(e.target.value as TimeField)}
        >
          {[...new Set([...timeFields, timeField])].map((f) => (
            <option key={f} value={f}>
              {TIME_LABELS[f]} · {f}
            </option>
          ))}
        </select>
      </label>
      <label className="collection-relation-toggle">
        <input
          type="checkbox"
          checked={showSharedTopics}
          onChange={(e) => setShowSharedTopics(e.target.checked)}
        />
        Shared-topic links
      </label>
      <span>
        {items.length} / {data.items.length} items
      </span>
      {selectedId && (
        <button onClick={() => select(null)}>Clear selection</button>
      )}
    </div>
  );
}
