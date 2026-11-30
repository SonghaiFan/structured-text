# 打包与按需加载

公开入口保持不变：`structured-text`、`structured-text/react`、`structured-text/styles.css`。

库产物保留 ES 模块边界，组件和几何投影不再合并成一个 React 大文件。消费者可以从同一入口具名导入，只保留使用到的组件。聊天纯阅读器与聊天 DAG／面板模块分离；TextReader 不再通过聊天模块间接引入图布局。运行时依赖外置，由消费者统一解析。

不再将所有 JS 标记为有副作用；CSS 与 D3 transition 注册保留必要副作用。注册仅从使用图形的组件进入，防止 tree-shaking 破坏原动画。原渲染器实现、公开 props 和交互不变。

## 静态按需接入

```tsx
import {TextProvider, TextScope, TextReader} from 'structured-text/react';
import 'structured-text/styles.css';
```

不要深层导入 dist 文件，不需要消费端 alias 或手工 manualChunks。原完整 CSS 入口保留。只使用 Reader 时可改为 `import "structured-text/styles/reader.css"`，无需再导入完整样式；原文、引用预览、聊天分支和事件卡片都包含在内。懒加载模块自行导入所用组件样式，由打包器随模块加载。

## 交互后加载分析视图

将可选分析视图放在应用自己的模块中，使用 React.lazy：

```tsx
// TimePanel.tsx
import {TimePlot} from 'structured-text/react';
export default function TimePanel() {
  return <TimePlot mode="timeline" timeField="real_time" />;
}
```

```tsx
import {lazy, Suspense} from 'react';
const TimePanel = lazy(() => import('./TimePanel'));
// 放进同一个 TextProvider / TextScope，不在懒加载模块里重建它们。
// showTime 为 true 时才挂载，保持可用高度。
{showTime && <Suspense fallback={<p>加载时间图…</p>}>
  <div style={{height:600}}><TimePanel /></div>
</Suspense>}
```

## 独立产物验证

运行 `npm run prepare:consumer`、`npm run build:consumer`，然后启动独立示例的 preview。

- `/reader.html`：只静态导入 Reader；文章、聊天和事件阅读可切换。点击“按需加载完整工作台”才动态加载原工作台与分析视图。
- `/`：原完整工作台，仍包含所有分析视图。
- `examples/minimal-react/dist/bundle-report.json`：每个入口的静态 JS 依赖闭包、原始字节数、逐 chunk gzip 大小与实际保留的模块列表。动态加载模块不算首屏，公共共享模块每个入口只算一次。

消费者构建会拒绝 Reader 首屏包含 D3、图、时间线、实体轨道或 resizable panels。只分析 renderedLength > 0 的模块，避免把已摇掉的模块误算为实际载荷。

产物体积以独立示例的当前 bundle-report.json 为准，包含 React 与示例数据。npm 安装仍安装声明的依赖，按需优化的是浏览器产物。

## Reader 进一步精简

静态阅读配置不再运行 Lodash merge，生成值与原配置逐字段一致。受控阅读由 scope 完成过滤，不加载 Fuse；旧独立阅读器仍用原参数的 Fuse 模糊搜索，搜索引擎作为动态模块加载，过期异步结果不会覆盖新查询。


## 四个分析／卡片组件的独立入口

JS 导入不变，继续从 `structured-text/react` 具名导入。可选组件样式：

| 组件 | CSS | 独立示例 |
| --- | --- | --- |
| TimePlot | `structured-text/styles/time-plot.css` | `/time-plot.html` |
| RelationGraph | `structured-text/styles/relation-graph.css` | `/relation-graph.html` |
| OccurrenceTracks | `structured-text/styles/occurrence-tracks.css` | `/occurrence-tracks.html` |
| TextCards | `structured-text/styles/cards.css` | `/cards.html` |

每个样式包含该组件原渲染器、控件、提示框所需的工具类、主题、reset 和交互规则。多个组件可同时导入各自样式；公共规则通过共享样式片段复用；完整工作台也可直接使用 `styles.css`。专用 CSS 不支持替代任意组合容器所需的布局样式。

生成器沿本地组件依赖收集 Tailwind 内容，使用原主题与渲染器，不手写替代 UI。TextCards 专用样式也包含引用预览和原分页动画。时间、主题、实体配置用静态对象组合替代 Lodash merge，值与原配置逐字段核对相同；无用的 Lodash 运行时和类型依赖已移除。

按需边界是组件：TimePlot 的多种模式、RelationGraph 的 DAG / Force、TextCards 的 grid / list / paged 仍随各自组件一起加载，切换不引入新的异步加载状态。依赖的 D3 子模块、Radix、图标和原动画继续保留。若整个视图可选，采用上面的应用模块 lazy 模式，同时在模块中导入对应 CSS。

消费者的四个独立入口会检查不包含其他公开视图；Cards 额外检查不包含 D3 或面板库。`/` 是完整组合对照。报告统计入口所有静态共享 chunk，包含 React 和示例数据，不是组件本体大小；安装依赖和浏览器加载也应区分。

## 组合组件与共享样式

| 组件 | 可选 CSS | 边界 |
| --- | --- | --- |
| TextOverview | `structured-text/styles/overview.css` | 布局容器，不自动引入插槽视图的样式 |
| TextWorkbench | `structured-text/styles/workbench.css` | 原面板、调整、展开恢复；插槽视图样式由调用者导入 |
| TextExplorer | `structured-text/styles/explorer.css` | 原引用、地图、导航组合及其内部视图 |
| TextCollectionView | `structured-text/styles/collection.css` | 原集合阅读／卡片／图／矩阵与控件 |
| TextConversation | `structured-text/styles/conversation.css` | 原聊天四面板及内部视图 |

原 `styles.css` 仍可直接使用。选择按需入口后，不必再额外导入完整样式。示例：

```tsx
import {TextWorkbench, TextReader, RelationGraph} from 'structured-text/react';
import 'structured-text/styles/workbench.css';
import 'structured-text/styles/reader.css';
import 'structured-text/styles/relation-graph.css';
```

组合的公共依赖通过既有 ES 模块复用。TextWorkbench 现在只依赖独立的原插槽布局，不再因默认 NarrativePanels 的分支引入 Reader、TimePlot 或实体轨道。未被公开组件使用的默认 NarrativePanels 包装层已移除。

所有按需 CSS 入口改为有序的共享 `@import` 图：reset、主题、工具类、媒体规则、动画等按内容与使用者分组，公共规则使用同一内容哈希文件；Reader 的预览、卡片的布局等局部规则也引用同一路径。Vite 等 CSS 打包器可据此复用／去重，不再把整个 native 样式拷贝进每个入口。内部 shared 路径不是公开 API；应保留完整 dist 目录。浏览器原生 CSS import 会复用网络缓存，但并不保证重复应用规则的去重，因此静态合并仍交给消费端打包器。

独立工作台示例已改为组合导入 Reader、Cards、TimePlot、RelationGraph、OccurrenceTracks 和 Workbench 的样式。
