"use client";
import React from "react";

import NewsCard from "./NewsCard";
import { useState, useRef, useEffect } from "react";
import ActionIndicator from "./ActionIndicator";
import { useCore } from "../contexts/CoreContext";
import { ANIMATION } from "../utils/layoutConstants";

/** @param {{data:any,mode?:string,bridge?:any}} props */
export default function ScrollNews({
  data,
  mode = "default",
  bridge = undefined,
}) {
  const [activeIndex, setActiveIndex] = useState(() =>
    bridge?.followSelection
      ? Math.max(
          0,
          data.nodes.findIndex((n) => n.id === bridge.selectedId),
        )
      : 0,
  );
  const scrollContainerRef = useRef(null);
  const { setActiveArticle } = useCore();
  const articleRefs = useRef([]);
  const lastIntersectingRef = useRef(null);

  const userScrolling = useRef(false);
  useEffect(() => {
    if (!bridge?.followSelection) return;
    const i = data.nodes.findIndex((n) => n.id === bridge.selectedId);
    const container = scrollContainerRef.current,
      node = articleRefs.current[i];
    if (i < 0 || !container || !node) return;
    // User scrolling already positions this page; do not feed selection back into scrolling.
    if (userScrolling.current && i === activeIndex) return;
    userScrolling.current = false;
    setActiveIndex(i);
    container.scrollTop +=
      node.getBoundingClientRect().top - container.getBoundingClientRect().top;
  }, [bridge?.selectedId, bridge?.followSelection, data.nodes]);
  // Update active article whenever activeIndex changes

  useEffect(() => {
    if (!bridge) setActiveArticle(data.nodes[activeIndex]);
    else if (userScrolling.current && data.nodes[activeIndex])
      bridge.onChoose(data.nodes[activeIndex]);
  }, [activeIndex, data.nodes, setActiveArticle]);

  // Enhanced Intersection Observer setup
  useEffect(() => {
    const options = {
      root: scrollContainerRef.current,
      // Use multiple thresholds for better detection
      threshold: [0, 0.25, 0.5, 0.75, 1],
      rootMargin: "-10% 0px", // Slightly reduced margin for better accuracy
    };

    const observer = new IntersectionObserver((entries) => {
      // Sort entries by intersection ratio to find the most visible article
      if (bridge && !userScrolling.current) return;
      const visibleEntries = entries
        .filter((entry) => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

      if (visibleEntries.length > 0) {
        const mostVisible = visibleEntries[0];
        const index = articleRefs.current.findIndex(
          (ref) => ref === mostVisible.target,
        );

        // Only update if we have a valid index and it's different from current
        if (index !== -1 && index !== activeIndex) {
          setActiveIndex(index);
          lastIntersectingRef.current = mostVisible.target;
        }
      } else if (lastIntersectingRef.current) {
        // If no entries are intersecting, use scroll position to determine direction
        const container = scrollContainerRef.current;
        const scrollPosition = container.scrollTop;
        const containerHeight = container.clientHeight;

        // Check if we're near the bottom or top
        if (scrollPosition + containerHeight >= container.scrollHeight - 50) {
          // Near bottom - select last article
          setActiveIndex(data.nodes.length - 1);
        } else if (scrollPosition <= 50) {
          // Near top - select first article
          setActiveIndex(0);
        }
      }
    }, options);

    // Observe all article elements
    articleRefs.current.forEach((ref) => {
      if (ref) observer.observe(ref);
    });

    return () => observer.disconnect();
  }, [activeIndex, data.nodes.length]);

  return (
    <div className="relative h-full flex overflow-y-scroll scrollbar-hide">
      {/* Main content with hidden scrollbar */}
      <div
        ref={scrollContainerRef}
        data-flash-scroll="true"
        onWheel={() => {
          userScrolling.current = true;
        }}
        onTouchMove={() => {
          userScrolling.current = true;
        }}
        onKeyDown={(e) => {
          if (["ArrowDown", "ArrowUp", "PageDown", "PageUp"].includes(e.key))
            userScrolling.current = true;
        }}
        className="h-full flex-1 overflow-y-auto snap-y snap-mandatory scrollbar-hide"
      >
        {data.nodes.map((article, index) => (
          <div
            key={article.id}
            className="min-h-full py-4 flex flex-col items-start justify-center snap-center  p-8 "
            ref={(el) => (articleRefs.current[index] = el)}
          >
            {bridge ? (
              bridge.renderCard(article)
            ) : (
              <NewsCard article={article} />
            )}
          </div>
        ))}
      </div>

      {/* Only show scroll indicators in default mode */}
      {mode !== "pure" && (
        <>
          <div className="absolute right-4 top-1/2 -translate-y-1/2 flex flex-col gap-2">
            {data.nodes.map((_, index) => (
              <div
                key={index}
                role="button"
                tabIndex={0}
                aria-label={`第 ${index + 1} 页`}
                aria-pressed={index === activeIndex}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    e.currentTarget.click();
                  }
                }}
                className={`w-2 h-2 rounded-full cursor-pointer transition-all duration-200 ${
                  index === activeIndex
                    ? "bg-blue-500 scale-125"
                    : "bg-gray-300 hover:bg-gray-400"
                }`}
                onClick={() => {
                  userScrolling.current = false;
                  setActiveIndex(index);
                  bridge?.onChoose(data.nodes[index]);
                  scrollContainerRef.current.scrollTo({
                    top:
                      scrollContainerRef.current.scrollTop +
                      articleRefs.current[index].getBoundingClientRect().top -
                      scrollContainerRef.current.getBoundingClientRect().top,
                    behavior: "smooth",
                    duration: ANIMATION.DURATION,
                  });
                }}
              />
            ))}
          </div>
          <ActionIndicator type="_scroll" containerRef={scrollContainerRef} />
        </>
      )}
    </div>
  );
}
