export type GalleryScene = "article" | "chat" | "events";
export const galleryGroups = [
  "阅读与卡片",
  "时间投影",
  "关系投影",
  "标注分布",
  "组合布局",
] as const;
export interface GalleryEntry {
  id: string;
  title: string;
  group: (typeof galleryGroups)[number];
  form: string;
  projection: string;
  layout: string;
  native: string;
  scope?: "items";
  chatOnly?: boolean;
}
export const galleryEntries: GalleryEntry[] = [
  {
    id: "reader",
    title: "TextReader",
    group: "阅读与卡片",
    form: "原文阅读",
    projection: "正文／消息",
    layout: "文本优先",
    native: "PureTextDisplay / ChatReader",
  },
  ...(["grid", "list", "paged"] as const).map((layout) => ({
    id: `cards-${layout}`,
    title: `TextCards · ${layout}`,
    group: "阅读与卡片" as const,
    form: "文本卡片",
    projection: "当前 scope 内容",
    layout,
    native: layout === "paged" ? "FlashCard" : "MagazineLayout / NewsCard",
  })),
  ...(["timeline", "topics", "sequence"] as const).map((mode) => ({
    id: `time-${mode}`,
    title: `TimePlot · ${mode}`,
    group: "时间投影" as const,
    form: "时间图",
    projection:
      mode === "sequence"
        ? "叙事顺序 × 时间"
        : mode === "topics"
          ? "主题 × 时间"
          : "事件 × 时间",
    layout: "图形优先",
    native:
      mode === "sequence" ? "NarrativeTimeVisual" : "NarrativeTopicVisual",
  })),
  ...(["layered", "force"] as const).map((layout) => ({
    id: `graph-${layout}`,
    title: `RelationGraph · ${layout}`,
    group: "关系投影" as const,
    form: "节点连线",
    projection: "引用／父子／显式关系",
    layout,
    native: layout === "force" ? "ForceLayout" : "DagLayout",
  })),
  ...(["entities", "topics"] as const).flatMap((field) =>
    (["order", "time"] as const).map((axis) => ({
      id: `tracks-${field}-${axis}`,
      title: `OccurrenceTracks · ${field} / ${axis}`,
      group: "标注分布" as const,
      form: "原纵向轨道",
      projection: `${field} × ${axis}`,
      layout: "图形优先",
      native: "EntityDisplay / EntityVisual",
    })),
  ),
  ...(["references", "map-references", "map-cards", "navigation"] as const).map(
    (mode) => ({
      id: mode,
      title: `TextExplorer · ${mode}`,
      group: "组合布局" as const,
      form: "原组件组合",
      projection: "内容与关系",
      layout: mode,
      native: {
        references: "ReferenceSummaryLayout",
        "map-references": "MapReferenceSummaryLayout",
        "map-cards": "MapMagazineLayout",
        navigation: "NavMapLayout",
      }[mode],
    }),
  ),
  {
    id: "overview",
    title: "TextOverview",
    group: "组合布局",
    form: "组合容器",
    projection: "正文 + 关系",
    layout: "可调文本／图形比例",
    native: "TextReader + RelationGraph",
  },
  {
    id: "workbench",
    title: "TextWorkbench",
    group: "组合布局",
    form: "多视图工作台",
    projection: "正文 + 关系 + 时间 + 分布",
    layout: "原四面板／展开／恢复",
    native: "NarrativeSlots / ResizableGrid",
  },
  ...(["reader", "cards", "graph", "matrix"] as const).map((mode) => ({
    id: `collection-${mode}`,
    title: `TextCollectionView · ${mode}`,
    group: "组合布局" as const,
    form: "集合视图",
    projection: "集合条目",
    layout: mode,
    native: `Collection${mode[0].toUpperCase() + mode.slice(1)}`,
    scope: "items" as const,
  })),
  {
    id: "conversation",
    title: "TextConversation",
    group: "组合布局",
    form: "对话四面板",
    projection: "路径／回复／参与者／工具内容",
    layout: "原四面板",
    native: "ConversationPanels",
    chatOnly: true,
  },
];
export function galleryScope(scene: GalleryScene, entry: GalleryEntry) {
  return scene === "events" || entry.scope === "items"
    ? { level: "items" as const }
    : {
        level: "blocks" as const,
        itemId: scene === "article" ? "article" : "chat",
      };
}
export function galleryUsage(scene: GalleryScene, id: string) {
  const clock = scene === "chat" ? "created_time" : "real_time",
    edges =
      scene === "article"
        ? "citations"
        : scene === "chat"
          ? "parent"
          : "relations";
  const graph = `<RelationGraph edges="${edges}" layout="layered" />`;
  if (id === "reader")
    return `<TextReader presentation="${scene === "chat" ? "conversation" : "document"}" />`;
  if (id.startsWith("cards-"))
    return `<TextCards arrangement="${id.slice(6)}" detail="preview" />`;
  if (id.startsWith("time-"))
    return id === "time-sequence"
      ? `<TimePlot mode="sequence" order="source" timeField="${clock}" />`
      : `<TimePlot mode="timeline" ${id === "time-topics" ? 'groupBy={{field:"topics"}} ' : ""}timeField="${clock}" />`;
  if (id.startsWith("graph-"))
    return `<RelationGraph edges="${edges}" layout="${id.slice(6)}" />`;
  if (id.startsWith("tracks-")) {
    const [, field, axis] = id.split("-");
    return `<OccurrenceTracks category={{field:"${field}"}} ${axis === "time" ? `axis="time" timeField="${clock}"` : 'order="source"'} />`;
  }
  if (id === "overview")
    return `<TextOverview contentRatio={60}\n  content={<div style={{height:600}}><TextReader /></div>}\n  overview={${graph}}\n/>`;
  if (id === "workbench")
    return `<TextWorkbench\n  reader={<TextReader presentation="${scene === "chat" ? "conversation" : "document"}" />}\n  views={[\n    {id:"relations", title:"关系", content:${graph}},\n    {id:"time", title:"时间", content:<TimePlot mode="timeline" timeField="${clock}" />},\n    {id:"tracks", title:"分布", content:<OccurrenceTracks category={{field:"entities"}} />}\n  ]}\n/>`;
  if (id === "conversation") return "<TextConversation />";
  if (id.startsWith("collection-"))
    return `<TextCollectionView mode="${id.slice(11)}" timeField="${clock}" />`;
  return `<TextExplorer mode="${id}" edges="${edges}" />`;
}
