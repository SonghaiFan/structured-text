"use client";

import { NarrativeEvent } from "../../../../types/lite";
import { VisualizationDisplay } from "../shared/visualization-display";
import { NarrativeTopicVisual } from "./topic-visual";
import { useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../../../ui/select";
import { SHARED_CONFIG } from "../shared/visualization-config";

interface TopicDisplayProps {
  events: NarrativeEvent[];
  metadata: {
    publishDate: string;
  };
}

type TopicViewMode = "main" | "sub" | "sentiment";

export function TopicDisplay({ events, metadata }: TopicDisplayProps) {
  const [viewMode, setViewMode] = useState<TopicViewMode>("sub");

  return (
    <VisualizationDisplay
      title="Topic X Time"
      isEmpty={!events.length}
      headerContent={
        <TopicViewControl viewMode={viewMode} onChange={setViewMode} />
      }
    >
      <NarrativeTopicVisual
        events={events}
        viewMode={viewMode}
        metadata={metadata}
      />
    </VisualizationDisplay>
  );
}

export function TopicViewControl({
  viewMode,
  onChange,
}: {
  viewMode: TopicViewMode;
  onChange: (view: TopicViewMode) => void;
}) {
  return (
    <div
      className="flex items-center gap-2"
      style={{ height: `${SHARED_CONFIG.header.height * 0.8}px` }}
    >
      <Select
        value={viewMode}
        onValueChange={(value: TopicViewMode) => onChange(value)}
      >
        <SelectTrigger
          aria-label="主题视图"
          className="text-xs w-[160px] min-h-0"
          style={{ height: `${SHARED_CONFIG.header.height * 0.7}px` }}
        >
          <SelectValue placeholder="Select view mode" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="main" className="text-xs py-1">
            Main Topics
          </SelectItem>
          <SelectItem value="sub" className="text-xs py-1">
            Subtopics
          </SelectItem>
          <SelectItem value="sentiment" className="text-xs py-1">
            Sentiment
          </SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
