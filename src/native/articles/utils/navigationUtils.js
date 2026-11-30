/**
 * Calculates adjacent nodes and their positions relative to the active article
 */
export const calculateAdjacentNodes = (
  activeArticle,
  data,
  articlePositions
) => {
  if (!activeArticle) return [];

  // Find all connected nodes
  const connected = data.links.reduce(
    (acc, link) => {
      if (link.source === activeArticle.id) {
        acc.outgoing.push(data.nodes.find((n) => n.id === link.target));
      }
      if (link.target === activeArticle.id) {
        acc.incoming.push(data.nodes.find((n) => n.id === link.source));
      }
      return acc;
    },
    { incoming: [], outgoing: [] }
  );

  // Calculate position and angle for each adjacent node
  const activePos = articlePositions.get(activeArticle?.id);
  if(!activePos)return [];
  return [...connected.incoming, ...connected.outgoing]
    .filter((node) => node && articlePositions.get(node.id))
    .map((node) => {
      const pos = articlePositions.get(node.id);
      const dx = pos.x - activePos.x;
      const dy = pos.y - activePos.y;
      const angle = Math.atan2(dy, dx) * (180 / Math.PI);
      const distance = Math.sqrt(dx * dx + dy * dy);

      return {
        node,
        angle,
        distance,
        isOutgoing: connected.outgoing.includes(node),
      };
    });
};

/**
 * Calculates the position and style properties for navigation arrows
 */
export const calculateArrowPosition = (adjacent) => {
  const radius = 45;
  const centerX = 50;
  const centerY = 50;

  // Convert angle to positive degrees (0-360)
  const normalizedAngle =
    adjacent.angle < 0 ? adjacent.angle + 360 : adjacent.angle;

  // Calculate position on the circle
  const x = centerX + radius * Math.cos((normalizedAngle * Math.PI) / 180);
  const y = centerY + radius * Math.sin((normalizedAngle * Math.PI) / 180);

  // For outgoing connections: arrow points away from center (same as angle)
  // For incoming connections: arrow points towards center (angle + 180)
  const arrowRotation = adjacent.isOutgoing
    ? normalizedAngle
    : normalizedAngle + 180;

  return {
    position: { x, y },
    normalizedAngle,
    arrowRotation,
  };
};

/**
 * Calculates preview card position based on the angle
 */
export const calculatePreviewPosition = (angle, position) => {
  // Normalize angle to 0-360 if needed
  const normalizedAngle = angle < 0 ? angle + 360 : angle;

  // Default position (right side)
  let styles = {
    left: "100%",
    top: "50%",
    transform: "translate(1rem, -50%)",
  };

  // Adjust based on screen position first (takes precedence)
  if (position) {
    const x = position.x;
    const y = position.y;

    if (x > 75) {
      // Near right edge - show on left
      return {
        right: "100%",
        top: "50%",
        transform: "translate(-1rem, -50%)",
      };
    }

    if (x < 25) {
      // Near left edge - show on right
      return {
        left: "100%",
        top: "50%",
        transform: "translate(1rem, -50%)",
      };
    }

    if (y < 25) {
      // Near top - show below
      return {
        left: "50%",
        top: "100%",
        transform: "translate(-50%, 1rem)",
      };
    }

    if (y > 75) {
      // Near bottom - show above
      return {
        left: "50%",
        bottom: "100%",
        transform: "translate(-50%, -1rem)",
      };
    }
  }

  // If not near edges, position based on angle
  if (normalizedAngle >= 45 && normalizedAngle < 135) {
    // Bottom
    styles = {
      left: "50%",
      top: "100%",
      transform: "translate(-50%, 1rem)",
    };
  } else if (normalizedAngle >= 135 && normalizedAngle < 225) {
    // Left
    styles = {
      right: "100%",
      top: "50%",
      transform: "translate(-1rem, -50%)",
    };
  } else if (normalizedAngle >= 225 && normalizedAngle < 315) {
    // Top
    styles = {
      left: "50%",
      bottom: "100%",
      transform: "translate(-50%, -1rem)",
    };
  }
  // else: Right side (default styles)

  return styles;
};
