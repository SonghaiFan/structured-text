"use client";
import React from "react";
import type {ChatMessage} from "../adapters/chat/model";
export function ChatReader({
  messages,
  selectedId,
  onSelect,
  onNode,
  targetKeyFor,
  renderPart,
}: {
  messages: ChatMessage[];
  selectedId?: string;
  onSelect?: (id: string) => void;
  onNode?: (id: string, node: HTMLElement | null) => void;
  targetKeyFor?: (id: string) => string;
  renderPart?: (message: ChatMessage, index: number) => React.ReactNode;
}) {
  return (
    <div style={{ height: "100%", overflow: "auto", padding: 16 }}>
      {messages.map((m) => (
        <article
          key={m.id}
          ref={(node) => onNode?.(m.id, node)}
          data-target={targetKeyFor?.(m.id)}
          data-selected={selectedId === m.id}
          style={{
            borderLeft: `3px solid ${selectedId === m.id ? "#2563eb" : "#e5e5e5"}`,
            padding: 12,
            marginBottom: 12,
          }}
        >
          <button
            aria-label={`选择 ${m.id}`}
            aria-pressed={selectedId === m.id}
            onClick={() => onSelect?.(m.id)}
            style={{ fontWeight: 600 }}
          >
            {m.role} · {m.id}
          </button>
          {m.parts.map((p, i) =>
            renderPart ? (
              renderPart(m, i)
            ) : p.text !== undefined &&
              ["text", "input_text", "output_text"].includes(p.type) ? (
              <p
                key={i}
                style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
              >
                {p.text}
              </p>
            ) : (
              <details key={i}>
                <summary>
                  {p.type}
                  {p.name ? ` · ${p.name}` : ""}
                  {p.callId ? ` · ${p.callId}` : ""}
                </summary>
                <pre
                  style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}
                >
                  {JSON.stringify(p.raw, null, 2)}
                </pre>
              </details>
            ),
          )}
        </article>
      ))}
    </div>
  );
}
