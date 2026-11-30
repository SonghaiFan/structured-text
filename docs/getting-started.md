# 3 分钟上手

把结构化、带时间的文本，变成共享选择和筛选的原生阅读与可视化组件。

## 第 1 分钟：安装与数据

当前包为 private，本地使用；需要 React / React DOM 19。在本仓库运行 `npm install && npm run build`，在消费项目运行 `npm install /绝对路径/structured-text`。应用入口导入一次 `structured-text/styles.css`。若只用 TextReader，可替换为 `structured-text/styles/reader.css`；组合视图按实际使用导入对应组件样式，详见 [按需加载](bundling.md)。

**可直接运行：** [独立 React 示例](../examples/minimal-react/README.md) 只依赖打包产物。仓库根目录执行 `npm run prepare:consumer`、`npm run build:consumer`，再运行 `npm --prefix examples/minimal-react run preview`。无源码 alias；打包安装也可避免本地符号链接造成两份 React。

所有组件接收同一种 `TextCollection`，差别由 scope 和投影参数表达。以下可保存为 `data.ts`：

```ts
import { validateCollection, type TextCollection } from 'structured-text';

export const collection: TextCollection = validateCollection({
  version: 1,
  entities: [],
  items: [
    {
      id: 'article', kind: 'article', title: '发布说明',
      topics: [], entityIds: [], times: {},
      content: { structure: 'sequence', blocks: [
        { id: 'p1', kind: 'paragraph', parts: [{ type: 'text', text: '详见来源。' }] },
      ] },
    },
    {
      id: 'source', kind: 'article', title: '原始记录',
      topics: [], entityIds: [], times: {},
      content: { structure: 'sequence', blocks: [
        { id: 'p1', kind: 'paragraph', parts: [{ type: 'text', text: '原始证据。' }] },
      ] },
    },
    {
      id: 'chat', kind: 'thread', title: '方案讨论',
      topics: [], entityIds: [], times: {},
      content: { structure: 'tree', activeLeafId: 'a', blocks: [
        { id: 'q', kind: 'message', role: 'user',
          times: { created_time: { kind: 'point', at: 1780444800000 } },
          parts: [{ type: 'text', text: '如何发布？' }] },
        { id: 'a', parentId: 'q', kind: 'message', role: 'assistant',
          times: { created_time: { kind: 'point', at: 1780444860000 } },
          parts: [{ type: 'text', text: '先小范围发布。' }] },
        { id: 'b', parentId: 'q', kind: 'message', role: 'assistant',
          times: { created_time: { kind: 'point', at: 1780444920000 } },
          parts: [{ type: 'text', text: '另一分支：先内部验证。' }] },
      ] },
    },
    {
      id: 'launch', kind: 'event', title: '发布',
      topics: ['产品'], entityIds: [],
      times: { real_time: { kind: 'point', at: 1780444800000 } },
      content: { structure: 'sequence', blocks: [
        { id: 'body', kind: 'event', parts: [{ type: 'text', text: '开始发布。' }] },
      ] },
    },
    {
      id: 'review', kind: 'event', title: '观察期',
      topics: ['产品'], entityIds: [],
      times: { real_time: { kind: 'interval', start: 1780444800000, end: 1780531200000 } },
      content: { structure: 'sequence', blocks: [
        { id: 'body', kind: 'event', parts: [{ type: 'text', text: '收集反馈。' }] },
      ] },
    },
  ],
  citations: [{
    id: 'citation-1',
    anchor: { itemId: 'article', blockId: 'p1', partIndex: 0, range: { start: 2, end: 4 } },
    target: { kind: 'item', itemId: 'source' },
  }],
  relations: [{ id: 'r1', source: 'launch', target: 'review',
    kind: 'follows', directed: true, provenance: 'source' }],
});
```

时间使用毫秒；未知时间省略或设为 `null`，不补成当前时间。引用范围为原文 UTF-16 半开区间。item ID 全局唯一，block ID 只需在所属 item 内唯一。`validateCollection` 校验模型语义，不是任意外部 JSON 的安全解析器。

## 第 2 分钟：共享 scope，挂上原组件

保存为 `App.tsx`。同一个 Provider 共享选择与聊天分支；同一个 Scope 共享范围和过滤。切换示例只改变 scope，整个数据集不变。

```tsx
import { useState } from 'react';
import {
  TextProvider, TextScope, TextWorkbench, TextReader,
  RelationGraph, TimePlot, useTextScope,
} from 'structured-text/react';
import 'structured-text/styles.css';
import { collection } from './data';

function Search() {
  const { filter, setFilter } = useTextScope({ branches: 'all' });
  return <input aria-label="搜索" value={filter.query ?? ''}
    onChange={e => setFilter({ ...filter, query: e.target.value })} />;
}

export default function App() {
  const [scene, setScene] = useState<'article' | 'chat' | 'events'>('article');
  const scope = scene === 'events'
    ? { level: 'items' as const, itemIds: ['launch', 'review'] }
    : { level: 'blocks' as const, itemId: scene };
  return <TextProvider data={collection}>
    <nav>{(['article', 'chat', 'events'] as const).map(value =>
      <button key={value} onClick={() => setScene(value)}>{value}</button>)}</nav>
    <TextScope {...scope}>
      <Search />
      <TextWorkbench height={700}
        reader={<TextReader presentation={scene === 'chat' ? 'conversation' : 'document'} />}
        views={[
          { id: 'graph', title: '关系', content: <RelationGraph
            edges={scene === 'article' ? 'citations' : scene === 'chat' ? 'parent' : 'relations'}
            layout="layered" /> },
          { id: 'time', title: '时间', content: <TimePlot mode="timeline"
            timeField={scene === 'chat' ? 'created_time' : 'real_time'} /> },
        ]} />
    </TextScope>
  </TextProvider>;
}
```

文章通过显式 citations 展示来源预览；聊天通过 parentId 显示全树和当前阅读路径；事件通过 items scope 展示条目关系与发生时间。这里文章未提供发生时间，时间图会保留未知语义，不猜测发布时间。

## 第 3 分钟：按 ontology 配置

| 需要 | 用法 |
| --- | --- |
| 卡片布局 | `<TextCards arrangement="grid" />`，也可 `list` / `paged` |
| 主题时间投影 | `<TimePlot mode="timeline" groupBy={{field:'topics'}} timeField="real_time" />` |
| 叙事顺序—时间 | `<TimePlot mode="sequence" order="source" timeField="real_time" />` |
| Force 关系图 | `<RelationGraph edges="relations" layout="force" />` |
| 实体轨道 | `<OccurrenceTracks category={{field:'entities'}} />`，在 collection.entities 声明实体，并给 scope 对象添加 entityIds |
| 阅读／概览比例 | `TextOverview` 的 `contentRatio`，范围 20–80 |
| 原组合 UI | `TextExplorer`、`TextCollectionView`、`TextConversation` |

这些组件从 `structured-text/react` 导入，放进上面同一个 Scope；不需要为每个视图复制数据或建立 Provider。

`useText().select({kind:'block', itemId:'chat', blockId:'a'})` 选中消息；条目用 `{kind:'item', itemId:'launch'}`。自定义分支切换调用 `setActiveLeaf('chat', 'b')`。筛选不清除选择，恢复过滤后各视图仍可定位它；不同 scope 共享 Provider 的身份，但各自过滤独立。跨 scope 共享过滤时，将同一 `filter` / `onFilterChange` 传给每个 `TextScope`。

布局切换时保持 Provider 和 Scope 挂载；它们若被重新挂载，其内部状态会重置。换成无关数据集时使用 `<TextProvider key={datasetId} ...>`，或同时更新受控选择和分支，避免残留无效 ID。原组件缩放、拖动、悬停、分页和面板调整由现有渲染器保留。

运行 `npm run dev`，打开终端显示地址下的 `/gallery.html`（当前工作区为 [5177](http://127.0.0.1:5177/gallery.html)）。24 个入口都能查看当前场景的完整 API 用法和 JSON；更多见 [API](api.md) 与 [模型与 scope](foundation.md)。
