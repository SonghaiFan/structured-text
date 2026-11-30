# TextCards 与 TextOverview

原卡片 UI 恢复，2026-11-09。TextCards 是文本内容的卡片视图；TextOverview 是只管理空间分配的组合。二者直接使用现有模型和 scope，没有新增选择、筛选或身份体系，没有旧组件兼容入口。

## 三分钟接入

```tsx
import {
  TextProvider, TextScope, TextCards, TextOverview,
  TextReader, TimePlot, RelationGraph,
} from 'structured-text/react';
import 'structured-text/styles.css';

<TextProvider data={collection}>
  <TextScope level="items">
    <TextOverview
      layout="split"
      overviewPosition="end"
      contentRatio={60}
      content={
        <>
          <TextCards arrangement="grid" detail="preview" />
          <div style={{height: 600, display: 'flex', flexDirection: 'column'}}>
            <TextReader disclosure="selected" />
          </div>
        </>
      }
      overview={
        <>
          <RelationGraph edges="relations" />
          <TimePlot mode="timeline" timeField="real_time" />
        </>
      }
    />
  </TextScope>
</TextProvider>
```

与既有视图一样，Reader 需有明确高度的容器。控制组合布局的状态由宿主管理，示例提供并排／上下、概览位置、正文比例、卡片排列与密度控件。不要给 Provider、Scope 或视图设置随布局变化的 key，否则 React 会重建状态。

## TextCards

| 参数 | 默认与含义 |
| --- | --- |
| `arrangement` | `grid`（默认）、`list`、`paged`，改变排列，不改变源顺序 |
| `detail` | `title`、`preview`（默认）、`full`，控制文本展示密度 |
| `branches` | `active`（默认）或 `all`；tree block scope 可选择完整树 |
| `followSelection` | 默认 true；滚动至选中卡片，paged 切至选中页 |
| `label`、`className` | 区域名称与样式扩展 |

items scope 一张卡片对应一个 item，标题使用 item.title；blocks scope 一张对应一个 block，标题由 role（若有）、所属 item.title 和 block.id 组成。这些是数据身份，不依赖几何节点编号。

grid/list 直接复用原 MagazineLayout 和 NewsCard compact；paged 复用原 FlashCard 的 detailed 卡片、滚动吸附和页点。title 使用原 preview 卡片仅显示标题，full 使用原 detailed 卡片；不生成摘要。非文本 part 显示名称／类型占位符，不执行 HTML 或工具结果。item 卡片包含该 item 的所有 block 文本，tree item 的全文不是一条隐含的阅读路径。卡片中的显式引用支持 hover、focus、点击预览，来源使用原 NewsCard；Escape、外部点击、关闭按钮和筛选变化可收起。非文本详情与分支阅读由 TextReader 提供。

- 选择卡片直接更新统一 TextTarget。items scope 对 block selection 高亮所属 item，保留原 block 身份。
- paged 初始显示第一项但不自动选择；点击原右侧页点或滚动吸附翻页更新统一选择，同步其他视图。分页以筛选后的源顺序为准，不再使用简化的上一项／下一项按钮。
- 外部选中可见目标后自动切页。选中项被过滤隐藏时保留 selection，并提示隐藏；此时显示可见页而不偷偷改写选择，恢复过滤后重新显示选中项。
- `followSelection=false` 关闭滚动跟随和外部选中驱动的切页，卡片仍共享选择高亮，翻页仍显式选择。
- 默认 tree cards 跟随当前阅读路径。离路叶子选择会更新共享分支，公共祖先保留当前路径；歧义节点不猜测叶子。没有确定初始路径时，active cards 显示提示；可用 RelationGraph / Reader 或 `branches="all"` 选择路径。
- 原卡片和页点支持 Tab / Enter / Space，卡片保留 hover 阴影。切换 arrangement 更换对应原布局渲染器，共享选择、过滤、分支保持；paged 使用原滚动视口而非 hidden 隐藏页，未做虚拟化。

## TextOverview

| 参数 | 默认与含义 |
| --- | --- |
| `content` | 必填 ReactNode，正文、卡片、Reader 或它们的组合 |
| `overview` | 必填 ReactNode，RelationGraph、TimePlot 或其他视图组合 |
| `layout` | `split`（默认）或 `stacked` |
| `overviewPosition` | `end`（默认）或 `start`，决定视觉位置 |
| `contentRatio` | 默认 60，允许 20–80，表示并排时正文空间占比，不是文本含量 |
| `label`、`className` | 区域名称与样式扩展 |

组件是稳定的两个 slot；布局、位置和比例只改变 CSS，不重建 children，不引入 Provider，不控制数据。TextOverview 可以脱离 TextProvider 用作纯布局。stacked 时比例不参与尺寸计算；宽度 ≤800px 时自动降为单列，保留指定视觉顺序。DOM／辅助技术读取顺序稳定为 content、overview；视觉换位不会移动键盘焦点。

图内部保留自己的滚动区域。Reader 和 RelationGraph 新增尺寸观察，TimePlot 继续使用已有尺寸观察，TextCards 也会在尺寸变化后重新定位选中对象。对选中对象而言保持的是**语义位置可见**，不是文本换行后仍保留相同像素 scrollTop。没有选择时，组件不会主动重置滚动；浏览器可能在容器变大后自然夹紧滚动边界。布局变化不会清除搜索、主题、时间范围、未知时间选项、分支、视图自身模式或来源阅读区域。

## 三个场景

- 文章：blocks scope；Cards 和 Reader 对应相同段落，TimePlot 保留叙事顺序，RelationGraph 使用 citations。来源打开与返回仍由示例宿主管理，切布局保留来源区域和返回目标。
- 聊天：tree blocks scope；Cards / Reader / TimePlot 默认当前路径，RelationGraph 可显示全部分支。布局切换不改变 activeLeaf。
- 事件：items scope；卡片和关系节点对应事件，TimePlot 显示点／区间／未知时间。选中详情中的 block 时三种概览都高亮所属事件，但全局身份仍是 block。
