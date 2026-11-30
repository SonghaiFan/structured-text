# RelationGraph

2026-11-09 恢复原渲染器。公共 RelationGraph 使用 TextProvider / TextScope 和统一 TextTarget，内部直接复用 articles/DagLayout、ForceLayout、NewsCard 与原样式；没有旧公共兼容入口。简化版静态按钮图和有限步几何模块已移除。

## 三分钟接入

```tsx
import { TextProvider, TextScope, RelationGraph, TimePlot, TextReader } from 'structured-text/react';
import 'structured-text/styles.css';

<TextProvider data={collection}>
  <TextScope level="items">
    <RelationGraph edges="relations" layout="layered" detail="label" />
    <TimePlot mode="timeline" timeField="real_time" />
    <TextReader disclosure="selected" />
  </TextScope>
</TextProvider>
```

三个视图共享 selection 和 ScopeFilter，布局不改变身份。页面通过自己的 CSS 安排视图比例。

## API

| 参数 | 默认值 / 约束 |
| --- | --- |
| `edges` | 必填：`relations`、`parent`、`citations` |
| `relationKinds` | 仅 relations；不传表示全部，空数组表示没有边，节点仍保留 |
| `branches` | 仅 parent；`all`（默认）或 `active` |
| `layout` | `layered`（默认）或 `force` |
| `direction` | 仅 layered；`horizontal`（默认）或 `vertical` |
| `detail` | `mark`、`label`（默认）、`preview`；mark 使用迷你节点；label / preview 均保留原标题卡片和悬停 NewsCard |
| `followSelection` | 默认 true，选择后在原缩放画布内居中；面板隐藏后显示或尺寸变化时重新定位 |
| `onNavigate(target)` | 外部引用目标的显式导航；宿主负责设置 selection、呈现来源 scope 与返回行为 |
| `label`、`className` | 可访问区域名称与样式入口 |

类型判别联合限制参数组合；运行时校验 scope 与投影组合。关系投影和几何模块为内部实现，公共导出是 `RelationGraph` / `RelationGraphProps`。

## 三种关系投影

**事件关联：** items scope + `edges="relations"`。只读显式 CollectionRelation，保留 kind、directed、provenance、evidence。不会从时间先后、相同主题或节点距离推断因果关系。无向边不画箭头；derived 用虚线；关系详情提供类型、方向、来源与证据，检查边不改变文本选择。

**聊天分支：** 单一 tree item 的 blocks scope + `edges="parent"`。从 parentId 生成结构边。默认展示全部分支，Reader 和 TimePlot 继续显示当前路径；`branches="active"` 可让图也只显示当前路径。选择离开当前路径的叶子会更新共享分支；选择公共祖先保留当前叶子；选择有多个可能叶子的离路祖先不会猜测，Reader 提供显式分支选择。未确定初始叶子时 active 图提示选择，all 图仍可操作。

```tsx
<TextScope level="blocks" itemId="chat">
  <RelationGraph edges="parent" branches="all" detail="preview" />
  <TimePlot mode="timeline" timeField="created_time" />
  <TextReader presentation="conversation" />
</TextScope>
```

**文章引用：** blocks scope + `edges="citations"` 是对原设计的补充。每条边直接读取 Citation，起点保持 anchor 的段落身份，终点保持完整 TextTarget，不把段落引用压成 item relation。详情保留 partIndex 与 UTF-16 半开区间。当前 scope 之外的目标以虚线边框标为“来源”，点击调用 onNavigate；未提供回调时禁用外部导航按钮。在 scope 内的引用终点仍是普通选择。

```tsx
<TextScope level="blocks" itemId="article">
  <RelationGraph edges="citations" onNavigate={openSource} />
  <TimePlot mode="sequence" order="source" timeField="real_time" />
  <TextReader onNavigate={openSource} />
</TextScope>
```

示例中的 openSource 记录原选择，设置来源选择，打开独立 TextScope + TextReader；“返回原文”恢复之前选择。不会偷偷扩展主阅读器或时间图的 scope。外部节点只为可见引用锚点提供上下文，不受主 scope 的段落主题／时间过滤约束。

## 筛选与定位

- 搜索、主题、时间范围仍由共享 TextScope 控制。图不创建第二套过滤状态。
- relations / parent 只保留两端都可见的边，不跨隐藏节点补边。citation 起点隐藏后对应外部来源也移除；scope 内被过滤的终点不能以外部来源身份重新出现。
- 被过滤的 selection 保留，图说明它在范围外或被隐藏；清除过滤后恢复高亮。
- items 图对 block selection 高亮其所属 item，但不把全局 block 身份改成 item。这与 TimePlot 一致。
- 原节点增加 button role 和 Tab / Enter / Space；Force 使用指针捕获拖动，点击与拖动分开。选择联动定位 Reader、TimePlot、OccurrenceTracks 与图内视口，不抢夺键盘焦点。
- 切换布局、内容密度或分支显示范围不会清除 selection；过滤后图会重新排布，不承诺固定坐标。

## 布局边界

layered 直接使用原 d3-dag grid、节点间距、曲线和 Center graph 控件；节点层级不是时间、因果或重要性。环路显示错误并保留关系详情，不删除边、不自动换算法。force 使用原 d3-force 作用力、卡片、连线和实时模拟，支持环路、自环与节点拖动。原始输入先复制，模拟不会写入 TextCollection。

两种渲染器均保留滚轮缩放、画布拖动平移、悬停 NewsCard；Force 节点拖动支持指针捕获与取消，不会误选。数据筛选重新布局；普通选择不会重建模拟。首次展示 Force 预热 100 tick 后继续实时模拟，避免等待数秒才能看到分布；移除了模拟结束时延迟自动 fit，避免覆盖用户已经进行的平移和选择。

为新 scope 做的必要改动：唯一箭头 marker ID、无向边去箭头、derived 虚线、完整关系证据、外部来源显式导航、受控选择、容器 ResizeObserver、隐藏后显示重新定位。DAG 的重复端点只在拓扑输入中去重，渲染仍保留每条显式关系。原模拟卡片全部挂载以便键盘导航；大规模图尚未做性能验收。
