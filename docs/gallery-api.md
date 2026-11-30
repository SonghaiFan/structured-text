# Gallery 场景用法

由 `npm run docs` 从当前 Gallery catalog 生成。组件均从 `structured-text/react` 导入，应用导入 `structured-text/styles.css`，并给阅读容器明确高度。以下片段放在 React 组件内；collection 使用 Gallery 对应场景 JSON，完整接入见 [3 分钟上手](getting-started.md)。

## TextReader

阅读与卡片 · 形式：原文阅读 · 投影：正文／消息 · 布局：文本优先

原渲染器：PureTextDisplay / ChatReader

### article

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="article">
    <TextReader presentation="document" />
  </TextScope>
</TextProvider>
```

### chat

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="chat">
    <TextReader presentation="conversation" />
  </TextScope>
</TextProvider>
```

### events

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <TextReader presentation="document" />
  </TextScope>
</TextProvider>
```

## TextCards · grid

阅读与卡片 · 形式：文本卡片 · 投影：当前 scope 内容 · 布局：grid

原渲染器：MagazineLayout / NewsCard

### article

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="article">
    <TextCards arrangement="grid" detail="preview" />
  </TextScope>
</TextProvider>
```

### chat

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="chat">
    <TextCards arrangement="grid" detail="preview" />
  </TextScope>
</TextProvider>
```

### events

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <TextCards arrangement="grid" detail="preview" />
  </TextScope>
</TextProvider>
```

## TextCards · list

阅读与卡片 · 形式：文本卡片 · 投影：当前 scope 内容 · 布局：list

原渲染器：MagazineLayout / NewsCard

### article

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="article">
    <TextCards arrangement="list" detail="preview" />
  </TextScope>
</TextProvider>
```

### chat

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="chat">
    <TextCards arrangement="list" detail="preview" />
  </TextScope>
</TextProvider>
```

### events

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <TextCards arrangement="list" detail="preview" />
  </TextScope>
</TextProvider>
```

## TextCards · paged

阅读与卡片 · 形式：文本卡片 · 投影：当前 scope 内容 · 布局：paged

原渲染器：FlashCard

### article

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="article">
    <TextCards arrangement="paged" detail="preview" />
  </TextScope>
</TextProvider>
```

### chat

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="chat">
    <TextCards arrangement="paged" detail="preview" />
  </TextScope>
</TextProvider>
```

### events

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <TextCards arrangement="paged" detail="preview" />
  </TextScope>
</TextProvider>
```

## TimePlot · timeline

时间投影 · 形式：时间图 · 投影：事件 × 时间 · 布局：图形优先

原渲染器：NarrativeTopicVisual

### article

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="article">
    <TimePlot mode="timeline" timeField="real_time" />
  </TextScope>
</TextProvider>
```

### chat

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="chat">
    <TimePlot mode="timeline" timeField="created_time" />
  </TextScope>
</TextProvider>
```

### events

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <TimePlot mode="timeline" timeField="real_time" />
  </TextScope>
</TextProvider>
```

## TimePlot · topics

时间投影 · 形式：时间图 · 投影：主题 × 时间 · 布局：图形优先

原渲染器：NarrativeTopicVisual

### article

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="article">
    <TimePlot mode="timeline" groupBy={{field:"topics"}} timeField="real_time" />
  </TextScope>
</TextProvider>
```

### chat

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="chat">
    <TimePlot mode="timeline" groupBy={{field:"topics"}} timeField="created_time" />
  </TextScope>
</TextProvider>
```

### events

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <TimePlot mode="timeline" groupBy={{field:"topics"}} timeField="real_time" />
  </TextScope>
</TextProvider>
```

## TimePlot · sequence

时间投影 · 形式：时间图 · 投影：叙事顺序 × 时间 · 布局：图形优先

原渲染器：NarrativeTimeVisual

### article

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="article">
    <TimePlot mode="sequence" order="source" timeField="real_time" />
  </TextScope>
</TextProvider>
```

### chat

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="chat">
    <TimePlot mode="sequence" order="source" timeField="created_time" />
  </TextScope>
</TextProvider>
```

### events

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <TimePlot mode="sequence" order="source" timeField="real_time" />
  </TextScope>
</TextProvider>
```

## RelationGraph · layered

关系投影 · 形式：节点连线 · 投影：引用／父子／显式关系 · 布局：layered

原渲染器：DagLayout

### article

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="article">
    <RelationGraph edges="citations" layout="layered" />
  </TextScope>
</TextProvider>
```

### chat

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="chat">
    <RelationGraph edges="parent" layout="layered" />
  </TextScope>
</TextProvider>
```

### events

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <RelationGraph edges="relations" layout="layered" />
  </TextScope>
</TextProvider>
```

## RelationGraph · force

关系投影 · 形式：节点连线 · 投影：引用／父子／显式关系 · 布局：force

原渲染器：ForceLayout

### article

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="article">
    <RelationGraph edges="citations" layout="force" />
  </TextScope>
</TextProvider>
```

### chat

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="chat">
    <RelationGraph edges="parent" layout="force" />
  </TextScope>
</TextProvider>
```

### events

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <RelationGraph edges="relations" layout="force" />
  </TextScope>
</TextProvider>
```

## OccurrenceTracks · entities / order

标注分布 · 形式：原纵向轨道 · 投影：entities × order · 布局：图形优先

原渲染器：EntityDisplay / EntityVisual

### article

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="article">
    <OccurrenceTracks category={{field:"entities"}} order="source" />
  </TextScope>
</TextProvider>
```

### chat

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="chat">
    <OccurrenceTracks category={{field:"entities"}} order="source" />
  </TextScope>
</TextProvider>
```

### events

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <OccurrenceTracks category={{field:"entities"}} order="source" />
  </TextScope>
</TextProvider>
```

## OccurrenceTracks · entities / time

标注分布 · 形式：原纵向轨道 · 投影：entities × time · 布局：图形优先

原渲染器：EntityDisplay / EntityVisual

### article

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="article">
    <OccurrenceTracks category={{field:"entities"}} axis="time" timeField="real_time" />
  </TextScope>
</TextProvider>
```

### chat

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="chat">
    <OccurrenceTracks category={{field:"entities"}} axis="time" timeField="created_time" />
  </TextScope>
</TextProvider>
```

### events

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <OccurrenceTracks category={{field:"entities"}} axis="time" timeField="real_time" />
  </TextScope>
</TextProvider>
```

## OccurrenceTracks · topics / order

标注分布 · 形式：原纵向轨道 · 投影：topics × order · 布局：图形优先

原渲染器：EntityDisplay / EntityVisual

### article

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="article">
    <OccurrenceTracks category={{field:"topics"}} order="source" />
  </TextScope>
</TextProvider>
```

### chat

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="chat">
    <OccurrenceTracks category={{field:"topics"}} order="source" />
  </TextScope>
</TextProvider>
```

### events

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <OccurrenceTracks category={{field:"topics"}} order="source" />
  </TextScope>
</TextProvider>
```

## OccurrenceTracks · topics / time

标注分布 · 形式：原纵向轨道 · 投影：topics × time · 布局：图形优先

原渲染器：EntityDisplay / EntityVisual

### article

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="article">
    <OccurrenceTracks category={{field:"topics"}} axis="time" timeField="real_time" />
  </TextScope>
</TextProvider>
```

### chat

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="chat">
    <OccurrenceTracks category={{field:"topics"}} axis="time" timeField="created_time" />
  </TextScope>
</TextProvider>
```

### events

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <OccurrenceTracks category={{field:"topics"}} axis="time" timeField="real_time" />
  </TextScope>
</TextProvider>
```

## TextExplorer · references

组合布局 · 形式：原组件组合 · 投影：内容与关系 · 布局：references

原渲染器：ReferenceSummaryLayout

### article

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="article">
    <TextExplorer mode="references" edges="citations" />
  </TextScope>
</TextProvider>
```

### chat

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="chat">
    <TextExplorer mode="references" edges="parent" />
  </TextScope>
</TextProvider>
```

### events

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <TextExplorer mode="references" edges="relations" />
  </TextScope>
</TextProvider>
```

## TextExplorer · map-references

组合布局 · 形式：原组件组合 · 投影：内容与关系 · 布局：map-references

原渲染器：MapReferenceSummaryLayout

### article

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="article">
    <TextExplorer mode="map-references" edges="citations" />
  </TextScope>
</TextProvider>
```

### chat

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="chat">
    <TextExplorer mode="map-references" edges="parent" />
  </TextScope>
</TextProvider>
```

### events

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <TextExplorer mode="map-references" edges="relations" />
  </TextScope>
</TextProvider>
```

## TextExplorer · map-cards

组合布局 · 形式：原组件组合 · 投影：内容与关系 · 布局：map-cards

原渲染器：MapMagazineLayout

### article

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="article">
    <TextExplorer mode="map-cards" edges="citations" />
  </TextScope>
</TextProvider>
```

### chat

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="chat">
    <TextExplorer mode="map-cards" edges="parent" />
  </TextScope>
</TextProvider>
```

### events

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <TextExplorer mode="map-cards" edges="relations" />
  </TextScope>
</TextProvider>
```

## TextExplorer · navigation

组合布局 · 形式：原组件组合 · 投影：内容与关系 · 布局：navigation

原渲染器：NavMapLayout

### article

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="article">
    <TextExplorer mode="navigation" edges="citations" />
  </TextScope>
</TextProvider>
```

### chat

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="chat">
    <TextExplorer mode="navigation" edges="parent" />
  </TextScope>
</TextProvider>
```

### events

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <TextExplorer mode="navigation" edges="relations" />
  </TextScope>
</TextProvider>
```

## TextOverview

组合布局 · 形式：组合容器 · 投影：正文 + 关系 · 布局：可调文本／图形比例

原渲染器：TextReader + RelationGraph

### article

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="article">
    <TextOverview contentRatio={60}
  content={<div style={{height:600}}><TextReader /></div>}
  overview={<RelationGraph edges="citations" layout="layered" />}
/>
  </TextScope>
</TextProvider>
```

### chat

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="chat">
    <TextOverview contentRatio={60}
  content={<div style={{height:600}}><TextReader /></div>}
  overview={<RelationGraph edges="parent" layout="layered" />}
/>
  </TextScope>
</TextProvider>
```

### events

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <TextOverview contentRatio={60}
  content={<div style={{height:600}}><TextReader /></div>}
  overview={<RelationGraph edges="relations" layout="layered" />}
/>
  </TextScope>
</TextProvider>
```

## TextWorkbench

组合布局 · 形式：多视图工作台 · 投影：正文 + 关系 + 时间 + 分布 · 布局：原四面板／展开／恢复

原渲染器：NarrativeSlots / ResizableGrid

### article

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="article">
    <TextWorkbench
  reader={<TextReader presentation="document" />}
  views={[
    {id:"relations", title:"关系", content:<RelationGraph edges="citations" layout="layered" />},
    {id:"time", title:"时间", content:<TimePlot mode="timeline" timeField="real_time" />},
    {id:"tracks", title:"分布", content:<OccurrenceTracks category={{field:"entities"}} />}
  ]}
/>
  </TextScope>
</TextProvider>
```

### chat

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="chat">
    <TextWorkbench
  reader={<TextReader presentation="conversation" />}
  views={[
    {id:"relations", title:"关系", content:<RelationGraph edges="parent" layout="layered" />},
    {id:"time", title:"时间", content:<TimePlot mode="timeline" timeField="created_time" />},
    {id:"tracks", title:"分布", content:<OccurrenceTracks category={{field:"entities"}} />}
  ]}
/>
  </TextScope>
</TextProvider>
```

### events

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <TextWorkbench
  reader={<TextReader presentation="document" />}
  views={[
    {id:"relations", title:"关系", content:<RelationGraph edges="relations" layout="layered" />},
    {id:"time", title:"时间", content:<TimePlot mode="timeline" timeField="real_time" />},
    {id:"tracks", title:"分布", content:<OccurrenceTracks category={{field:"entities"}} />}
  ]}
/>
  </TextScope>
</TextProvider>
```

## TextCollectionView · reader

组合布局 · 形式：集合视图 · 投影：集合条目 · 布局：reader

原渲染器：CollectionReader

### article

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <TextCollectionView mode="reader" timeField="real_time" />
  </TextScope>
</TextProvider>
```

### chat

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <TextCollectionView mode="reader" timeField="created_time" />
  </TextScope>
</TextProvider>
```

### events

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <TextCollectionView mode="reader" timeField="real_time" />
  </TextScope>
</TextProvider>
```

## TextCollectionView · cards

组合布局 · 形式：集合视图 · 投影：集合条目 · 布局：cards

原渲染器：CollectionCards

### article

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <TextCollectionView mode="cards" timeField="real_time" />
  </TextScope>
</TextProvider>
```

### chat

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <TextCollectionView mode="cards" timeField="created_time" />
  </TextScope>
</TextProvider>
```

### events

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <TextCollectionView mode="cards" timeField="real_time" />
  </TextScope>
</TextProvider>
```

## TextCollectionView · graph

组合布局 · 形式：集合视图 · 投影：集合条目 · 布局：graph

原渲染器：CollectionGraph

### article

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <TextCollectionView mode="graph" timeField="real_time" />
  </TextScope>
</TextProvider>
```

### chat

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <TextCollectionView mode="graph" timeField="created_time" />
  </TextScope>
</TextProvider>
```

### events

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <TextCollectionView mode="graph" timeField="real_time" />
  </TextScope>
</TextProvider>
```

## TextCollectionView · matrix

组合布局 · 形式：集合视图 · 投影：集合条目 · 布局：matrix

原渲染器：CollectionMatrix

### article

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <TextCollectionView mode="matrix" timeField="real_time" />
  </TextScope>
</TextProvider>
```

### chat

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <TextCollectionView mode="matrix" timeField="created_time" />
  </TextScope>
</TextProvider>
```

### events

```tsx
<TextProvider data={collection}>
  <TextScope level="items">
    <TextCollectionView mode="matrix" timeField="real_time" />
  </TextScope>
</TextProvider>
```

## TextConversation

组合布局 · 形式：对话四面板 · 投影：路径／回复／参与者／工具内容 · 布局：原四面板

原渲染器：ConversationPanels

### chat

```tsx
<TextProvider data={collection}>
  <TextScope level="blocks" itemId="chat">
    <TextConversation />
  </TextScope>
</TextProvider>
```
