"use client";
import React from "react";

import NewsCard from "./NewsCard";
import ActionIndicator from "./ActionIndicator";
import { useRef } from "react";

/** @param {{data:any,renderCard?:any,arrangement?:string}} props */
export default function MagazineLayout({
  data,
  renderCard = undefined,
  arrangement = "grid",
}) {
  const scrollContainerRef = useRef(null);

  return (
    <div ref={scrollContainerRef} className="h-full overflow-y-auto pr-2">
      <div className="my-10  px-4 sm:px-6 lg:px-8">
        <div
          className={
            arrangement === "list" ? "columns-1 gap-3" : "columns-2 gap-3"
          }
        >
          {data.nodes.map((article) => (
            <div key={article.id} className="break-inside-avoid mb-3">
              {renderCard ? (
                renderCard(article)
              ) : (
                <NewsCard article={article} variant="compact" />
              )}
            </div>
          ))}
        </div>
      </div>
      <ActionIndicator type="_scroll" containerRef={scrollContainerRef} />
    </div>
  );
}
