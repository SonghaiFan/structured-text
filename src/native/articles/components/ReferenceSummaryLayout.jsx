import React from "react";
("use client");

import { useState, useRef, useEffect } from "react";
import NewsCard from "./NewsCard";

/** @param {{data:any,summary?:string,bridge?:any}} props */
export default function ReferenceSummaryLayout({ data, summary = "", bridge }) {
  const [hoveredRef, setHoveredRef] = useState(null);
  const [tooltipPosition, setTooltipPosition] = useState({ left: 0, top: 0 });
  const containerRef = useRef(null);

  useEffect(() => setHoveredRef(null), [data]);
  // Create a map of reference numbers to articles for quick lookup
  const articleMap = new Map(data.nodes.map((node) => [node.id, node]));

  const handleRefHover = (e, refNumber) => {
    if (!containerRef.current) return;

    const rect = e.target.getBoundingClientRect();
    const containerRect = containerRef.current.getBoundingClientRect();

    setHoveredRef(articleMap.get(refNumber));

    // Calculate tooltip position
    const windowWidth = window.innerWidth;
    const windowHeight = window.innerHeight;
    const tooltipWidth = 300;
    const tooltipHeight = 200; // Approximate height of the tooltip

    let left = rect.left + 20; // 20px offset from the reference
    let top = rect.bottom + 8; // 8px below the reference

    // Adjust if tooltip would go off-screen horizontally
    if (left + tooltipWidth > windowWidth - 20) {
      left = rect.right - tooltipWidth - 20;
    }

    // Adjust if tooltip would go off-screen vertically
    if (top + tooltipHeight > windowHeight - 20) {
      top = rect.top - tooltipHeight - 8; // Position above the reference
    }

    // Ensure tooltip doesn't go off the left side
    if (left < 20) {
      left = 20;
    }

    setTooltipPosition({ left, top });
  };

  const renderSummaryWithRefs = (text) => {
    // Split text by reference patterns [n]
    const parts = bridge?.segments ?? text.split(/(\[\d+\])/g);

    return parts.map((part, index) => {
      const refMatch =
        typeof part === "string"
          ? part.match(/\[(\d+)\]/)
          : part.ref
            ? [part.text, part.ref]
            : null;

      if (refMatch) {
        const refNumber = bridge ? refMatch[1] : parseInt(refMatch[1]);
        return (
          <span
            key={index}
            className="text-blue-600 cursor-pointer hover:text-blue-800"
            role="button"
            tabIndex={0}
            data-reference-target={refNumber}
            onFocus={(e) => handleRefHover(e, refNumber)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                bridge?.onChoose?.(refNumber);
              }
            }}
            onMouseEnter={(e) => handleRefHover(e, refNumber)}
            onMouseLeave={() => setHoveredRef(null)}
            onClick={() => bridge?.onChoose?.(refNumber)}
          >
            {typeof part === "string" ? part : part.text}
          </span>
        );
      }

      return (
        <span key={index}>{typeof part === "string" ? part : part.text}</span>
      );
    });
  };

  return (
    <div ref={containerRef} className="relative h-full overflow-y-auto p-8">
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Summary section */}
        <div className="prose prose-lg">
          <div className="text-gray-800 leading-relaxed">
            {renderSummaryWithRefs(summary)}
          </div>
        </div>

        {/* References section */}
        <div className="mt-12">
          <h2 className="text-2xl font-bold mb-4">References:</h2>
          <div className="space-y-2">
            {(bridge?.references ?? data.nodes).map((article) => (
              <div
                key={article.id}
                data-reference-target={article.id}
                role="button"
                tabIndex={0}
                onFocus={(e) => handleRefHover(e, article.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    bridge?.onChoose?.(article.id);
                  }
                }}
                className="flex gap-2 hover:bg-gray-100 p-2 rounded-md"
                onMouseEnter={(e) => handleRefHover(e, article.id)}
                onMouseLeave={() => setHoveredRef(null)}
                onClick={() => bridge?.onChoose?.(article.id)}
              >
                <span className="text-blue-600 cursor-pointer hover:text-blue-800">
                  [{bridge?.labels?.[article.id] ?? article.id}]
                </span>
                <span>
                  {article.title} ({article.time}): {article.content}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tooltip */}
      {hoveredRef && (
        <div
          data-reference-tooltip="true"
          className="fixed z-50 w-[300px] pointer-events-none shadow-lg"
          style={{
            left: `${tooltipPosition.left}px`,
            top: `${tooltipPosition.top}px`,
          }}
        >
          <NewsCard article={hoveredRef} variant="compact" />
        </div>
      )}
    </div>
  );
}
