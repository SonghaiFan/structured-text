# TimePlot

2026-11-09 恢复原 UI。TimePlot 保留新的 TextProvider / TextScope 公共契约，内部直接接回 NarrativeTimeVisual、NarrativeTopicVisual、NarrativeTooltip、VisualizationDisplay 和原主题菜单。原有胶囊、轨道、辅助线、悬停动画与聚合展开沿用原实现；之前的绿色简化 SVG／按钮渲染已删除。

## 接入

```tsx
import { TextProvider, TextScope, TextReader, TimePlot } from 'structured-text/react';
import 'structured-text/styles.css';

<TextProvider data={collection}>
  <TextScope level="items">
    <div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24}}>
      <TimePlot mode="timeline" timeField="real_time" />
      <div style={{height: 560}}><TextReader disclosure="selected" /></div>
    </div>
  </TextScope>
</TextProvider>
```

两个视图共享 scope 的过滤与 Provider 的 selection；不需要额外联动代码。移动布局由宿主安排，图内部可以横向滚动。

## 模式

普通时间线：

```tsx
<TimePlot mode="timeline" timeField="real_time" />
```

主题分组仍属于 timeline 模式：

```tsx
<TimePlot mode="timeline" timeField="real_time" groupBy={{field: 'topics'}} />
```

叙事顺序—时间图：

```tsx
<TextScope level="blocks" itemId="article">
  <TimePlot
    mode="sequence"
    timeField="real_time"
    order="source"
    connect="sequence"
  />
</TextScope>
```

| 属性 | 语义 |
| --- | --- |
| timeField | 必填，四种语义时钟之一；无回退 |
| mode="timeline" | 原主题时间渲染器；无 groupBy 时单一 Events 轨道，邻近或重叠事件可聚合展开；纵向位置不表示叙事顺序 |
| groupBy | timeline 可选；topics、entities 或显式自定义 projection |
| mode="sequence" | 时间横轴 + 明确顺序纵轴；不允许 groupBy |
| order | sequence 必填：source 或 `{by:'time', field, direction:'asc'|'desc'}` |
| connect | sequence 可选：none（默认）或 sequence；顺序连线不表达因果 |
| timeZone | IANA 时区，默认 UTC，用于轴与详情显示 |
| locale | 日期显示语言，默认 zh-CN |
| rangeSelection | 默认 true，在原图外的可展开区域提供共享时间范围控件；false 仍响应外部 scope 过滤 |
| followSelection | 默认 true，只滚动图内区域跟随选中对象，不抢焦点 |
| reference | 可选 `{at: 毫秒时间戳, label: string}`，sequence 中显示原虚线参考时间；没有参考时间就不伪造 Current 或 publication |
| label / className | 可访问区域名（默认“时间图”）和附加样式 |

TypeScript 判别联合限制不同模式的有效参数；运行时另验证 mode、timeField 与 order。

分类投影类型：

```ts
type CategoryProjection =
  | {field: 'topics'}
  | {field: 'entities'; attribute?: string}
  | {key: string; label: string; getValues: (target: TextTarget) => string[]};
```

自定义投影应为纯函数，可通过闭包读取索引。没有 block 分类时不继承 item 分类；未分类单独呈现。同一对象的多个主题产生多个可视实例，但它们共享同一 TextTarget；重复主题标签先去重。

## 时间与布局契约

- 沿用精确毫秒 point / interval，区间图形的两端对应真实起止时间，不按创建／更新时钟制造持续时间。
- 未知和缺失时钟不生成坐标，显示为独立可选择列表。
- 时间域根据**当前 scope／当前分支的未筛选数据**计算。搜索、主题与时间范围过滤不让轴重新缩放；换 scope、branch 或 timeField 可以改变轴域。
- 普通时间线与主题图沿用原距离聚合：重叠／邻近胶囊显示数量，点击展开子事件，点击背景收起并清除选择；外部选择可自动展开对应聚合。区间胶囊保留真实起止时间跨度。
- sequence 的 source 顺序保持来源数组／树当前路径的顺序，因此可以表达倒叙。时间排序必须明确请求。
- sequence 的行标签保留未筛选顺序编号；未知时间的行没有伪造的点。连线不跨越被过滤或时间未知的中间步骤。
- 空数据、全部未知、单一时刻与合法 timestamp 极值均有定义，不生成 NaN 坐标。
- 移动端保留图内横向滚动；滚动到后续行时，时间轴固定在绘图区顶部。

`src/react/bridges/time.ts` 负责 TextTarget、语义时钟和原渲染输入的私有适配；沿用 `time-layout.ts` 的 scope 域、顺序与邻接计算，原渲染器负责实际几何和交互。内部数字 ID 不作为公共身份，也不写回模型。

## 选择与定位

- 点击或键盘激活时间标记，写入共享 selection；TextReader 自动定位并在 item scope 下展开详情。
- 从 Reader 选中 block，同粒度图高亮该 block。
- 当图的粒度为 item，而 selection 是其内部 block，图显示所属 item 的上下文高亮；**不把全局 selection 改回 item**。
- 多主题对象所有实例同时高亮；图内自动定位第一处实例。
- 过滤掉选中对象时保留 selection，但不显示虚假高亮；恢复过滤后重新定位。
- 原悬停卡片显示正文、当前时钟、主题与实体；SVG 胶囊带 accessible name 与选中状态。

## 共享时间过滤

范围控件的输入明确使用 **UTC**，即使图的显示时区是 Australia/Melbourne。应用后写入 `ScopeFilter.time`，保留原有 query/topic。图、Reader 与其他消费该 scope 的组件同时更新。

范围边界包含；区间以相交判断，未知时间默认保留，可显式排除。起止反向或无效输入不会应用。

scope 同一时刻只有一个共享时间范围。若其他视图已按另一 timeField 筛选，本图明确显示所用时钟；应用新的范围会替换它。清除按钮可以清除这项共享过滤，不能把旧时钟的范围暗中套到新时钟。

这是数据过滤，不是轴域缩放。本阶段没有 brush、拖拽选区或缩放接口。

## 三个操作示例

运行 `npm run dev -- --host 127.0.0.1 --port 5177`，打开 `http://127.0.0.1:5177/`。

- **文章**：默认 sequence。p2 与 p3 的发生时间构成倒叙；p4 为区间，p5–p7 未知。点击 p8 定位末段；切换主题分组后 p8 同时位于“开放”和“社区”，共享选中身份。切到发布时间时，不能借用文章级发布时间给段落造坐标。
- **聊天**：图使用当前分支的消息创建时间。通过“全部回复分支”选择 m5 后保留当前路径并提示歧义；选择 m7 后 Reader 与图同时切换。点击祖先 m2 不重置分支。
- **事件**：临时标记已移除，使用公共 TimePlot。维护与志愿者交接区间重叠，在同一轨道聚合后可展开；维护跨“维护／社区”两组。可用 11:00–13:00 的示例快捷筛选，或用组件 UTC 输入设置范围，验证区间相交与未知保留。

图形模式、时间字段、主题和搜索控件不会通过重建 Provider 来清空选择。示例数据均为虚构。


## 保留原视觉的数据入口

`CollectionItem` 与 `ContentBlock` 新增可选的 `heading`、`topicStructure: {main, sub}`、`sentiment: {polarity, intensity}`。这些是来源标注：没有值时不继承父 item、不推断主次主题或情感。topicStructure 引用的标签必须在该对象的 topics 内；collectionFromNarrative 保留原 lead_title、主／子主题与情感。heading 接入原章节虚线与左侧标签。

主题模式保留原 Main Topics / Subtopics / Sentiment 下拉菜单。平面 topics 在 Main Topics 中逐标签出现；有明确层级时采用 main/sub。缺少情感的对象不会被填进 neutral 轨道。内部白色填充所需的默认值不成为公开情感事实。tooltip 沿用原卡片，仅提供当前语义时钟的格式化显示、真实 topics 与 entities，不把分组名伪装成实体。

## 原实现适配与边界

- 原 12px 白色黑边胶囊、悬停放大、蓝色选中辅助线、6px 淡色叙事线／轨道均保留；主题聚合、展开恢复和背景取消选择沿用原逻辑。
- 轴和提示采用指定时区；原日期刻度能力补充小时／分钟支持。当前图没有新增缩放交互，也未用其他图种替换原图。
- 同一 TextTarget 多个主题实例同步高亮，点击任一已选实例取消该语义选择。原渲染节点补充键盘 role / Enter / Space；选中定位只滚动组件与工作台面板，不滚动整页。
- 修复原 resize 回调清理，防止已排队的旧帧在新 selection 后覆盖 UI；中文主题键改用无损 DOM 编码，避免多个主题归一化成相同 ID。
- 新数据／时钟／投影切换清除过期 tooltip，但不因普通悬停重建组件或丢失聚合展开状态。
