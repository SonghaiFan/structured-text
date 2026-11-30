"use client";
import "./register-transitions";
import { chatMessage } from "./bridges/reading";
import React, { useMemo, useState } from "react";
import { ConversationPanels } from "../chat/ChatExplorer";
import { CoreContext } from "../native/articles/contexts/CoreContext";
import { useText, useTextScope } from "./text-context";
import type { ChatConversation } from "../adapters/chat/model";
export interface TextConversationProps {
  height?: number;
}
export function TextConversation({ height = 700 }: TextConversationProps) {
  const { index, selection, select, activeLeafByItem, setActiveLeaf } =
      useText(),
    { spec, targets } = useTextScope({ branches: "all" });
  if (spec.level !== "blocks")
    throw Error("TextConversation requires tree blocks scope");
  const item = index.resolve({ kind: "item", itemId: spec.itemId }).item;
  if (item.content.structure !== "tree")
    throw Error("TextConversation requires tree blocks scope");
  const conversation = useMemo<ChatConversation>(
    () => ({
      id: item.id,
      title: item.title,
      format: "chatgpt-export",
      warnings: [],
      activeLeafId: item.content.activeLeafId,
      messages: item.content.blocks.map(chatMessage),
    }),
    [item],
  );
  const signature = JSON.stringify(targets),
    ids = useMemo(
      () =>
        new Set(
          targets.flatMap((t) => (t.kind === "block" ? [t.blockId] : [])),
        ),
      [signature],
    );
  const [positions, setPositions] = useState(new Map());
  const current = activeLeafByItem[item.id] ?? index.initialLeaf(item.id);
  const leaf =
    selection?.kind === "block" && selection.itemId === item.id
      ? (index.branchFor(selection, current).activeLeafId ?? current)
      : current;
  const id =
    selection?.kind === "block" && selection.itemId === item.id
      ? selection.blockId
      : null;
  return (
    <section data-native-conversation="true" style={{ height }}>
      <CoreContext.Provider
        value={{
          activeArticle: id ? { id } : null,
          setActiveArticle: (n: { id: string } | null) =>
            select(
              n ? { kind: "block", itemId: item.id, blockId: n.id } : null,
            ),
          articlePositions: positions,
          setArticlePositions: setPositions,
        }}
      >
        <ConversationPanels
          conversation={conversation}
          bridge={{
            leaf,
            visibleIds: ids,
            onLeaf: (next) => {
              const resolved = index.branchFor(
                { kind: "block", itemId: item.id, blockId: next },
                leaf,
              ).activeLeafId;
              if (resolved) setActiveLeaf(item.id, resolved);
            },
          }}
        />
      </CoreContext.Provider>
    </section>
  );
}
