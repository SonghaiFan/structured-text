import React from "react";
("use client");

import { useRef, useEffect, useState } from "react";
import { useCore } from "../contexts/CoreContext";
import DagLayout from "./DagLayout";
import NewsCard from "./NewsCard";
import ActionIndicator from "./ActionIndicator";
import { ANIMATION } from "../utils/layoutConstants";

/** @param {{data:any,summary?:string,bridge?:any}} props */
export default function MapReferenceSummaryLayout({
  data,
  summary = "",
  bridge,
}) {
  const scrollContainerRef = useRef(null);
  const minimapRef = useRef(null);
  const containerRef = useRef(null);
  const { activeArticle, setActiveArticle } = useCore();
  const [minimapHeight, setMinimapHeight] = useState(0);
  const [tooltipPosition, setTooltipPosition] = useState({ left: 0, top: 0 });
  const [hoveredRef, setHoveredRef] = useState(null);

  // Add refs for citations and reference list items
  const citationRefs = useRef({});
  const referenceRefs = useRef({});

  useEffect(() => setHoveredRef(null), [data]);
  // Create a map of reference numbers to articles for quick lookup
  const articleMap = new Map(data.nodes.map((node) => [node.id, node]));

  // Track minimap height
  useEffect(() => {
    if (minimapRef.current) {
      const resizeObserver = new ResizeObserver((entries) => {
        for (const entry of entries) {
          setMinimapHeight(entry.contentRect.height);
        }
      });

      resizeObserver.observe(minimapRef.current);
      return () => resizeObserver.disconnect();
    }
  }, []);

  // Scroll to reference when active article changes
  useEffect(() => {
    if (activeArticle) {
      // Try citation first, then reference list item
      const targetRef =
        citationRefs.current[activeArticle.id] ||
        referenceRefs.current[activeArticle.id];

      if (targetRef && scrollContainerRef.current) {
        const scrollContainer = scrollContainerRef.current;
        const elementRect = targetRef.getBoundingClientRect();
        const containerRect = scrollContainer.getBoundingClientRect();

        // Calculate the scroll position to center the element
        const scrollTop =
          elementRect.top -
          containerRect.top -
          containerRect.height / 2 +
          elementRect.height / 2;

        scrollContainer.scrollTo({
          top: scrollContainer.scrollTop + scrollTop,
          behavior: "smooth",
        });

        // Highlight effect
        targetRef.classList.add("highlight-pulse");
        setTimeout(() => {
          targetRef.classList.remove("highlight-pulse");
        }, 2000);
      }
    }
  }, [activeArticle]);

  const handleRefHover = (e, refNumber) => {
    if (!containerRef.current) return;

    const rect = e.target.getBoundingClientRect();

    setHoveredRef(articleMap.get(refNumber));

    // Calculate tooltip position
    const windowWidth = window.innerWidth;
    const windowHeight = window.innerHeight;
    const tooltipWidth = 300;
    const tooltipHeight = 200;

    let left = rect.left + 20;
    let top = rect.bottom + 8;

    if (left + tooltipWidth > windowWidth - 20) {
      left = rect.right - tooltipWidth - 20;
    }

    if (top + tooltipHeight > windowHeight - 20) {
      top = rect.top - tooltipHeight - 8;
    }

    if (left < 20) {
      left = 20;
    }

    setTooltipPosition({ left, top });
  };

  const handleRefClick = (refNumber) => {
    const article = articleMap.get(refNumber);
    if (article) {
      setActiveArticle(article);
    }
  };

  const renderSummaryWithRefs = (text) => {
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
            ref={(el) => (citationRefs.current[refNumber] = el)}
            className={`
              text-blue-600 cursor-pointer hover:text-blue-800
              ${activeArticle?.id === refNumber ? "bg-blue-100 rounded px-1" : ""}
            `}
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
            onClick={() => handleRefClick(refNumber)}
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
    <div className="relative h-full flex flex-col">
      <div
        ref={minimapRef}
        className="h-[25%] min-h-[150px] border-b border-gray-200 rounded-t-lg overflow-hidden"
      >
        <DagLayout data={data} mode="mini" direction="horizontal" clickable />
      </div>

      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-y-auto scroll-smooth"
      >
        <div ref={containerRef} className="relative p-8">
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
                    ref={(el) => (referenceRefs.current[article.id] = el)}
                    className={`
                      flex gap-2 p-2 rounded-md cursor-pointer transition-colors
                      ${activeArticle?.id === article.id ? "bg-blue-50 ring-1 ring-blue-500" : "hover:bg-gray-100"}
                    `}
                    onMouseEnter={(e) => handleRefHover(e, article.id)}
                    onMouseLeave={() => setHoveredRef(null)}
                    onClick={() => setActiveArticle(article)}
                  >
                    <span className="text-blue-600 hover:text-blue-800">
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
        </div>
        <ActionIndicator type="_scroll" containerRef={scrollContainerRef} />
      </div>

      {/* Tooltip */}
      {hoveredRef && hoveredRef.id !== activeArticle?.id && (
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
