export interface TimeRenderBridge {
  domain?: [Date, Date];
  formatDate?: (date: Date) => string;
  maxOrder?: number;
  connections?: ReadonlySet<string>;
  onRender?: (svg: SVGSVGElement) => void;
}
