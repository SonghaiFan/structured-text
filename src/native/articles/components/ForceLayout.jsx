import React from "react";
("use client");

import { useEffect, useRef, useState, useMemo, useId } from "react";
import * as d3 from "d3";
import { useGraphViewport, graphDrag } from "../utils/useGraphViewport";
import { applyEdgeSemantics } from "../utils/graphUtils";
import NewsCard from "./NewsCard";
import { NODE, DAG, FORCE } from "../utils/layoutConstants";
import { setupZoom, calculateTooltipPosition } from "../utils/layoutUtils";
import {
  drawEdgesWithArrows,
  calculateArrowEndpoint,
} from "../utils/graphUtils";

// Update node size references to use SHARED_CONSTANTS

export default function ForceLayout({
  data,
  selectedId = "",
  onSelect = (_node) => {},
  followSelection = true,
  mode = "default",
}) {
  const nodeWidth = mode === "mini" ? DAG.MINI_NODE_SIZE : NODE.WIDTH;
  const nodeHeight = mode === "mini" ? DAG.MINI_NODE_SIZE : NODE.HEIGHT;
  const markerId = `force-${useId().replace(/:/g, "")}`;
  // Refs and State
  const svgRef = useRef(null);
  const containerRef = useRef(null);
  const linksGroupRef = useRef(null);
  const simulationRef = useRef(null);
  const zoomRef = useRef(null);
  const [nodes, setNodes] = useState([]);
  const [transform, setTransform] = useState({ x: 0, y: 0, k: 1 });
  const [hoveredNode, setHoveredNode] = useState(null);
  const [tooltipPosition, setTooltipPosition] = useState({ left: 0, top: 0 });

  useGraphViewport(
    containerRef,
    svgRef,
    zoomRef,
    nodes,
    selectedId,
    followSelection,
  );

  // Handle tooltip position updates
  useEffect(() => {
    if (hoveredNode) {
      const position = calculateTooltipPosition(
        hoveredNode,
        transform,
        containerRef,
      );
      setTooltipPosition(position);
    }
  }, [hoveredNode, hoveredNode?.x, hoveredNode?.y, transform]);

  // Add memoization for nodes data
  const memoizedNodes = useMemo(
    () => data.nodes.map((n) => ({ ...n })),
    [data],
  );
  const memoizedLinks = useMemo(
    () => data.links.map((e) => ({ ...e })),
    [data],
  );

  // Main layout effect optimization
  useEffect(() => {
    if (!data || !containerRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    // Setup SVG
    const svg = d3
      .select(svgRef.current)
      .attr("width", width)
      .attr("height", height);
    svg.selectAll("*").remove();

    // Setup links group
    const linksGroup = svg.append("g");
    linksGroupRef.current = linksGroup;

    // Setup zoom behavior
    const { zoom, initialTransform } = setupZoom(
      svg,
      width,
      height,
      (event) => {
        setTransform({
          x: event.transform.x,
          y: event.transform.y,
          k: event.transform.k,
        });
        linksGroupRef.current?.attr("transform", event.transform);
      },
    );
    zoomRef.current = zoom;
    setTransform(initialTransform);

    // Setup simulation
    const simulation = d3
      .forceSimulation(memoizedNodes)
      .force(
        "link",
        d3
          .forceLink(memoizedLinks)
          .id((d) => d.id)
          .distance(FORCE.LINK_DISTANCE)
          .strength(FORCE.LINK_STRENGTH),
      )
      .force("charge", d3.forceManyBody().strength(FORCE.CHARGE_STRENGTH))
      .force("center", d3.forceCenter(0, 0))
      .force("collision", d3.forceCollide().radius(FORCE.COLLISION_RADIUS));

    simulationRef.current = simulation;

    // Setup links
    const links = drawEdgesWithArrows(
      linksGroup,
      memoizedLinks,
      FORCE.LINK_WIDTH,
    );
    applyEdgeSemantics(linksGroup, links, markerId);

    // Handle simulation updates
    let tickCounter = 0;
    simulation.on("tick", () => {
      tickCounter++;
      // Update nodes position less frequently
      if (tickCounter % 2 === 0) {
        links.attr("d", (d) => {
          if (d.source.id === d.target.id)
            return `M${d.source.x + nodeWidth / 2},${d.source.y - 10}c90,-60 90,80 0,20`;
          const endpoint = calculateArrowEndpoint(
            d.source,
            d.target,
            nodeWidth,
            nodeHeight,
            FORCE.LINK_WIDTH * 2,
            false, // Use rectangular intersection for force layout nodes
          );
          return `M${d.source.x},${d.source.y}L${endpoint.x},${endpoint.y}`;
        });
        setNodes([...simulation.nodes()]);
      }
    });

    // Fit once before interaction; never override a later user pan/drag at simulation end.
    simulation.stop().tick(100);
    simulation.on("tick")();
    simulation.restart();

    return () => {
      svg.interrupt().on(".zoom", null);
      simulation.stop();
      linksGroupRef.current = null;
      zoomRef.current = null;
    };
  }, [memoizedNodes, memoizedLinks, mode]);

  // Keep nodes mounted for keyboard navigation even when panned outside the canvas.
  const visibleNodes = nodes;

  return (
    <>
      <div
        ref={containerRef}
        className="h-full relative"
        data-native-renderer="force"
      >
        <svg ref={svgRef} className="cursor-grab active:cursor-grabbing" />
        <div
          className="absolute top-0 left-0 w-full h-full pointer-events-none"
          style={{
            transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.k})`,
            transformOrigin: "0 0",
          }}
        >
          {visibleNodes.map((node) => (
            <div
              key={node.id}
              data-graph-target={node.id}
              data-external={node.external}
              role="button"
              tabIndex={node.disabled ? -1 : 0}
              aria-disabled={node.disabled || undefined}
              aria-pressed={selectedId === node.id}
              aria-label={`${node.external ? "打开来源" : "选择"}：${mode !== "mini" && node.title}`}
              onKeyDown={(e) => {
                if (!node.disabled && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault();
                  onSelect?.(node);
                }
              }}
              {...graphDrag(
                node,
                simulationRef,
                containerRef,
                transform,
                node.disabled ? undefined : onSelect,
              )}
              className={`
                absolute cursor-move select-none
                bg-white border border-slate-200 rounded
                transition-shadow duration-200 ease-in-out
                hover:border-2 hover:border-blue-500 
                hover:shadow-md
                pointer-events-auto
              `}
              style={{
                borderRadius: mode === "mini" ? "50%" : undefined,
                background:
                  mode === "mini"
                    ? selectedId === node.id
                      ? "#3b82f6"
                      : "#d1d5db"
                    : undefined,
                outline:
                  selectedId === node.id ? "2px solid #2563eb" : undefined,
                width: `${nodeWidth}px`,
                height: `${nodeHeight}px`,
                transform: `translate(${node.x - nodeWidth / 2}px, ${
                  node.y - nodeHeight / 2
                }px)`,
                touchAction: "none",
                willChange: "transform",
              }}
              onMouseEnter={() => setHoveredNode(node)}
              onMouseLeave={() => setHoveredNode(null)}
            >
              <div className="w-full h-full flex items-center justify-center p-2">
                <div className="text-center text-sm font-medium leading-tight line-clamp-3">
                  {mode !== "mini" && node.title}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {hoveredNode && (
        <div
          data-graph-preview="true"
          className="fixed z-50 w-[300px] pointer-events-none transition-all duration-200"
          style={{
            left: `${tooltipPosition.left}px`,
            top: `${tooltipPosition.top}px`,
          }}
        >
          <NewsCard
            article={{
              title: hoveredNode.title,
              content: hoveredNode.content,
              time: hoveredNode.date,
              image: hoveredNode.image,
              timestamp: hoveredNode.date,
            }}
            variant="compact"
          />
        </div>
      )}
    </>
  );
}
