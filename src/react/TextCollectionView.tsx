"use client";
import "./register-transitions";
import React from "react";
import { TopicEditor } from "../collection/components/TopicEditor";
import {
  CollectionBridge,
  CollectionToolbar,
} from "../collection/components/collection-context";
import {
  CollectionReader,
  CollectionCards,
} from "../collection/components/CollectionReader";
import { CollectionGraph } from "../collection/components/CollectionGraph";
import { CollectionMatrix } from "../collection/components/CollectionMatrix";
import { type TimeField } from "../collection/model";
export interface TextCollectionViewProps {
  onTopicsChange?: (id: string, topics: string[]) => void;
  mode?: "reader" | "cards" | "graph" | "matrix";
  timeField?: TimeField;
  height?: number;
}
/** Preserve the original collection/history UI with the unified provider as its only state owner. */
export function TextCollectionView({
  mode = "matrix",
  timeField = "real_time",
  height = 700,
  onTopicsChange,
}: TextCollectionViewProps) {
  return (
    <CollectionBridge timeField={timeField}>
      <section
        className="chat-components st-original"
        data-native-collection={mode}
        style={{ height }}
      >
        {mode === "matrix" ? (
          <CollectionMatrix />
        ) : (
          <>
            <CollectionToolbar />
            {mode === "reader" ? (
              <CollectionReader />
            ) : mode === "cards" ? (
              <CollectionCards />
            ) : (
              <CollectionGraph />
            )}
          </>
        )}
        {onTopicsChange && <TopicEditor onChange={onTopicsChange} />}
      </section>
    </CollectionBridge>
  );
}
