"use client";
import type {ReactNode} from "react";
import {ResizableGrid, type GridBridge} from "../../../ui/resizable-grid";
export function NarrativeSlots({slots,bridge}:{slots:{reader:ReactNode;topRight:ReactNode;bottomLeft:ReactNode;bottomRight:ReactNode};bridge?:GridBridge}) {
  const renderPanel = (content: ReactNode) => (
    <div className="h-full bg-white border border-gray-200 shadow-sm">
      <div className="h-full overflow-auto" data-text-viewport="">
        {content}
      </div>
    </div>
  );
  return <ResizableGrid bridge={bridge} topLeft={renderPanel(slots.reader)} topRight={renderPanel(slots.topRight)} bottomLeft={renderPanel(slots.bottomLeft)} bottomRight={renderPanel(slots.bottomRight)}/>;
}
