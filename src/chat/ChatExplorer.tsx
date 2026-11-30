"use client";
import React, { useMemo, useState } from "react";
import type { ChatConversation } from "../adapters/chat/model";
import { chatBranch, messageText } from "../adapters/chat/import";
import { CoreContextProvider, useCore } from "../native/articles/contexts/CoreContext";
import DagLayout from "../native/articles/components/DagLayout";
import { ResizableGrid } from "../native/narrative/components/ui/resizable-grid";
import "d3-transition";
import {ChatReader} from "./ChatReader";
export {ChatReader} from "./ChatReader";
export function ConversationPanels({
  conversation,
  bridge,
}: {
  conversation: ChatConversation;
  bridge?: {
    leaf?: string;
    onLeaf: (id: string) => void;
    visibleIds: ReadonlySet<string>;
  };
}) {
  const { activeArticle, setActiveArticle } = useCore();
  const [localLeaf, setLocalLeaf] = useState(conversation.activeLeafId);
  const leaf = bridge ? bridge.leaf : localLeaf;
  const setLeaf = bridge ? bridge.onLeaf : setLocalLeaf;
  const scoped = bridge
    ? conversation.messages.filter((m) => bridge.visibleIds.has(m.id))
    : conversation.messages;
  const [all, setAll] = useState(false);
  const graph = useMemo(
    () => ({
      nodes: scoped.map((m) => ({
        id: m.id,
        title: `${m.role} · ${m.id}`,
        content: messageText(m),
      })),
      links: scoped
        .filter(
          (m) =>
            m.parentId && scoped.some((parent) => parent.id === m.parentId),
        )
        .map((m) => ({ source: m.parentId!, target: m.id })),
    }),
    [conversation, bridge?.visibleIds],
  );
  const branch = chatBranch(conversation, leaf);
  const visible = (all ? conversation.messages : branch).filter(
    (m) => !bridge || bridge.visibleIds.has(m.id),
  );
  const select = (id: string) =>
    setActiveArticle(graph.nodes.find((n) => n.id === id) ?? null);
  const box = (title: string, content: React.ReactNode) => (
    <section
      style={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: "white",
        border: "1px solid #e5e5e5",
      }}
    >
      <h2
        style={{
          padding: "8px 12px",
          borderBottom: "1px solid #e5e5e5",
          fontWeight: 600,
        }}
      >
        {title}
      </h2>
      <div style={{ flex: 1, minHeight: 0, overflow: "auto" }}>{content}</div>
    </section>
  );
  return (
    <div
      className="st-original"
      style={{ height: "100%", fontFamily: "system-ui", fontSize: 13 }}
    >
      <ResizableGrid
        topLeft={box(
          "Conversation",
          <>
            <div style={{ padding: 12 }}>
              <label>
                Branch ending{" "}
                <select
                  value={leaf}
                  onChange={(e) => {
                    setLeaf(e.target.value);
                    select(e.target.value);
                  }}
                >
                  {conversation.messages.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.role} · {m.id}
                    </option>
                  ))}
                </select>
              </label>
              <label style={{ display: "block" }}>
                <input
                  type="checkbox"
                  checked={all}
                  onChange={(e) => setAll(e.target.checked)}
                />{" "}
                Show all branches
              </label>
            </div>
            <ChatReader
              messages={visible}
              selectedId={String(activeArticle?.id ?? "")}
              onSelect={select}
            />
          </>,
        )}
        topRight={box(
          "Reply graph",
          <DagLayout data={graph} clickable showTooltip direction="vertical" />,
        )}
        bottomLeft={box(
          "Participants",
          <div style={{ padding: 16 }}>
            {[...new Set(scoped.map((m) => m.role))].map((role) => (
              <section key={role}>
                <h3>{role}</h3>
                {scoped
                  .filter((m) => m.role === role)
                  .map((m) => (
                    <button
                      key={m.id}
                      onClick={() => select(m.id)}
                      style={{
                        padding: 8,
                        margin: 4,
                        border: "1px solid #ddd",
                        background:
                          activeArticle?.id === m.id ? "#dbeafe" : "white",
                      }}
                    >
                      {m.id}
                    </button>
                  ))}
              </section>
            ))}
          </div>,
        )}
        bottomRight={box(
          "Tool calls & structured content",
          <ChatReader
            messages={scoped.filter((m) =>
              m.parts.some(
                (p) =>
                  p.type !== "text" &&
                  p.type !== "input_text" &&
                  p.type !== "output_text",
              ),
            )}
            selectedId={String(activeArticle?.id ?? "")}
            onSelect={select}
          />,
        )}
      />
    </div>
  );
}
export function ChatExplorer({
  conversation,
}: {
  conversation: ChatConversation;
}) {
  return (
    <CoreContextProvider key={conversation.id}>
      <ConversationPanels conversation={conversation} />
    </CoreContextProvider>
  );
}
