import { useEffect, useRef, useState } from "react";
import * as d3 from "d3";
import { calculateBounds } from "./layoutUtils";

export function useGraphViewport(
  containerRef,
  svgRef,
  zoomRef,
  nodes,
  selectedId,
  followSelection = true,
  revision = "",
) {
  const [size, setSize] = useState(0);
  const latest = useRef(nodes);
  latest.current = nodes;
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new ResizeObserver(() => {
      d3.select(svgRef.current)
        .attr("width", container.clientWidth)
        .attr("height", container.clientHeight);
      setSize((n) => n + 1);
    });
    observer.observe(container);
    return () => observer.disconnect();
  }, []);
  const topology = JSON.stringify(nodes.map((n) => n.id));
  const center = () => {
    const container = containerRef.current;
    if (
      !container ||
      !zoomRef.current ||
      !latest.current.length ||
      !container.clientWidth ||
      !container.clientHeight
    )
      return;
    const bounds = calculateBounds(
      latest.current,
      container.clientWidth,
      container.clientHeight,
    );
    const node =
      followSelection && latest.current.find((n) => n.id === selectedId);
    const scale = node ? Math.max(0.7, bounds.scale) : bounds.scale;
    d3.select(svgRef.current)
      .interrupt()
      .call(
        zoomRef.current.transform,
        d3.zoomIdentity
          .translate(
            node ? container.clientWidth / 2 - node.x * scale : bounds.centerX,
            node ? container.clientHeight / 2 - node.y * scale : bounds.centerY,
          )
          .scale(scale),
      );
  };
  const locateKey = followSelection ? selectedId : "";
  useEffect(center, [locateKey, topology, size, followSelection, revision]);
  return center;
}

// Pointer capture keeps drags alive outside the card, including touch input.
export function graphDrag(
  node,
  simulationRef,
  containerRef,
  transform,
  onSelect,
) {
  return {
    onPointerDown(event) {
      if (event.button !== 0) return;
      event.stopPropagation();
      event.currentTarget.__graphDrag = {
        x: event.clientX,
        y: event.clientY,
        moved: false,
      };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerMove(event) {
      const origin = event.currentTarget.__graphDrag;
      if (!origin) return;
      if (
        Math.hypot(event.clientX - origin.x, event.clientY - origin.y) < 4 &&
        !origin.moved
      )
        return;
      origin.moved = true;
      const rect = containerRef.current.getBoundingClientRect();
      node.fx = (event.clientX - rect.left - transform.x) / transform.k;
      node.fy = (event.clientY - rect.top - transform.y) / transform.k;
      simulationRef.current?.alphaTarget(0.3).restart();
    },
    onPointerUp(event) {
      const origin = event.currentTarget.__graphDrag;
      if (!origin) return;
      const moved = origin.moved;
      event.currentTarget.__graphDrag = null;
      node.fx = node.fy = null;
      simulationRef.current?.alphaTarget(0);
      event.currentTarget.releasePointerCapture(event.pointerId);
      if (!moved) onSelect?.(node);
    },
    onPointerCancel(event) {
      event.currentTarget.__graphDrag = null;
      node.fx = node.fy = null;
      simulationRef.current?.alphaTarget(0);
    },
  };
}
