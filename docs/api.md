# 公开 API

包保留以下原入口，并提供可选的 Reader 样式子入口。原组件是内部渲染实现，不再通过 articles、narrative、catalog 子入口或兼容 Provider 导出。

| 入口 | 职责 |
| --- | --- |
| `structured-text` | 模型、校验、身份索引、来源转换 |
| `structured-text/react` | Provider、Scope、hooks、视图与组合，以及各组件同名 `Props` 类型 |
| `structured-text/styles.css` | 公共组件和原渲染器的完整样式，应用入口导入一次 |

只使用 TextReader 时，可用 `structured-text/styles/reader.css` 替代完整 CSS；它包含 Reader、引用预览、聊天和事件阅读所需的原样式。其他视图继续使用完整 `styles.css`。

## 数据入口

公开类型：`TextCollection`、`CollectionItem`、`ContentBlock`、`ContentPart`、`TextAnnotations`、`CollectionRelation`、`Citation`、`TextTarget`、`ScopeSpec`、`ScopeFilter`、`TimeField`、`TimeValue`、`ItemTimes`、`TextIndex`、`ResolvedTarget`、`NewsSource`。

- `validateCollection(data)`：语义校验，通过返回输入，失败抛错。
- `createTextIndex(data)`：校验并建立不可变数据的查询索引；方法见 [foundation](foundation.md)。
- `targetKey(target)`：完整身份键，不要单独以 blockId 作为跨文档身份。
- `TIME_FIELDS`、`TIME_LABELS`、`validTimestamp`、`point`、`timeStart`、`formatTimeValue`：语义时间常量与工具。`geometryTime` 仅为内部渲染桥，不公开。
- `collectionFromChat`、`collectionFromNews`、`collectionFromNarrative`、`collectionFromArticles`、`collectionFromDataset`：已知来源格式的边界转换，返回统一模型；不是自动识别任意 JSON 的导入器。输入类型可用 `Parameters<typeof collectionFromChat>[0]` 等获取，旧来源模型不作为组件输入重新导出。归一化数值时间使用毫秒。

## 状态入口

| API | 契约 |
| --- | --- |
| `TextProvider` | `data`、`children`；可受控 `selection/onSelectionChange` 与 `activeLeafByItem/onActiveLeafChange` |
| `TextScope` | `level="items"` + 可选 `itemIds`，或 `level="blocks"` + `itemId`；可受控 `filter/onFilterChange` |
| `useText()` | `index`、`selection`、`select`、`activeLeafByItem`、`setActiveLeaf` |
| `useTextScope({branches?})` | `spec`、`filter`、`setFilter`、`targets`；branches 为 `all` / `active` |

过滤支持 `query`、`topic`、`entityId`、`time:{field,start,end,includeUnknown?}`，条件按 AND 组合。`setFilter` 替换整个过滤对象，修改单字段时展开原 filter。Provider 共享选择和分支，Scope 拥有过滤；嵌套 scope 替换范围，不自动相交。过滤不会清除隐藏目标的选择。选择与分支是不同状态，自定义选择需要切分支时显式调用 `setActiveLeaf`。

## 视图与组合

| 组件 | 核心参数／约束 | 详细文档 |
| --- | --- | --- |
| `TextReader` | `presentation="document" / "conversation"` | [阅读](reader.md) |
| `TextCards` | `arrangement="grid" / "list" / "paged"`，`detail="title" / "preview" / "full"` | [组合](composition.md) |
| `TimePlot` | 必填 `timeField`；timeline + 可选 groupBy，或 sequence + order | [时间](time-plot.md) |
| `RelationGraph` | `edges="citations" / "parent" / "relations"`，`layout="layered" / "force"` | [关系](relation-graph.md) |
| `OccurrenceTracks` | `category={{field:'entities'或'topics'}}`，文本顺序或时间轴 | [轨道](occurrence-tracks.md) |
| `TextOverview` | `content`、`overview`；`contentRatio`、split / stacked 布局 | [组合](composition.md) |
| `TextWorkbench` | `reader`、`views: WorkbenchView[]`；panels / tabs、尺寸与展开恢复 | [工作台](workbench.md) |

`onTopicsChange(id, topics)` 通知调用者，调用者需不可变更新 collection 才会持久保存主题。原 UI 局部状态（缩放、固定、面板尺寸等）不自动提升为 Provider 状态。

每个组件均导出对应 `组件名Props` 类型；另导出 `WorkbenchView`、`CategoryProjection`、`OrderSpec`、`OccurrenceCategory`、`OccurrenceAxis`、`RelationProjection`、`RelationLayout`。以类型声明中的判别联合约束有效参数组合，不要把所有参数混用。layered / DAG 需要无环关系；有环使用 force。

可复制的场景用法由 [Gallery 用法索引](gallery-api.md) 与交互 Gallery 共享同一份 catalog。完整可运行起点见 [3 分钟上手](getting-started.md)。

## 独立消费者验证

[最小 React 示例](../examples/minimal-react/README.md) 使用 tarball 安装的构建产物，只导入上述三个入口；TypeScript 关闭 skipLibCheck，公开声明可独立通过检查。公共样式足以支持原阅读器、翻页卡片、时间图、DAG、实体轨道和四面板，不需要消费项目生成 Tailwind 或复制源码样式。

TimePlot、RelationGraph、OccurrenceTracks、TextCards 还分别提供 `styles/time-plot.css`、`styles/relation-graph.css`、`styles/occurrence-tracks.css`、`styles/cards.css`，路径前缀均为 `structured-text/`。原完整样式入口不变；用法与边界见 [打包说明](bundling.md)。

组合组件的可选样式入口：`structured-text/styles/overview.css`、`styles/workbench.css`、`styles/explorer.css`、`styles/collection.css`、`styles/conversation.css`（后四项也使用相同 `structured-text/` 前缀）。Overview 和 Workbench 只负责容器，需同时导入插槽组件的样式；其余三项包含内部原视图所需样式。多个按需入口共享底层 CSS 文件，详见 [组合与共享样式](bundling.md#组合组件与共享样式)。
