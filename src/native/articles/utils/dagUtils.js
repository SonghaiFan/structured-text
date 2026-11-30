import * as d3 from "d3";
import { DAG, NODE } from "./layoutConstants";
import { drawEdgesWithArrows, calculateArrowEndpoint } from "./graphUtils";

/**
 * Creates DAG data structure from nodes and links
 */
export const createDagData = (data) => {
  // Pre-calculate node lookup for better performance
  const nodeLookup = new Map(data.nodes.map((node) => [node.id, node]));

  return data.nodes.map((node) => ({
    id: String(node.id),
    parentIds: [
      ...new Set(
        data.links
          .filter((link) => link.target === node.id)
          .map((link) => String(link.source)),
      ),
    ],
    data: node,
  }));
};
/**
 * Generates edge points for DAG links with direction handling
 */
export const generateEdgePoints = (dagLinks, direction) => {
  return dagLinks.map((link) => {
    const points = [
      { x: link.source.x, y: link.source.y },
      // Add control point for smoother curves
      {
        x: (link.source.x + link.target.x) / 2,
        y: (link.source.y + link.target.y) / 2,
      },
      { x: link.target.x, y: link.target.y },
    ];

    return {
      ...link,
      points:
        direction === "vertical"
          ? points
          : points.map((p) => ({ x: p.y, y: p.x })),
    };
  });
};

/**
 * Draws edges for the DAG with appropriate styling
 */
export const drawEdges = (g, links, mode) => {
  const strokeWidth = mode === "mini" ? DAG.MINI_LINK_WIDTH : DAG.LINK_WIDTH;
  const nodeWidth = mode === "mini" ? DAG.MINI_NODE_SIZE : NODE.WIDTH;
  const nodeHeight = mode === "mini" ? DAG.MINI_NODE_SIZE : NODE.HEIGHT;
  const isCircular = mode === "mini";

  return drawEdgesWithArrows(g, links, strokeWidth).attr("d", (link) => {
    const points = [...link.points];
    const lastPoint = points[points.length - 1];
    const secondLastPoint = points[points.length - 2];

    const endpoint = calculateArrowEndpoint(
      secondLastPoint,
      lastPoint,
      nodeWidth,
      nodeHeight,
      strokeWidth * 2,
      isCircular,
    );

    points[points.length - 1] = endpoint;

    return d3
      .line()
      .x((d) => d.x)
      .y((d) => d.y)
      .curve(d3.curveBasis)(points);
  });
};

/**
 * Transforms nodes based on direction
 */
export const transformNodes = (dagNodes, direction) => {
  return dagNodes.map((node) => ({
    ...node.data.data,
    x: direction === "vertical" ? node.x : node.y,
    y: direction === "vertical" ? node.y : node.x,
  }));
};

/**
 * Creates a node positions map for the DAG
 */
export const createNodePositionsMap = (dagNodes, direction) => {
  const nodePositions = new Map();
  dagNodes.forEach((node) => {
    const x = direction === "vertical" ? node.x : node.y;
    const y = direction === "vertical" ? node.y : node.x;
    nodePositions.set(node.data.data.id, { x, y });
  });
  return nodePositions;
};
