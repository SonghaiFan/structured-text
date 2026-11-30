# 模型、身份与 scope

本文描述当前数据模型与 scope 行为。组件清单见 [公开 API](api.md)，完整接入见 [3 分钟上手](getting-started.md)。原渲染器已接回统一组件，不提供旧路径兼容导出。

## 模型增量

沿用 TextCollection version 1 的 item、block、四种语义时钟和条目关系，增加可选 citations 与 block topics/entityIds。新增字段不改变现有 timestamp 判别形式。

TextTarget 用 `{kind:'item', itemId}` 或 `{kind:'block', itemId, blockId}` 表达身份。targetKey 使用无分隔符碰撞的 JSON tuple；不同文档的同名 block 不相等。

引用属于 collection，anchor 是 itemId/blockId/partIndex 和 UTF-16 半开范围；target 可指向任意现存 item/block。创建 index 时验证锚点、端点、实体、父子循环、active leaf 和时间值。validateCollection 是 typed input 的语义校验器，不是任意不可信 JSON 的完整 schema parser。

日期精度扩展尚未实现：本阶段只接受已经明确的毫秒时间点／区间，不把日期精度字段伪装成已支持能力。旧来源 adapters 的日期解析策略只提供已有来源格式的转换，不能用于承诺保留月／日精度。

## Headless index

`createTextIndex(data)` 验证并索引数据；不修改输入，调用者应视数据为 immutable，更改后重建 index。

| 方法 | 行为 |
| --- | --- |
| resolve(target) | 验证身份，返回 item、value、target |
| scope(spec) | 返回对象全集，保留来源顺序；不存在的 ID 报错 |
| project(spec, options) | 独立选择分支与过滤；不排序源数组 |
| path(itemId, blockId) | 返回从根到指定 block 的路径 |
| leaves(itemId) | tree 的全部叶节点 |
| initialLeaf(itemId) | 来源 activeLeafId，或唯一叶；有歧义时 undefined |
| branchFor(blockTarget, currentLeaf?) | 返回候选叶及可确定的 activeLeafId，不修改选择 |

`project` 的 options：`branches: 'all' | 'active'`、`activeLeafId`、`filter`。tree 默认 active，有多分支且无明确叶时抛出 Choose an active branch；图应显式用 all。branchFor 保留包含所选祖先的当前路径；候选多且无法确定时返回 undefined，交由视图请求分支选择。

scope 有两种：`{level:'items', itemIds?}`、`{level:'blocks', itemId}`。不支持隐式跨文章 block 顺序，也不把 item 主题继承给 block。

filter 支持 query、topic，以及 `{time:{field,start,end,includeUnknown?}}`。范围端点包含，区间按相交；未知默认保留。field 必须是明确的语义时钟，不回退。文本查询为大小写不敏感子串；item 查询搜索该条目的全部内容块，block 查询只搜索该块。它不会为了搜索切换当前分支。

## React

TextProvider 不渲染额外 DOM，也不推导边或猜时钟。selection 与 activeLeafByItem 可受控；不传则内部管理。useText 返回 index、selection、select、activeLeafByItem、setActiveLeaf。select 只选中目标，分支变化必须显式调用 setActiveLeaf，或由视图根据 branchFor 的结果执行。

TextScope 不渲染 DOM，拥有独立 filter/onFilterChange。useTextScope({branches}) 返回 spec、filter、setFilter、targets。过滤不清除全局 selection；两个 scope 可以显示不同对象但共享选中身份。嵌套 scope 替换范围，不自动与父 scope 相交。

数据替换时，已有选择／显式分支必须仍然有效，否则报错；替换成无关数据集应重挂载 Provider 或由受控调用者同时重置状态。不静默把过期 ID 指向另一个对象。
