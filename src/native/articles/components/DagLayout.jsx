import React from "react";
("use client");

import { useEffect, useRef, useState, useId } from "react";
import * as d3 from "d3";
import * as d3dag from "d3-dag";
import { applyEdgeSemantics } from "../utils/graphUtils";
import { useGraphViewport } from "../utils/useGraphViewport";
import NewsCard from "./NewsCard";
import { TbFocusCentered } from "react-icons/tb";
import { NODE, ANIMATION, DAG } from "../utils/layoutConstants";
import {
  setupZoom,
  calculateBounds,
  calculateTooltipPosition,
} from "../utils/layoutUtils";
import {
  createDagData,
  generateEdgePoints,
  drawEdges,
  transformNodes,
  createNodePositionsMap,
} from "../utils/dagUtils";
import { useCore } from "../contexts/CoreContext";

// Proper usage of constants
const nodeWidth = NODE.WIDTH;
const nodeHeight = NODE.HEIGHT;

export default function DagLayout({
  data,
  direction = "vertical",
  mode = "default",
  clickable = false,
  showTooltip = false,
  showCenterBtn = true,
  followSelection = true,
}) {
  const markerId = `dag-${useId().replace(/:/g, "")}`;
  const svgRef = useRef(null);
  const containerRef = useRef(null);
  const gRef = useRef(null);
  const zoomRef = useRef(null);
  const [nodes, setNodes] = useState([]);
  const [transform, setTransform] = useState({ x: 0, y: 0, k: 1 });
  const [hoveredNode, setHoveredNode] = useState(null);
  const [tooltipPosition, setTooltipPosition] = useState({ left: 0, top: 0 });
  const { activeArticle, setArticlePositions, setActiveArticle } = useCore();

  useGraphViewport(
    containerRef,
    svgRef,
    zoomRef,
    nodes,
    activeArticle?.id,
    followSelection,
    JSON.stringify(nodes.map((n) => [n.x, n.y])),
  );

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

  useEffect(() => {
    if (!data || !containerRef.current) return;

    const initializeLayout = () => {
      const container = containerRef.current;
      if (!container) return;

      const width = container.clientWidth;
      const height = container.clientHeight;

      // Setup DAG
      const dagData = createDagData(data);
      const dag = d3dag.graphStratify()(dagData);
      const dagNodes = Array.from(dag.nodes());

      // Apply layout
      const layout = d3dag
        // .sugiyama()
        // .layering(d3dag.layeringLongestPath())
        // .decross(d3dag.decrossOpt())
        // .coord(d3dag.coordQuad())
        .grid()
        .nodeSize(
          mode === "mini"
            ? [DAG.MINI_NODE_SPACING, DAG.MINI_LAYER_SPACING]
            : [DAG.NODE_SPACING, DAG.LAYER_SPACING],
        )
        .gap(
          mode === "mini"
            ? [DAG.MINI_NODE_SIZE, DAG.MINI_NODE_SIZE]
            : [NODE.WIDTH, NODE.HEIGHT],
        );

      layout(dag);

      // Setup SVG
      const svg = d3
        .select(svgRef.current)
        .attr("width", width)
        .attr("height", height);
      svg.selectAll("*").remove();

      const { zoom } = setupZoom(svg, width, height, (event) => {
        setTransform({
          x: event.transform.x,
          y: event.transform.y,
          k: event.transform.k,
        });
        if (gRef.current) {
          gRef.current.attr("transform", event.transform);
        }
      });

      zoomRef.current = zoom;

      // Setup main group
      const g = svg.append("g");
      gRef.current = g;

      // Generate and draw edges
      // Use the original routing with every explicit edge, preserving parallel metadata.
      const byId = new Map(dagNodes.map((n) => [n.data.data.id, n]));
      const explicitEdges = generateEdgePoints(
        data.links.map((link) => ({
          ...link,
          source: byId.get(link.source),
          target: byId.get(link.target),
        })),
        direction,
      );
      applyEdgeSemantics(g, drawEdges(g, explicitEdges, mode), markerId);

      // Transform nodes and calculate bounds
      const transformedNodes = transformNodes(dagNodes, direction);
      const bounds = calculateBounds(transformedNodes, width, height);

      // Apply initial transform
      const initialTargetTransform = d3.zoomIdentity
        .translate(bounds.centerX, bounds.centerY)
        .scale(bounds.scale);

      svg.call(zoom.transform, initialTargetTransform);

      setTransform({
        x: initialTargetTransform.x,
        y: initialTargetTransform.y,
        k: initialTargetTransform.k,
      });

      setNodes(transformedNodes);

      // Store node positions
      const nodePositions = createNodePositionsMap(dagNodes, direction);
      setArticlePositions(nodePositions);
    };

    const frameId = requestAnimationFrame(initializeLayout);

    return () => {
      cancelAnimationFrame(frameId);
      if (svgRef.current) {
        d3.select(svgRef.current)
          .interrupt()
          .on(".zoom", null)
          .selectAll("*")
          .remove();
      }
      gRef.current = null;
      zoomRef.current = null;
    };
  }, [data, direction, mode, setArticlePositions]);

  const handleCenter = () => {
    if (!nodes.length || !svgRef.current || !zoomRef.current) return;

    const container = containerRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    const bounds = calculateBounds(nodes, width, height);

    const targetTransform = d3.zoomIdentity
      .translate(bounds.centerX, bounds.centerY)
      .scale(bounds.scale);

    d3.select(svgRef.current)
      .transition()
      .duration(ANIMATION.DURATION)
      .call(zoomRef.current.transform, targetTransform);
  };

  return (
    <div
      ref={containerRef}
      className="h-full relative"
      data-native-renderer="dag"
    >
      <svg ref={svgRef} className="cursor-grab active:cursor-grabbing" />

      {showCenterBtn && (
        <button
          onClick={handleCenter}
          className={`absolute ${mode === "mini" ? "bottom-3 right-3  p-1" : "bottom-4 right-4  p-2"}
           bg-white rounded-full shadow-md 
                     hover:shadow-lg transition-shadow duration-200 z-50`}
          aria-label="Center graph"
        >
          <TbFocusCentered
            className={`text-gray-600 ${mode === "mini" ? "w-4 h-4" : "w-5 h-5"}`}
          />
        </button>
      )}

      {/* Node rendering */}
      <div
        className="absolute top-0 left-0 w-full h-full pointer-events-none"
        style={{
          transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.k})`,
          transformOrigin: "0 0",
        }}
      >
        {nodes.map((node) => (
          <div
            key={node.id}
            data-graph-target={node.id}
            data-external={node.external}
            role="button"
            tabIndex={node.disabled ? -1 : 0}
            aria-disabled={node.disabled || undefined}
            aria-pressed={activeArticle?.id === node.id}
            aria-label={`${node.external ? "打开来源" : "选择"}：${node.title}`}
            onKeyDown={(e) => {
              if (!node.disabled && (e.key === "Enter" || e.key === " ")) {
                e.preventDefault();
                setActiveArticle(node);
              }
            }}
            className={`
              absolute select-none pointer-events-auto hover:border-2 hover:border-blue-500 
              transition-all duration-200 ease-in-out
              ${
                mode === "mini"
                  ? `w-2 h-2 rounded-full
                    ${activeArticle?.id === node.id ? "bg-blue-500" : "bg-gray-300"}`
                  : `
                  bg-white border rounded
                  hover:shadow-md
                  ${
                    activeArticle?.id === node.id
                      ? "border-blue-500 shadow-md scale-105"
                      : "border-slate-200"
                  }
                `
              }
            `}
            style={
              mode === "mini"
                ? {
                    transform: `translate(${node.x - DAG.MINI_NODE_SIZE / 2}px, ${node.y - DAG.MINI_NODE_SIZE / 2}px)`,
                    width: `${DAG.MINI_NODE_SIZE}px`,
                    height: `${DAG.MINI_NODE_SIZE}px`,
                    cursor: "pointer",
                  }
                : {
                    width: `${nodeWidth}px`,
                    height: `${nodeHeight}px`,
                    transform: `translate(${node.x - nodeWidth / 2}px, ${node.y - nodeHeight / 2}px)`,
                    touchAction: "none",
                    willChange: "transform",
                  }
            }
            onMouseEnter={() => showTooltip && setHoveredNode(node)}
            onMouseLeave={() => setHoveredNode(null)}
            onClick={() =>
              clickable && !node.disabled && setActiveArticle(node)
            }
          >
            {mode !== "mini" && (
              <div className="w-full h-full flex items-center justify-center p-2">
                <div
                  className={`text-center text-sm font-medium leading-tight line-clamp-3 
                  ${activeArticle?.id === node.id ? "text-blue-600" : ""}`}
                >
                  {node.title}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Tooltip */}
      {showTooltip && hoveredNode && (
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
    </div>
  );
}
