"use client";

import { useEffect, useState, useMemo, useRef } from "react";
import { NarrativeEvent } from "../../../../types/lite";
import { PURE_TEXT_CONFIG } from "./pure-text-config";

interface PureTextSearchProps {
  events: NarrativeEvent[];
  controlledQuery?: string;
  onControlledQuery?: (value: string) => void;
  onSearchResults: (results: NarrativeEvent[]) => void;
  onSearchQueryChange: (query: string) => void;
}

export function PureTextSearch({
  events,
  controlledQuery,
  onControlledQuery,
  onSearchResults,
  onSearchQueryChange,
}: PureTextSearchProps) {
  const [localQuery, setLocalQuery] = useState("");
  const searchQuery = controlledQuery ?? localQuery;
  const setSearchQuery = onControlledQuery ?? setLocalQuery;
  const { text } = PURE_TEXT_CONFIG;
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Initialize Fuse search with text-only search
  const fuse = useMemo(() => {
    if (controlledQuery !== undefined) return null;
    return import("fuse.js").then(({default: Fuse}) => new Fuse(events, {
      keys: ["text"],
      includeScore: true,
      threshold: 0.1, // Lower threshold for more exact matching
      ignoreLocation: true,
      useExtendedSearch: true,
      isCaseSensitive: false,
      minMatchCharLength: 1,
    }));
  }, [events, controlledQuery !== undefined]);

  // Override browser default search with our custom search
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Check for Ctrl+F or Cmd+F (browser search shortcut)
      if (
        (e.ctrlKey || e.metaKey) &&
        e.key === "f" &&
        (!onControlledQuery ||
          searchInputRef.current
            ?.closest("[data-native-reader]")
            ?.contains(document.activeElement))
      ) {
        e.preventDefault(); // Prevent default browser search

        // Focus on our search input
        if (searchInputRef.current) {
          searchInputRef.current.focus();
        }
      }
    };

    // Add the event listener
    window.addEventListener("keydown", handleKeyDown);

    // Clean up on unmount
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  // Scope-controlled readers already receive filtered events. Legacy standalone
  // readers keep the same Fuse semantics without loading the engine for scope consumers.
  useEffect(() => {
    let active = true;
    const query = searchQuery.trim();
    if (!query || !fuse) {
      onSearchResults(events);
      onSearchQueryChange(query);
    } else {
      void fuse.then(engine => {
        if (!active) return;
        onSearchResults(engine.search(query).map(result => result.item));
        onSearchQueryChange(query);
      });
    }
    return () => { active = false; };
  }, [searchQuery, events, fuse, onSearchResults, onSearchQueryChange]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchQuery(e.target.value);
  };

  return (
    <div className="relative flex-1 max-w-xl">
      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
        <svg
          className="h-4 w-4 text-gray-400"
          style={{ width: `${text.iconSize}px`, height: `${text.iconSize}px` }}
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 20 20"
          fill="currentColor"
        >
          <path
            fillRule="evenodd"
            d="M9 3.5a5.5 5.5 0 100 11 5.5 5.5 0 000-11zM2 9a7 7 0 1112.452 4.391l3.328 3.329a.75.75 0 11-1.06 1.06l-3.329-3.328A7 7 0 012 9z"
            clipRule="evenodd"
          />
        </svg>
      </div>
      <input
        ref={searchInputRef}
        aria-label="搜索文章内容"
        type="text"
        className="block w-full pl-10 pr-3 py-1.5 border border-gray-300 rounded-md leading-5 bg-white placeholder-gray-500 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
        style={{ fontSize: `${text.fontSize.meta}px` }}
        placeholder="Search article content ..."
        value={searchQuery}
        onChange={handleInputChange}
      />
      {searchQuery && (
        <button
          className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600"
          onClick={() => setSearchQuery("")}
        >
          <svg
            className="h-4 w-4"
            style={{
              width: `${text.iconSize}px`,
              height: `${text.iconSize}px`,
            }}
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path
              fillRule="evenodd"
              d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.28 7.22a.75.75 0 00-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 101.06 1.06L10 11.06l1.72 1.72a.75.75 0 101.06-1.06L11.06 10l1.72-1.72a.75.75 0 00-1.06-1.06L10 8.94 8.28 7.22z"
              clipRule="evenodd"
            />
          </svg>
        </button>
      )}
    </div>
  );
}
