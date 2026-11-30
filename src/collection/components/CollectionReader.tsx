"use client";
import React, { useEffect, useRef } from "react";
import { itemContent, blockText, itemPreview } from "../selectors";
import { TIME_FIELDS, TIME_LABELS, formatTimeValue } from "../model";

import { useCollection } from "./collection-context";
export function CollectionReader() {
  const { items, relations, selectedId, select, branches, setBranches } =
    useCollection();
  const refs = useRef(new Map<string, HTMLElement>());
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const container = scrollRef.current;
    const item = selectedId ? refs.current.get(selectedId) : null;
    if (container && item) container.scrollTo({
      top: container.scrollTop + item.getBoundingClientRect().top - container.getBoundingClientRect().top - 12,
      behavior: "smooth",
    });
  }, [selectedId, items]);
  return (
    <section className="chat-pane">
      <header>
        <h2>Items & content</h2>
        <span>{items.length} items</span>
      </header>
      <div className="chat-pane-scroll" ref={scrollRef}>
        {!items.length && (
          <p className="chat-empty">
            No matching items. Adjust search or topic.
          </p>
        )}
        {items.map((t) => {
          const active = selectedId === t.id;
          const convo = t.content;
          const leaves =
            convo.structure === "tree"
              ? convo.blocks.filter(
                  (m) => !convo.blocks.some((other) => other.parentId === m.id),
                )
              : [];
          const messages = convo
            ? itemContent(t, branches[t.id] ?? convo.activeLeafId)
            : [];
          return (
            <article
              key={t.id}
              ref={(el) => {
                if (el) refs.current.set(t.id, el);
                else refs.current.delete(t.id);
              }}
              className={`chat-thread ${active ? "is-selected" : ""}`}
            >
              <button
                className="chat-thread-heading"
                aria-expanded={active}
                onClick={() => select(active ? null : t.id)}
              >
                <strong>{t.title}</strong>
                <span>
                  {t.kind} · {t.topics.join(" · ") || "Unclassified"}
                </span>
                <small>
                  {TIME_FIELDS.filter((f) => Object.hasOwn(t.times, f)).map(
                    (f) => (
                      <span key={f}>
                        {TIME_LABELS[f]} {formatTimeValue(t.times[f])} ·{" "}
                      </span>
                    ),
                  )}
                </small>
              </button>
              {active ? (
                <>
                  <div className="chat-thread-meta">
                    {convo.blocks.length
                      ? `${convo.blocks.length} content blocks${convo.structure === "tree" ? ` across ${leaves.length} branch endpoint(s)` : ""}`
                      : "Content not loaded"}
                  </div>
                  {leaves.length > 1 && (
                    <label className="chat-branch">
                      Reply branch
                      <select
                        aria-label={`Reply branch for ${t.title}`}
                        value={branches[t.id] ?? convo?.activeLeafId}
                        onChange={(e) =>
                          setBranches((previous) => ({
                            ...previous,
                            [t.id]: e.target.value,
                          }))
                        }
                      >
                        {leaves.map((m, i) => (
                          <option key={m.id} value={m.id}>
                            Branch {i + 1} · {blockText(m).slice(0, 70)}
                          </option>
                        ))}
                      </select>
                    </label>
                  )}
                  {relations.some(
                    (r) => r.source === t.id || r.target === t.id,
                  ) && (
                    <details className="chat-thread-meta">
                      <summary>Relationships</summary>
                      <ul>
                        {relations
                          .filter((r) => r.source === t.id || r.target === t.id)
                          .map((r) => (
                            <li key={r.id}>
                              {r.kind} · {r.provenance} ·{" "}
                              {r.directed
                                ? r.source === t.id
                                  ? "outgoing →"
                                  : "incoming ←"
                                : "undirected ↔"}{" "}
                              <button
                                onClick={() =>
                                  select(
                                    r.source === t.id ? r.target : r.source,
                                  )
                                }
                              >
                                {
                                  items.find(
                                    (i) =>
                                      i.id ===
                                      (r.source === t.id ? r.target : r.source),
                                  )?.title
                                }
                              </button>
                              {r.evidence?.length
                                ? ` (${r.evidence.join(", ")})`
                                : ""}
                            </li>
                          ))}
                      </ul>
                    </details>
                  )}
                  {messages.map((m) => (
                    <div
                      key={m.id}
                      className={`chat-message chat-message-${m.role}`}
                    >
                      <header>
                        <strong>{m.role ?? m.kind}</strong>
                        <time>
                          {TIME_FIELDS.filter((f) => m.times?.[f])
                            .map(
                              (f) =>
                                `${TIME_LABELS[f]}: ${formatTimeValue(m.times?.[f])}`,
                            )
                            .join(" · ")}
                        </time>
                      </header>
                      {m.parts.map((p, i) => (
                        <div key={i}>
                          {p.text ? (
                            <p>{p.text}</p>
                          ) : (
                            <details>
                              <summary>
                                {p.type}
                                {p.name ? ` · ${p.name}` : ""}
                              </summary>
                              <pre>{JSON.stringify(p.raw, null, 2)}</pre>
                            </details>
                          )}
                        </div>
                      ))}
                    </div>
                  ))}
                </>
              ) : (
                <p className="chat-thread-preview">{itemPreview(t)}</p>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
export function CollectionCards({
  layout = "grid",
}: {
  layout?: "grid" | "stack";
}) {
  const { items, selectedId, select, timeField } = useCollection();
  return (
    <section className={`chat-cards chat-cards-${layout}`}>
      {!items.length && <p>No matching items.</p>}
      {items.map((t) => (
        <button
          key={t.id}
          className="chat-thread"
          aria-pressed={selectedId === t.id}
          onClick={() => select(t.id)}
        >
          <small>{formatTimeValue(t.times[timeField])}</small>
          <h3>{t.title}</h3>
          <p>{itemPreview(t)}</p>
          <span>
            {t.kind} · {t.topics.join(" · ") || "Unclassified"}
          </span>
        </button>
      ))}
    </section>
  );
}
