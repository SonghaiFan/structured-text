# TextReader、引用与分支交互

原 UI 恢复，2026-11-09。基于第一阶段的 TextProvider / TextScope，不增加旧组件兼容入口。第三阶段已用公共 [TimePlot](time-plot.md) 替换事件示例临时标记，并更新示例模式切换与筛选控件。

## 使用

```tsx
import { TextProvider, TextScope, TextReader } from 'structured-text/react';
import 'structured-text/styles.css';

<TextProvider data={collection}>
  <TextScope level="blocks" itemId="article">
    <div style={{height: 520}}>
      <TextReader onNavigate={target => openSource(target)} />
    </div>
  </TextScope>
</TextProvider>
```

`openSource` 是宿主自己的导航函数，不是库导出。Reader 不替换宿主的 scope，也不静默选中预览来源。显式“打开来源”调用 onNavigate；不提供回调时只提供预览。

## 已实现 props

| 属性 | 默认 | 行为 |
| --- | --- | --- |
| presentation | document | document / conversation；只改变呈现，不生成角色或结构 |
| disclosure | all | all / selected；item scope 下控制正文展开；block scope 保持路径阅读 |
| branch | active | 当前版本只支持 active 阅读；所有分支的导航由旁边视图承担 |
| citations | {preview: 'popover'} | 根据 collection.citations 精确切分 text part，不解析 `[1]` 猜测 |
| followSelection | true | 选中目标超出可见区域时，仅滚动 Reader 自己的容器，不抢键盘焦点 |
| onNavigate | 无 | 用户明确打开引用来源时报告 TextTarget |
| label | 文本阅读器 | 阅读区的 accessible name |
| className | 空 | 附加样式类 |

复用原 PureTextDisplay、ArticleLayout、ArticleParagraph 的排版、编号、实体加粗、搜索高亮和蓝色选择编码。原搜索框接入 scope.query，与其他视图同步；无匹配时仍可清空恢复。来源列表式 CitationReader、可插拔消息渲染器、国际化配置尚未实现。非文本 parts 当前以可展开的 JSON 详情展示；不执行内容，不使用 dangerouslySetInnerHTML。

## 引用预览

- hover、focus、点击都可打开预览；不改变 selection。
- 浮层定位在引用附近，不改变正文区域大小。
- Escape、关闭按钮可关闭并把焦点还给引用；点击外部、Reader 滚动和窗口 resize 收起预览。
- source block 只预览该块；source item 预览其文本内容，最多 1200 字符；完整来源由宿主导航打开。
- 同一 part 的重叠引用锚点现在明确拒绝，防止正文重复或错位。相邻锚点允许。
- 更换 collection 时，旧 citation 对象不再用于解析新来源。

示例把来源放进同一个 Provider 下的独立 scope。返回原文恢复之前 selection，不改变文章 scope。

## 分支语义

Reader 从完整 scope 计算阅读路径，不要求 `useTextScope` 先把树裁成单一路径。

- 选中当前路径上的祖先：保留当前 leaf。
- 选中其他分支且只有一个候选 leaf：显示该路径，并同步 activeLeafByItem。
- 候选有多个：保留原路径，显示明确分支选择；不以数组顺序或时间猜测。
- 选择候选分支后，如果原 selection 在新路径内则保留，否则选中新的 leaf。
- 没有初始 leaf 的多分支树显示选择器，不抛出到应用页面。
- 过滤不清除 selection，不重置 branch；筛掉全部内容时展示空状态。

Reader 使用 Provider 的现有状态，受控 selection / branch 的宿主仍需响应相应回调。跨路径同步经过 React effect，浏览器测试等待共享分支状态完成更新，而非只观察 Reader 的临时投影。

## 可操作示例

`npm run dev -- --host 127.0.0.1 --port 5177`，打开 `http://127.0.0.1:5177/`。

1. **带引用文章**：选择 p8 验证 Reader 滚动；打开引用，确认 selection 不变；打开来源，再返回原文；点击原文段落按钮验证左侧高亮。
2. **分支聊天**：当前默认 m4。点 m5 应提示 m6/m7，不猜分支；选 m7 后点 m2 应保持 m7；点 m4 应切回 A；下拉框可直接切换。
3. **事件**：选维护事件展开详情；过滤 11:00–13:00，10:00–12:00 的维护仍保留；未知时间可显式排除和恢复，selection 不变。

示例数据均为虚构，位于 `example/fixtures/reader-scenarios.ts`。段落导航和分支导航仍是示例组合；第三阶段时间视图已改用公共 TimePlot，轴域由 scope 数据计算。第四阶段接入公共 [RelationGraph](relation-graph.md)，支持引用来源、全部／当前聊天分支和显式事件关系。没有新增日期精度支持。


## 原渲染器接入

`readingRecord` 提供独立的渲染记录，完整 TextTarget 映射到原数字序号。实体／搜索高亮使用安全 React 内容，保留原样式；引用锚点作为内容 slot 注入，不将模型文本当作 HTML。聊天仍显示真实角色和显式分支控件。item scope 的摘要使用原 NewsCard，展开正文使用原 PureTextDisplay。

原搜索 UI 保留；其内容筛选遵循统一 ScopeFilter 的匹配规则，不再与图表各自维护一份模糊搜索结果。Ctrl/Cmd+F 仅在该阅读器拥有焦点时聚焦其搜索框。发布时间仅取显式 published_time，不以发生时间代替。选择定位调整内部容器及工作台面板，不滚动整页。
