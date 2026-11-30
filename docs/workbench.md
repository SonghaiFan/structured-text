# TextWorkbench

TextWorkbench 通过 NarrativeSlots 使用原 ResizableGrid，保留面板调整、展开和恢复交互。

## 布局与交互

- 正文在左上；views[0] 在右上、views[1] 在右下，其余视图位于左下（多个时共享该区域）。三个示例分别放置 RelationGraph、TimePlot、OccurrenceTracks。
- 保留原面板边框、中央十字拖动、ExpandButton 和展开后的分隔条。展开任一分析区时正文仍然可见；再次点击恢复原默认布局。
- 默认左右各 50%，上下 45%／55%。重置回默认／配置比例，不重建视图。
- 标签页功能保留，通过同一个原网格展开对应区域实现；所有视图持续挂载，未激活视图 hidden/inert。
- direction 默认随容器宽度切换；horizontal 为原布局，vertical 转置网格方向。原拖动按工作台实际尺寸计算，实例 ID 独立。

## API

```tsx
<TextWorkbench
  reader={<TextReader />}
  views={[
    {id:'relations', title:'关系', content:<RelationGraph edges="relations" />},
    {id:'time', title:'时间', content:<TimePlot mode="timeline" timeField="real_time" />},
    {id:'occurrences', title:'分布', content:<OccurrenceTracks category={{field:'entities'}} />},
  ]}
/>
```

外层仍由 TextProvider / TextScope 统一提供数据、选择、分支和过滤；工作台只处理空间。公共 reader、views、mode/onModeChange、activeViewId/onActiveViewChange、direction、height、label、className 保留。height 默认 800，最小 400。

`defaultReaderSize` 设置正文所在列占比（20–80，默认 50），不是正文面积。`defaultViewSizes` 前两项权重决定右列上下比例；其余视图共享左下区域。`onLayoutChange` 的 readerSize 报告正文列比例，viewSizes 报告各分析区面积的归一化比例。与原四面板布局对齐后，不再沿用旧单列分析区的高度解释。
