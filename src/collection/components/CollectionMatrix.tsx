"use client";
import React from "react";
import { ResizableGrid } from "../../native/narrative/components/ui/resizable-grid";
import { CollectionToolbar } from "./collection-context";
import { CollectionReader } from "./CollectionReader";
import {
  TopicTimeline,
  TopicTracks,
  CollectionTimeline,
} from "./CollectionVisuals";
/** Original four-panel resizer; thread semantics and shared stable-ID selection. */
export function CollectionMatrix() {
  return (
    <div className="chat-matrix">
      <CollectionToolbar />
      <div className="chat-matrix-panels">
        <ResizableGrid
          topLeft={<CollectionReader />}
          topRight={<TopicTimeline />}
          bottomLeft={<TopicTracks />}
          bottomRight={<CollectionTimeline />}
        />
      </div>
    </div>
  );
}
