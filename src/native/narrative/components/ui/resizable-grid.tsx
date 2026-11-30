"use client";

import { useState, useRef, useEffect, useId } from "react";
import {
  Panel,
  PanelGroup,
  PanelResizeHandle,
  ImperativePanelGroupHandle,
} from "react-resizable-panels";
import { ExpandButton } from "./expand-button";

export type GridSection = "topRight" | "bottomLeft" | "bottomRight";
export interface GridBridge {
  focus?: GridSection | null;
  resetKey?: number;
  direction?: "horizontal" | "vertical";
  leftSize?: number;
  rightTopSize?: number;
  onExpand?: (section: GridSection | null) => void;
  onLayout?: (layout: {
    horizontal: number[];
    left: number[];
    right: number[];
  }) => void;
}
interface ResizableGridProps {
  bridge?: GridBridge;
  topLeft: React.ReactNode;
  topRight: React.ReactNode;
  bottomLeft: React.ReactNode;
  bottomRight: React.ReactNode;
  className?: string;
}

export function ResizableGrid({
  topLeft,
  topRight,
  bottomLeft,
  bottomRight,
  className = "",
  bridge,
}: ResizableGridProps) {
  // Panel configuration with proportions matching the screenshot
  // These values must add up to exactly 100
  const uid = useId(),
    root = useRef<HTMLDivElement>(null);
  const DEFAULT_LEFT_WIDTH = bridge?.leftSize ?? 50;
  const DEFAULT_TOP_HEIGHT = 45;
  const vertical=bridge?.direction === "vertical";
  const RIGHT_TOP=bridge?.rightTopSize??45;

  // Min/max constraints
  const MIN_SIZE = 0;
  const MAX_SIZE = 100;

  // Track panel sizes
  const [horizontalSizes, setHorizontalSizes] = useState([
    DEFAULT_LEFT_WIDTH,
    100 - DEFAULT_LEFT_WIDTH,
  ]);
  const [leftVerticalSizes, setLeftVerticalSizes] = useState([
    DEFAULT_TOP_HEIGHT,
    100 - DEFAULT_TOP_HEIGHT,
  ]);
  const [rightVerticalSizes, setRightVerticalSizes] = useState([
    bridge?.rightTopSize ?? DEFAULT_TOP_HEIGHT,
    100 - (bridge?.rightTopSize ?? DEFAULT_TOP_HEIGHT),
  ]);
  const [isDragging, setIsDragging] = useState(false);
  const [expandedSection, setExpandedSection] = useState<
    "topRight" | "bottomLeft" | "bottomRight" | null
  >(null);
  const [visibleHandles, setVisibleHandles] = useState({
    horizontal: false,
    verticalLeft: false,
    verticalRight: false,
  });

  // References to panel groups for programmatic resizing
  const leftPanelGroupRef = useRef<ImperativePanelGroupHandle>(null);
  const rightPanelGroupRef = useRef<ImperativePanelGroupHandle>(null);
  const horizontalPanelGroupRef = useRef<ImperativePanelGroupHandle>(null);

  // Handle panel layout changes with detailed logging
  const handleHorizontalLayoutChange = (sizes: number[]) => {
    setHorizontalSizes(sizes);
  };

  const handleLeftVerticalLayoutChange = (sizes: number[]) => {
    setLeftVerticalSizes(sizes);
  };

  const handleRightVerticalLayoutChange = (sizes: number[]) => {
    setRightVerticalSizes(sizes);
  };

  // Handle expand button clicks
  const handleExpand = (section: "topRight" | "bottomLeft" | "bottomRight") => {
    // If clicking the same section that's already expanded, restore default layout
    if (expandedSection === section) {
      // Restore default layout
      horizontalPanelGroupRef.current?.setLayout([
        DEFAULT_LEFT_WIDTH,
        100 - DEFAULT_LEFT_WIDTH,
      ]);
      leftPanelGroupRef.current?.setLayout([
        DEFAULT_TOP_HEIGHT,
        100 - DEFAULT_TOP_HEIGHT,
      ]);
      rightPanelGroupRef.current?.setLayout([
        RIGHT_TOP,
        100 - RIGHT_TOP,
      ]);
      setExpandedSection(null);
      bridge?.onExpand?.(null);
      // Hide all resize handles when no section is expanded
      setVisibleHandles({
        horizontal: false,
        verticalLeft: false,
        verticalRight: false,
      });
      return;
    }

    // Otherwise, expand the clicked section while keeping top left visible
    switch (section) {
      case "topRight":
        // Expand right column and top section to full, keeping top left visible and full height
        horizontalPanelGroupRef.current?.setLayout([
          DEFAULT_LEFT_WIDTH,
          100 - DEFAULT_LEFT_WIDTH,
        ]);
        leftPanelGroupRef.current?.setLayout([100, 0]); // Make top left full height
        rightPanelGroupRef.current?.setLayout([100, 0]);
        // Show only horizontal resize handle
        setVisibleHandles({
          horizontal: true,
          verticalLeft: false,
          verticalRight: false,
        });
        break;
      case "bottomLeft":
        // Expand left column and bottom section to full, keeping top left visible
        horizontalPanelGroupRef.current?.setLayout([100, 0]);
        leftPanelGroupRef.current?.setLayout([
          DEFAULT_TOP_HEIGHT,
          100 - DEFAULT_TOP_HEIGHT,
        ]);
        // Show only vertical left resize handle
        setVisibleHandles({
          horizontal: false,
          verticalLeft: true,
          verticalRight: false,
        });
        break;
      case "bottomRight":
        // Expand right column and bottom section to full, keeping top left visible and full height
        horizontalPanelGroupRef.current?.setLayout([
          DEFAULT_LEFT_WIDTH,
          100 - DEFAULT_LEFT_WIDTH,
        ]);
        leftPanelGroupRef.current?.setLayout([100, 0]); // Make top left full height
        rightPanelGroupRef.current?.setLayout([0, 100]);
        // Show only horizontal resize handle
        setVisibleHandles({
          horizontal: true,
          verticalLeft: false,
          verticalRight: false,
        });
        break;
    }
    setExpandedSection(section);
    bridge?.onExpand?.(section);
  };

  useEffect(() => {
    if (bridge?.focus !== undefined && bridge.focus !== expandedSection) {
      const section = bridge.focus ?? expandedSection;
      if (section) handleExpand(section);
    }
  }, [bridge?.focus]);
  useEffect(() => {
    if (!bridge?.resetKey) return;
    horizontalPanelGroupRef.current?.setLayout([
      DEFAULT_LEFT_WIDTH,
      100 - DEFAULT_LEFT_WIDTH,
    ]);
    leftPanelGroupRef.current?.setLayout([45, 55]);
    rightPanelGroupRef.current?.setLayout([
      bridge.rightTopSize ?? 45,
      100 - (bridge.rightTopSize ?? 45),
    ]);
    setExpandedSection(null);
    setVisibleHandles({
      horizontal: false,
      verticalLeft: false,
      verticalRight: false,
    });
  }, [bridge?.resetKey]);
  const onLayoutRef = useRef(bridge?.onLayout);
  onLayoutRef.current = bridge?.onLayout;
  useEffect(() => {
    onLayoutRef.current?.({
      horizontal: horizontalSizes,
      left: leftVerticalSizes,
      right: rightVerticalSizes,
    });
  }, [horizontalSizes, leftVerticalSizes, rightVerticalSizes]);
  const dragCleanup = useRef<(() => void) | null>(null);
  useEffect(() => () => dragCleanup.current?.(), []);

  // Handle cross-section drag
  const handleCrossDragStart = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);

    dragCleanup.current?.();
    const bounds = root.current!.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const startHorizontal = horizontalSizes[0];
    const startLeftVertical = leftVerticalSizes[0];

    const handleMouseMove = (moveEvent: MouseEvent) => {
      const deltaX =
        ((moveEvent.clientX - startX) / Math.max(1, bounds.width)) * 100;
      const deltaY =
        ((moveEvent.clientY - startY) / Math.max(1, bounds.height)) * 100;

      // Update horizontal sizes (width) with constraints
      const newHorizontalSize = Math.max(
        MIN_SIZE,
        Math.min(MAX_SIZE, startHorizontal + (vertical?deltaY:deltaX)),
      );
      horizontalPanelGroupRef.current?.setLayout([
        newHorizontalSize,
        100 - newHorizontalSize,
      ]);

      // Update vertical sizes (height) for both columns with constraints
      const newVerticalSize = Math.max(
        MIN_SIZE,
        Math.min(MAX_SIZE, startLeftVertical + (vertical?deltaX:deltaY)),
      );
      leftPanelGroupRef.current?.setLayout([
        newVerticalSize,
        100 - newVerticalSize,
      ]);
      rightPanelGroupRef.current?.setLayout([
        newVerticalSize,
        100 - newVerticalSize,
      ]);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };

    dragCleanup.current = () => {
      document.removeEventListener("mousemove", handleMouseMove);
      document.removeEventListener("mouseup", handleMouseUp);
    };
    document.addEventListener("mousemove", handleMouseMove);
    document.addEventListener("mouseup", handleMouseUp);
  };

  return (
    <div
      ref={root}
      data-native-grid="true"
      data-expanded-section={expandedSection ?? ""}
      className={`h-full w-full ${className} relative`}
    >
      {/* Main grid layout */}
      <PanelGroup
        ref={horizontalPanelGroupRef}
        direction={bridge?.direction ?? "horizontal"}
        onLayout={handleHorizontalLayoutChange}
        className="h-full w-full"
      >
        {/* Left column */}
        <Panel
          id={`${uid}-left-column`}
          defaultSize={DEFAULT_LEFT_WIDTH}
          minSize={MIN_SIZE}
          className="h-full"
        >
          <PanelGroup
            ref={leftPanelGroupRef}
            direction={vertical?"horizontal":"vertical"}
            onLayout={handleLeftVerticalLayoutChange}
            className="h-full"
          >
            {/* Top left panel */}
            <Panel
              id={`${uid}-top-left`}
              defaultSize={DEFAULT_TOP_HEIGHT}
              minSize={MIN_SIZE}
              className="h-full relative"
            >
              {topLeft}
            </Panel>
            <PanelResizeHandle
              id={`${uid}-vertical-left-resize-handle`}
              aria-label="vertical-left-resize-handle"
              className={`${vertical?"w-1 h-full":"w-full h-1"} bg-gray-200 hover:bg-gray-300 transition-colors ${
                visibleHandles.verticalLeft ? "" : "hidden"
              }`}
            />
            {/* Bottom left panel */}
            <Panel
              id={`${uid}-bottom-left`}
              defaultSize={100 - DEFAULT_TOP_HEIGHT}
              minSize={MIN_SIZE}
              className="h-full relative"
            >
              <ExpandButton
                isExpanded={expandedSection === "bottomLeft"}
                onClick={() => handleExpand("bottomLeft")}
              />
              {bottomLeft}
            </Panel>
          </PanelGroup>
        </Panel>

        <PanelResizeHandle
          id={`${uid}-horiztonal-grid-resize-handle`}
          aria-label="horiztonal-grid-resize-handle"
          className={`${vertical?"w-full h-1":"w-1 h-full"} bg-gray-200 hover:bg-gray-300 transition-colors ${
            visibleHandles.horizontal ? "" : "hidden"
          }`}
        />

        {/* Right column */}
        <Panel
          id={`${uid}-right-column`}
          defaultSize={100 - DEFAULT_LEFT_WIDTH}
          minSize={MIN_SIZE}
          className="h-full"
        >
          <PanelGroup
            ref={rightPanelGroupRef}
            direction={vertical?"horizontal":"vertical"}
            onLayout={handleRightVerticalLayoutChange}
            className="h-full"
          >
            {/* Top right panel */}
            <Panel
              id={`${uid}-top-right`}
              defaultSize={RIGHT_TOP}
              minSize={MIN_SIZE}
              className="h-full relative"
            >
              <ExpandButton
                isExpanded={expandedSection === "topRight"}
                onClick={() => handleExpand("topRight")}
              />
              {topRight}
            </Panel>
            <PanelResizeHandle
              id={`${uid}-vertical-right-resize-handle`}
              aria-label="vertical-right-resize-handle"
              className={`${vertical?"w-1 h-full":"w-full h-1"} bg-gray-200 hover:bg-gray-300 transition-colors ${
                visibleHandles.verticalRight ? "" : "hidden"
              }`}
            />
            {/* Bottom right panel */}
            <Panel
              id={`${uid}-bottom-right`}
              defaultSize={100 - RIGHT_TOP}
              minSize={MIN_SIZE}
              className="h-full relative"
            >
              <ExpandButton
                isExpanded={expandedSection === "bottomRight"}
                onClick={() => handleExpand("bottomRight")}
              />
              {bottomRight}
            </Panel>
          </PanelGroup>
        </Panel>
      </PanelGroup>

      {/* Cross-section handle*/}
      <div
        className={`absolute w-10 h-10 cursor-move transform -translate-x-1/2 -translate-y-1/2 z-50 flex items-center justify-center ${
          expandedSection ? "hidden" : ""
        } ${isDragging ? "scale-110" : ""}`}
        style={{
          left: `${vertical?leftVerticalSizes[0]:horizontalSizes[0]}%`,
          top: `${vertical?horizontalSizes[0]:leftVerticalSizes[0]}%`,
        }}
        role="separator"
        aria-label="调整四面板"
        tabIndex={0}
        onKeyDown={(e) => {
          const step = e.shiftKey ? 10 : 2;
          if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
            e.preventDefault();
            const n = Math.max(
              0,
              Math.min(
                100,
                horizontalSizes[0] + (e.key === "ArrowRight" ? step : -step),
              ),
            );
            horizontalPanelGroupRef.current?.setLayout([n, 100 - n]);
          }
          if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            const n = Math.max(
              0,
              Math.min(
                100,
                leftVerticalSizes[0] + (e.key === "ArrowDown" ? step : -step),
              ),
            );
            leftPanelGroupRef.current?.setLayout([n, 100 - n]);
            rightPanelGroupRef.current?.setLayout([n, 100 - n]);
          }
        }}
        onMouseDown={handleCrossDragStart}
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M12 4v16M4 12h16"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
    </div>
  );
}
