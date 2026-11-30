"use client";
import React, { type ReactNode, type CSSProperties } from "react";
export interface TextOverviewProps {
  content: ReactNode;
  overview: ReactNode;
  layout?: "split" | "stacked";
  overviewPosition?: "start" | "end";
  /** Space allocated to content, 20–80 percent; does not measure text density. */
  contentRatio?: number;
  label?: string;
  className?: string;
}
/** Stable slots: layout changes never move children between React parents. */
export function TextOverview({
  content,
  overview,
  layout = "split",
  overviewPosition = "end",
  contentRatio = 60,
  label = "文本与概览",
  className = "",
}: TextOverviewProps) {
  if (!["split", "stacked"].includes(layout))
    throw new Error("Invalid overview layout");
  if (!["start", "end"].includes(overviewPosition))
    throw new Error("Invalid overview position");
  if (!Number.isFinite(contentRatio) || contentRatio < 20 || contentRatio > 80)
    throw new Error("contentRatio must be between 20 and 80");
  return (
    <section
      className={`st-overview ${className}`}
      aria-label={label}
      data-layout={layout}
      data-position={overviewPosition}
      style={
        {
          "--st-content-ratio": `${contentRatio}fr`,
          "--st-overview-ratio": `${100 - contentRatio}fr`,
        } as CSSProperties
      }
    >
      <div className="st-overview-content">{content}</div>
      <div className="st-overview-aside">{overview}</div>
    </section>
  );
}
