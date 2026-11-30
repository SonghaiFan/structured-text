import React from "react";
"use client";

import { useState, useEffect, useRef } from "react";
import { HiArrowDown } from "react-icons/hi";
import {
  TbArrowBigDownLines,
  TbHandGrab,
  TbDragDrop,
  TbPointer,
  TbZoomPan,
  TbClick,
} from "react-icons/tb";

export default function ActionIndicator({ type, containerRef }) {
  const [isVisible, setIsVisible] = useState(true);
  const scrollHandlerRef = useRef(null);

  useEffect(() => {
    if (type === "_scroll" && containerRef?.current) {
      const container = containerRef.current;

      const handleScroll = () => {
        setIsVisible(false);
        container.removeEventListener("scroll", scrollHandlerRef.current);
      };

      scrollHandlerRef.current = handleScroll;
      container.addEventListener("scroll", scrollHandlerRef.current);

      return () => {
        if (scrollHandlerRef.current) {
          container.removeEventListener("scroll", scrollHandlerRef.current);
        }
      };
    }
  }, [type, containerRef]);

  if (!isVisible) return null;

  const indicators = {
    _scroll: (
      <div className="absolute bottom-0 left-0 w-full">
        <div className="h-32 bg-gradient-to-t from-white to-transparent" />
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 animate-bounce">
          <div className="flex flex-col items-center">
            <div className="bg-black/10 backdrop-blur-sm rounded-full p-2">
              <div className="flex flex-col items-center text-gray-600">
                <HiArrowDown className="w-3 h-3" />
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    zoom: (
      <div className="bg-black/10 backdrop-blur-sm rounded-full p-2">
        <div className="flex items-center gap-1 text-gray-600">
          <TbZoomPan className="w-5 h-5" />
          <span className="text-xs font-medium">Zoom</span>
        </div>
      </div>
    ),
    pan: (
      <div className="bg-black/10 backdrop-blur-sm rounded-full p-2">
        <div className="flex items-center gap-1 text-gray-600">
          <TbHandGrab className="w-5 h-5" />
          <span className="text-xs font-medium">Pan</span>
        </div>
      </div>
    ),
    hover: (
      <div className="bg-black/10 backdrop-blur-sm rounded-full p-2">
        <div className="flex items-center gap-1 text-gray-600">
          <TbPointer className="w-5 h-5" />
          <span className="text-xs font-medium">Hover</span>
        </div>
      </div>
    ),
    drag: (
      <div className="bg-black/10 backdrop-blur-sm rounded-full p-2">
        <div className="flex items-center gap-1 text-gray-600">
          <TbDragDrop className="w-5 h-5" />
          <span className="text-xs font-medium">Drag</span>
        </div>
      </div>
    ),
    scroll: (
      <div className="bg-black/10 backdrop-blur-sm rounded-full p-2">
        <div className="flex items-center gap-1 text-gray-600">
          <TbArrowBigDownLines className="w-5 h-5" />
          <span className="text-xs font-medium">Scroll</span>
        </div>
      </div>
    ),
    click: (
      <div className="bg-black/10 backdrop-blur-sm rounded-full p-2">
        <div className="flex items-center gap-1 text-gray-600">
          <TbClick className="w-5 h-5" />
          <span className="text-xs font-medium">Click</span>
        </div>
      </div>
    ),
  };

  return indicators[type];
}
