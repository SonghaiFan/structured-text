import React from "react";
("use client");

import NewsCard from "./NewsCard";
import DagLayout from "./DagLayout";
import ActionIndicator from "./ActionIndicator";
import { useRef, useEffect, useState } from "react";
import { useCore } from "../contexts/CoreContext";
import { ANIMATION } from "../utils/layoutConstants";

/** @param {{data:any,bridge?:any}} props */
export default function MapMagazineLayout({ data, bridge }) {
  const scrollContainerRef = useRef(null);
  const userScroll = useRef(false),
    scrollSelectedId = useRef(null);
  const articleRefs = useRef({});
  const minimapRef = useRef(null);
  const { activeArticle, setActiveArticle } = useCore();
  const [minimapHeight, setMinimapHeight] = useState(0);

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

  // Simplified Intersection Observer setup
  useEffect(() => {
    const options = {
      root: scrollContainerRef.current,
      threshold: [0, 0.25, 0.5, 0.75, 1],
      rootMargin: `-${minimapHeight}px 0px -10% 0px`,
    };

    const observer = new IntersectionObserver((entries) => {
      if (bridge && !userScroll.current) return;
      const visibleEntry = entries.find(
        (entry) => entry.isIntersecting && entry.intersectionRatio > 0.5,
      );

      if (visibleEntry) {
        const articleId = visibleEntry.target.getAttribute("data-article-id");
        const article = data.nodes.find((node) => node.id === articleId);

        if (article && (!activeArticle || article.id !== activeArticle.id)) {
          scrollSelectedId.current = article.id;
          setActiveArticle(article);
        }
      }
    }, options);

    Object.values(articleRefs.current).forEach((ref) => {
      if (ref) observer.observe(ref);
    });

    return () => observer.disconnect();
  }, [data.nodes, activeArticle, setActiveArticle, minimapHeight]);

  useEffect(() => {
    userScroll.current = false;
  }, [bridge?.selectionKey]);
  // Handle scrolling to active article
  useEffect(() => {
    if (bridge && activeArticle?.id === scrollSelectedId.current) return;
    if (
      activeArticle &&
      articleRefs.current[activeArticle.id] &&
      scrollContainerRef.current
    ) {
      const articleElement = articleRefs.current[activeArticle.id];
      const container = scrollContainerRef.current;

      const articleTop = articleElement.offsetTop;
      const containerHeight = container.clientHeight;
      const articleHeight = articleElement.clientHeight;

      // Check if this is one of the first row articles
      const isFirstRowArticle = articleTop < containerHeight;

      if (isFirstRowArticle) {
        // For first row, scroll to top
        container.scrollTo({
          top: 0,
          behavior: "smooth",
          duration: ANIMATION.DURATION,
        });
      } else {
        // For other articles, center them
        const centerPosition =
          articleTop - (containerHeight - articleHeight) / 2;
        const finalScrollPosition = Math.max(centerPosition, minimapHeight);

        container.scrollTo({
          top: finalScrollPosition,
          behavior: "smooth",
          duration: ANIMATION.DURATION,
        });
      }
    }
  }, [activeArticle, minimapHeight]);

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
        onWheel={() => {
          userScroll.current = true;
        }}
        onTouchMove={() => {
          userScroll.current = true;
        }}
        className="flex-1 overflow-y-auto pr-2 relative"
      >
        <div className="py-6 px-4 sm:px-6 lg:px-8">
          <div className="columns-2 gap-3">
            {data.nodes.map((article) => (
              <div
                key={article.id}
                className="break-inside-avoid mb-3"
                ref={(el) => (articleRefs.current[article.id] = el)}
                data-article-id={article.id}
              >
                <div
                  className={`
                    transition-all duration-200 cursor-pointer
                    ${activeArticle?.id === article.id ? "ring-2 ring-blue-500 rounded-lg" : ""}
                  `}
                  onClick={() => setActiveArticle(article)}
                >
                  <NewsCard
                    article={article}
                    variant="compact"
                    onClick={() => setActiveArticle(article)}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
        <ActionIndicator type="_scroll" containerRef={scrollContainerRef} />
      </div>
    </div>
  );
}
