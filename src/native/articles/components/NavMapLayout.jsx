import React from "react";
("use client");

import DagLayout from "./DagLayout";
import { useCore } from "../contexts/CoreContext";
import { useEffect, useState, useRef } from "react";
import { TbArrowBigRight, TbArrowBigLeft } from "react-icons/tb";
import NewsCard from "./NewsCard";
import {
  calculateAdjacentNodes,
  calculateArrowPosition,
  calculatePreviewPosition,
} from "../utils/navigationUtils";
import { ANIMATION } from "../utils/layoutConstants";

/** @param {{data:any,bridge?:any}} props */
export default function NavMapLayout({ data, bridge }) {
  const { activeArticle, setActiveArticle, articlePositions } = useCore();
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const [adjacentNodes, setAdjacentNodes] = useState([]);
  const [animationDirection, setAnimationDirection] = useState("in");
  const [animationAngle, setAnimationAngle] = useState(0);

  useEffect(() => {
    if (!activeArticle) {
      if (!bridge) setActiveArticle(data.nodes[0]);
      return;
    }

    const adjacentNodesWithPositions = calculateAdjacentNodes(
      activeArticle,
      data,
      articlePositions,
    );
    setAdjacentNodes(adjacentNodesWithPositions);
  }, [activeArticle, data, setActiveArticle, articlePositions]);

  const handleNavigation = (node, adjacent) => {
    if (node) {
      const angle = adjacent ? adjacent.angle : 0;
      setAnimationAngle(angle);
      setAnimationDirection("out");
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        setActiveArticle(node);
        setAnimationDirection("in");
      }, ANIMATION.DELAY);
    }
  };

  return (
    <div className="relative w-full h-full">
      {/* Main news card - with overflow handling */}
      {activeArticle && (
        <div className="absolute inset-0 flex items-start justify-center p-8">
          <div
            className={`
              ${
                animationDirection === "in"
                  ? "animate-fly-in"
                  : "animate-fly-out"
              }
              w-full h-full overflow-y-auto
              flex flex-col items-start justify-center
            `}
            style={{
              "--fly-angle": `${animationAngle}deg`,
            }}
          >
            <NewsCard article={activeArticle} variant="detailed" />
          </div>
        </div>
      )}

      {/* Navigation arrows - prevent event interference */}
      <div className="absolute inset-0 pointer-events-none">
        {adjacentNodes.map((adjacent, index) => {
          const { position, normalizedAngle, arrowRotation } =
            calculateArrowPosition(adjacent);

          // Calculate preview position with bounds checking
          const previewStyles = calculatePreviewPosition(
            normalizedAngle,
            position,
          );

          return (
            <div
              key={adjacent.node.id}
              className="absolute z-20" // Increased z-index
              style={{
                left: `${position.x}%`,
                top: `${position.y}%`,
                transform: "translate(-50%, -50%)",
              }}
            >
              <div className="relative group">
                <button
                  aria-label={`前往 ${adjacent.node.title}`}
                  onClick={() => handleNavigation(adjacent.node, adjacent)}
                  className={`
                    p-2 rounded-full shadow-md pointer-events-auto bg-black/10 backdrop-blur-sm
                    transition-all z-20 group-hover:bg-black/20
                  `}
                >
                  <div style={{ transform: `rotate(${arrowRotation}deg)` }}>
                    {adjacent.isOutgoing ? (
                      <TbArrowBigRight className="w-6 h-6" />
                    ) : (
                      <TbArrowBigLeft className="w-6 h-6" />
                    )}
                  </div>
                </button>

                {/* Preview card with position adjustment */}
                <div
                  className="absolute opacity-0 group-hover:opacity-100 transition-opacity 
                            pointer-events-auto z-30 w-64"
                  style={previewStyles}
                >
                  <NewsCard
                    article={adjacent.node}
                    variant="preview"
                    aria-label={`前往 ${adjacent.node.title}`}
                    onClick={() => handleNavigation(adjacent.node, adjacent)}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Minimap */}
      <div
        className="absolute top-[2%] right-[2%] w-[40%] h-[20%] bg-gray-100/50 
                      border border-gray-300/50 rounded-lg shadow-md overflow-hidden 
                      backdrop-blur-sm z-40"
      >
        <DagLayout data={data} mode="mini" direction="horizontal" clickable />
      </div>
    </div>
  );
}
