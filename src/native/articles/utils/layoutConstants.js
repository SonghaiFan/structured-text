// Core layout dimensions
export const NODE = {
  WIDTH: 100,
  HEIGHT: 50,
};

export const LINK = {
  WIDTH: 2.5,
  COLOR: "#9CA3AF",
};

// Zoom settings
export const ZOOM = {
  MIN: 0.1,
  MAX: 4,
  INITIAL: 0.3,
  MINI_SCALE: 2,
};

// Animation timings
export const ANIMATION = {
  DURATION: 750,
  DELAY: 100,
};

// Force layout settings
export const FORCE = {
  LINK_DISTANCE: NODE.WIDTH * 1.25,
  CHARGE_STRENGTH: -NODE.WIDTH * 3.125,
  COLLISION_RADIUS: Math.max(NODE.WIDTH, NODE.HEIGHT),
  LINK_WIDTH: LINK.WIDTH,
  LINK_STRENGTH: 0.1,
};

// DAG layout settings
export const DAG = {
  // Regular layout
  LAYER_SPACING: NODE.WIDTH,
  NODE_SPACING: NODE.WIDTH / 2,
  LINK_WIDTH: LINK.WIDTH,

  // Mini layout
  MINI_NODE_SIZE: NODE.WIDTH * 0.2,
  MINI_NODE_SPACING: NODE.WIDTH * 0.5,
  MINI_LAYER_SPACING: NODE.WIDTH * 0.75,
  MINI_LINK_WIDTH: LINK.WIDTH,
};
