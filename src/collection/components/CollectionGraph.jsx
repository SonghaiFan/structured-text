import React from "react";
("use client");

import { useEffect, useRef, useState, useMemo, useId } from "react";
import * as d3 from "d3";
import { useCollection } from "./collection-context";
import { formatTimeValue, TIME_LABELS } from "../model";
import { itemPreview } from "../selectors";
import {
  NODE,
  ANIMATION,
  FORCE,
} from "../../native/articles/utils/layoutConstants";
import {
  setupZoom,
  calculateBounds,
  calculateTooltipPosition,
  handleDragStart,
  handleDrag,
  handleDragEnd,
} from "../../native/articles/utils/layoutUtils";
import {
  drawEdgesWithArrows,
  calculateArrowEndpoint,
} from "../../native/articles/utils/graphUtils";

// Update node size references to use SHARED_CONSTANTS
const nodeWidth = NODE.WIDTH;
const nodeHeight = NODE.HEIGHT;

export function CollectionGraph() {
  const markerId = `collection-arrow-${useId().replace(/:/g, "")}`;
  const { data: collection, items, relations, selectedId, select, timeField } = useCollection();
  const topologyKey = JSON.stringify({
    items: items.map((i) => i.id).sort(),
    links: relations
      .map((r) => [r.id, r.directed, r.kind])
      .sort((a, b) => String(a[0]).localeCompare(String(b[0]))),
  });
  const data = useMemo(
    () => ({
      nodes: items.map((t) => ({ ...t, content: itemPreview(t) })),
      links: relations.map((l) => ({ ...l })),
    }),
    [topologyKey, collection],
  );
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
  }, [hoveredNode, transform]);

  // Add memoization for nodes data
  const memoizedNodes = useMemo(() => data.nodes, [data]);
  const memoizedLinks = useMemo(() => data.links, [data]);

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

    const resize = new ResizeObserver(() => {
      svg
        .attr("width", container.clientWidth)
        .attr("height", container.clientHeight);
    });
    resize.observe(container);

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

    let fitTimer;
    if (!memoizedNodes.length) {
      setNodes([]);
      return () => resize.disconnect();
    }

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
    const links = drawEdgesWithArrows(linksGroup, data.links, FORCE.LINK_WIDTH);
    linksGroup.select("marker").attr("id", markerId);
    links
      .attr("marker-end", (d) => (d.directed ? `url(#${markerId})` : null))
      .attr("stroke-dasharray", (d) =>
        d.provenance === "derived" ? "4 3" : null,
      );
    links
      .append("title")
      .text(
        (d) =>
          `${d.kind} · ${d.directed ? "directed" : "undirected"} · ${d.provenance}${d.evidence?.length ? ` · ${d.evidence.join(", ")}` : ""}`,
      );

    // Handle simulation updates
    let tickCounter = 0;
    simulation.on("tick", () => {
      tickCounter++;
      // Update nodes position less frequently
      if (tickCounter % 2 === 0) {
        links.attr("d", (d) => {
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

    simulation.on("end", () => {
      const bounds = calculateBounds(simulation.nodes(), width, height);
      fitTimer = setTimeout(() => {
        svg
          .transition()
          .duration(ANIMATION.DURATION)
          .call(
            zoomRef.current.transform,
            d3.zoomIdentity
              .translate(bounds.centerX, bounds.centerY)
              .scale(bounds.scale),
          );
      }, ANIMATION.DELAY);
    });

    return () => {
      resize.disconnect();
      clearTimeout(fitTimer);
      svg.interrupt();
      simulation.stop();
      linksGroupRef.current = null;
      zoomRef.current = null;
    };
  }, [memoizedNodes, memoizedLinks]);

  // Optimize node rendering with virtualization
  const visibleNodes = useMemo(() => {
    if (!nodes.length) return [];
    // Only render nodes that are within the viewport
    return nodes.filter((node) => {
      const nodeX = node.x * transform.k + transform.x;
      const nodeY = node.y * transform.k + transform.y;
      return (
        nodeX > -nodeWidth &&
        nodeX < window.innerWidth + nodeWidth &&
        nodeY > -nodeHeight &&
        nodeY < window.innerHeight + nodeHeight
      );
    });
  }, [nodes, transform]);

  return (
    <div className="chat-graph-canvas">
      <div className="collection-graph-legend">
        Solid: source relationship · Dashed: derived shared topic · Arrow:
        directed
      </div>
      <div
        ref={containerRef}
        className="h-full"
        aria-label="Item relationship graph"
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
              className={`
                absolute cursor-move select-none
                bg-white border border-slate-200 rounded
                transition-shadow duration-200 ease-in-out
                hover:border-2 hover:border-blue-500 
                hover:shadow-md
                pointer-events-auto
              `}
              style={{
                width: `${nodeWidth}px`,
                height: `${nodeHeight}px`,
                transform: `translate(${node.x - nodeWidth / 2}px, ${
                  node.y - nodeHeight / 2
                }px)`,
                outline:
                  selectedId === node.id ? "2px solid #2563eb" : undefined,
                touchAction: "none",
                willChange: "transform",
              }}
              role="button"
              tabIndex={0}
              aria-label={node.title}
              aria-pressed={selectedId === node.id}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  select(node.id);
                }
              }}
              onDoubleClick={() => select(node.id)}
              onMouseEnter={() => setHoveredNode(node)}
              onMouseLeave={() => setHoveredNode(null)}
              onMouseDown={(e) => {
                e.stopPropagation();
                handleDragStart(
                  e,
                  node,
                  simulationRef,
                  containerRef,
                  transform,
                );
              }}
              onMouseMove={(e) => {
                if (e.buttons === 1) {
                  e.preventDefault();
                  handleDrag(e, node, simulationRef, containerRef, transform);
                }
              }}
              onMouseUp={(e) => handleDragEnd(node, simulationRef)}
            >
              <div className="w-full h-full flex items-center justify-center p-2">
                <div className="text-center text-sm font-medium leading-tight line-clamp-3">
                  {node.title}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {hoveredNode && (
        <div
          className="fixed z-50 w-[300px] pointer-events-none transition-all duration-200"
          style={{
            left: `${tooltipPosition.left}px`,
            top: `${tooltipPosition.top}px`,
          }}
        >
          <div className="chat-graph-tooltip">
            <strong>{hoveredNode.title}</strong>
            <p>{hoveredNode.topics.join(" · ")}</p>
            <small>
              {TIME_LABELS[timeField]}:{" "}
              {formatTimeValue(hoveredNode.times[timeField])}
            </small>
            <p>{hoveredNode.content}</p>
          </div>
        </div>
      )}
    </div>
  );
}
