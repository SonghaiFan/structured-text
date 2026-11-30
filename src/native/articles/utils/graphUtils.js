import { findIntersection } from "./layoutUtils";

/**
 * Creates and configures an arrow marker for graph edges
 */
export const createArrowMarker = (g, strokeWidth) => {
  const arrowSize = strokeWidth * 2;

  return g
    .append("defs")
    .append("marker")
    .attr("id", "arrowhead")
    .attr("viewBox", "0 -5 10 10")
    .attr("refX", arrowSize)
    .attr("refY", 0)
    .attr("markerWidth", arrowSize)
    .attr("markerHeight", arrowSize)
    .attr("orient", "auto")
    .append("path")
    .attr("d", "M0,-5L10,0L0,5")
    .attr("fill", "#9CA3AF");
};

/**
 * Calculates the endpoint for an edge with arrow, accounting for node size
 */
export const calculateArrowEndpoint = (
  source,
  target,
  nodeWidth,
  nodeHeight,
  arrowSize,
  isCircular = false,
) => {
  if (isCircular) {
    const angle = Math.atan2(target.y - source.y, target.x - source.x);

    const offset = nodeWidth / 2 + arrowSize;

    return {
      x: target.x - Math.cos(angle) * offset,
      y: target.y - Math.sin(angle) * offset,
    };
  } else {
    const intersection = findIntersection(
      source.x,
      source.y,
      target.x,
      target.y,
      nodeWidth,
      nodeHeight,
    );

    const angle = Math.atan2(target.y - source.y, target.x - source.x);

    return {
      x: intersection.x - Math.cos(angle) * arrowSize,
      y: intersection.y - Math.sin(angle) * arrowSize,
    };
  }
};

/**
 * Draws edges with arrows for any graph layout
 */
export const drawEdgesWithArrows = (g, links, strokeWidth) => {
  createArrowMarker(g, strokeWidth);

  return g
    .append("g")
    .selectAll("path")
    .data(links)
    .join("path")
    .attr("stroke", "#999")
    .attr("stroke-opacity", 0.6)
    .attr("stroke-width", strokeWidth)
    .attr("fill", "none")
    .attr("marker-end", "url(#arrowhead)");
};

export function applyEdgeSemantics(group, paths, markerId) {
  group.select("marker").attr("id", markerId);
  paths
    .attr("data-graph-edge", (d) => d.id)
    .attr("marker-end", (d) =>
      d.directed === false ? null : `url(#${markerId})`,
    )
    .attr("stroke-dasharray", (d) =>
      d.provenance === "derived" ? "4 3" : null,
    );
  paths
    .append("title")
    .text(
      (d) =>
        `${d.kind ?? "relation"} · ${d.directed === false ? "undirected" : "directed"} · ${d.provenance ?? "source"}${d.evidence?.length ? " · " + d.evidence.join("; ") : ""}`,
    );
}
