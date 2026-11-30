import type { NarrativeEvent } from "../../../../types/lite";
import type * as d3 from "d3";
export interface EntityRenderBridge {
  universeEvents: NarrativeEvent[];
  rowScale?: (height: number) => {
    scale: d3.ScaleLinear<number, number>;
    axis: d3.Axis<d3.NumberValue>;
  };
  onRender?: (svg: SVGSVGElement, header: HTMLDivElement) => void;
  timeAxis?: boolean;
}
