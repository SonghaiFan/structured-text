"use client";
import React from "react";
import { useCollection } from "./collection-context";
export function TopicEditor({
  onChange,
}: {
  onChange: (id: string, topics: string[]) => void;
}) {
  const { selected } = useCollection();
  if (!selected) return null;
  return (
    <label className="chat-controls">
      Edit topics for {selected.title}
      <input
        key={selected.id + JSON.stringify(selected.topics)}
        defaultValue={selected.topics.join(", ")}
        onBlur={(e) =>
          onChange(selected.id, [
            ...new Set(
              e.target.value
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean),
            ),
          ])
        }
      />
    </label>
  );
}
