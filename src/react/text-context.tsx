"use client";
import React, {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type {
  ScopeFilter,
  ScopeSpec,
  TextCollection,
  TextTarget,
} from "../collection/model";
import { createTextIndex, type TextIndex } from "../collection/scope";

type Branches = Record<string, string>;
interface TextState {
  index: TextIndex;
  selection: TextTarget | null;
  select: (target: TextTarget | null) => void;
  activeLeafByItem: Branches;
  setActiveLeaf: (itemId: string, leafId: string) => void;
}
const TextContext = createContext<TextState | null>(null);
export interface TextProviderProps {
  data: TextCollection;
  children: ReactNode;
  selection?: TextTarget | null;
  onSelectionChange?: (target: TextTarget | null) => void;
  activeLeafByItem?: Branches;
  onActiveLeafChange?: (branches: Branches) => void;
}
export function TextProvider(props: TextProviderProps) {
  const index = useMemo(() => createTextIndex(props.data), [props.data]);
  const [localSelection, setSelection] = useState<TextTarget | null>(null);
  const [localBranches, setBranches] = useState<Branches>({});
  const selection =
    props.selection === undefined ? localSelection : props.selection;
  const activeLeafByItem = props.activeLeafByItem ?? localBranches;
  if (selection) index.resolve(selection);
  for (const [itemId, leaf] of Object.entries(activeLeafByItem)) {
    if (!index.leaves(itemId).includes(leaf))
      throw new Error("Invalid active leaf");
  }
  const value: TextState = {
    index,
    selection,
    activeLeafByItem,
    select(target) {
      if (target) index.resolve(target);
      if (props.selection === undefined) setSelection(target);
      props.onSelectionChange?.(target);
    },
    setActiveLeaf(itemId, leafId) {
      if (!index.leaves(itemId).includes(leafId))
        throw new Error("Invalid active leaf");
      const next = { ...activeLeafByItem, [itemId]: leafId };
      if (props.activeLeafByItem === undefined)
        setBranches((previous) => ({ ...previous, [itemId]: leafId }));
      props.onActiveLeafChange?.(next);
    },
  };
  return (
    <TextContext.Provider value={value}>{props.children}</TextContext.Provider>
  );
}
export function useText() {
  const value = useContext(TextContext);
  if (!value) throw new Error("TextProvider is required");
  return value;
}
interface ScopeState {
  spec: ScopeSpec;
  filter: ScopeFilter;
  setFilter: (filter: ScopeFilter) => void;
}
const ScopeContext = createContext<ScopeState | null>(null);
export type TextScopeProps = ScopeSpec & {
  children: ReactNode;
  filter?: ScopeFilter;
  onFilterChange?: (filter: ScopeFilter) => void;
};
export function TextScope(props: TextScopeProps) {
  const { index } = useText();
  const [localFilter, setLocalFilter] = useState<ScopeFilter>({});
  const spec: ScopeSpec =
    props.level === "items"
      ? { level: "items", itemIds: props.itemIds }
      : { level: "blocks", itemId: props.itemId };
  index.scope(spec);
  const filter = props.filter ?? localFilter;
  return (
    <ScopeContext.Provider
      value={{
        spec,
        filter,
        setFilter(next) {
          if (props.filter === undefined) setLocalFilter(next);
          props.onFilterChange?.(next);
        },
      }}
    >
      {props.children}
    </ScopeContext.Provider>
  );
}
/** Each view chooses its branch projection; scopes never collapse the full tree. */
export function useTextScope(options: { branches?: "all" | "active" } = {}) {
  const text = useText();
  const scope = useContext(ScopeContext);
  if (!scope) throw new Error("TextScope is required");
  const activeLeafId =
    scope.spec.level === "blocks"
      ? text.activeLeafByItem[scope.spec.itemId]
      : undefined;
  return {
    ...scope,
    targets: text.index.project(scope.spec, {
      ...options,
      activeLeafId,
      filter: scope.filter,
    }),
  };
}
