import * as d3 from "d3";
import { ZOOM } from "../utils/layoutConstants";

export const setupZoom = (svg, width, height, onZoom) => {
  const zoom = d3.zoom().scaleExtent([ZOOM.MIN, ZOOM.MAX]).on("zoom", onZoom);

  const initialScale = ZOOM.INITIAL;
  const initialX = width / 2;
  const initialY = height / 2;

  svg
    .call(zoom)
    .call(
      zoom.transform,
      d3.zoomIdentity.translate(initialX, initialY).scale(initialScale),
    );

  return {
    zoom,
    initialTransform: { x: initialX, y: initialY, k: initialScale },
  };
};

export const calculateBounds = (nodes, width, height, padding = 200) => {
  const bounds = nodes.reduce(
    (acc, node) => ({
      minX: Math.min(acc.minX, node.x),
      maxX: Math.max(acc.maxX, node.x),
      minY: Math.min(acc.minY, node.y),
      maxY: Math.max(acc.maxY, node.y),
    }),
    { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity },
  );

  const graphWidth = bounds.maxX - bounds.minX + padding;
  const graphHeight = bounds.maxY - bounds.minY + padding;

  const scaleX = width / graphWidth;
  const scaleY = height / graphHeight;
  const scale = Math.min(scaleX, scaleY, 2);

  const centerX = width / 2 - ((bounds.minX + bounds.maxX) / 2) * scale;
  const centerY = height / 2 - ((bounds.minY + bounds.maxY) / 2) * scale;

  return { centerX, centerY, scale, bounds };
};

export const calculateTooltipPosition = (node, transform, containerRef) => {
  if (!containerRef.current) return { left: 0, top: 0 };

  const containerRect = containerRef.current.getBoundingClientRect();
  const nodeX = node.x * transform.k + transform.x + containerRect.left;
  const nodeY = node.y * transform.k + transform.y + containerRect.top;

  const windowWidth = window.innerWidth;
  const tooltipWidth = 300;

  let left = nodeX + 30;
  let top = nodeY;

  if (left + tooltipWidth > windowWidth - 20) {
    left = nodeX - tooltipWidth - 20;
  }

  return { left, top };
};

export const handleDragStart = (
  event,
  node,
  simulationRef,
  containerRef,
  transform,
) => {
  if (!simulationRef.current) return;

  simulationRef.current.alphaTarget(0.3).restart();

  const containerRect = containerRef.current.getBoundingClientRect();
  const mouseX = event.clientX - containerRect.left;
  const mouseY = event.clientY - containerRect.top;

  node.fx = (mouseX - transform.x) / transform.k;
  node.fy = (mouseY - transform.y) / transform.k;
};

export const handleDrag = (
  event,
  node,
  simulationRef,
  containerRef,
  transform,
) => {
  if (!simulationRef.current) return;

  const containerRect = containerRef.current.getBoundingClientRect();
  const mouseX = event.clientX - containerRect.left;
  const mouseY = event.clientY - containerRect.top;

  node.fx = (mouseX - transform.x) / transform.k;
  node.fy = (mouseY - transform.y) / transform.k;

  simulationRef.current.restart();
};

export const handleDragEnd = (node, simulationRef) => {
  if (!simulationRef.current) return;

  simulationRef.current.alphaTarget(0);
  node.fx = null;
  node.fy = null;
};

export const findIntersection = (x1, y1, x2, y2, rectWidth, rectHeight) => {
  // Translate coordinates so that target node is at origin
  const dx = x2 - x1;
  const dy = y2 - y1;

  // Rectangle corners (half dimensions since center is origin)
  const w2 = rectWidth / 2;
  const h2 = rectHeight / 2;

  // Line slope
  const m = dy / dx;

  let ix, iy;

  // Check vertical intersection
  if (Math.abs(dx) > Math.abs(dy)) {
    // Will intersect left or right side
    ix = dx > 0 ? -w2 : w2;
    iy = m * ix;

    if (Math.abs(iy) > h2) {
      // If we exceeded vertical bounds, intersect top or bottom instead
      iy = dy > 0 ? -h2 : h2;
      ix = iy / m;
    }
  } else {
    // Will intersect top or bottom side
    iy = dy > 0 ? -h2 : h2;
    ix = dx === 0 ? 0 : iy / m;

    if (Math.abs(ix) > w2) {
      // If we exceeded horizontal bounds, intersect left or right instead
      ix = dx > 0 ? -w2 : w2;
      iy = m * ix;
    }
  }

  // Translate back to actual coordinates
  return {
    x: x2 + ix,
    y: y2 + iy,
  };
};
