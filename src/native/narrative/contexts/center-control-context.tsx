import { createContext, useContext } from "react";
export const CenterControlContext = createContext<{
  selectedEventId: number | null;
  setSelectedEventId: (id: number | null) => void;
} | null>(null);
export function useCenterControl() {
  const value = useContext(CenterControlContext);
  if (!value) throw new Error("Narrative interaction bridge required");
  return value;
}
