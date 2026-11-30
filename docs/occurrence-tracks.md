# OccurrenceTracks

原 UI 恢复，2026-11-09。把实体或主题标注投影为轨道，展示其在文本顺序或时间上的分布。与 TextReader、TimePlot、RelationGraph、TextCards 共享模型、身份、scope、筛选与选择。

## 三分钟接入

```tsx
import {TextProvider, TextScope, OccurrenceTracks, TextReader} from 'structured-text/react';
import 'structured-text/styles.css';

<TextProvider data={collection}>
  <TextScope level="blocks" itemId="article">
    <OccurrenceTracks category={{field:'entities', attribute:'name'}} order="source" />
    <OccurrenceTracks category={{field:'topics'}} axis="time" timeField="real_time" />
    <div style={{height:600,display:'flex',flexDirection:'column'}}><TextReader /></div>
  </TextScope>
</TextProvider>
```

把轨道放进 TextOverview 的 overview slot 即可与其余图组合。三个虚构示例已补充显式实体标注和聊天主题标注；控件可切实体／主题、顺序／时间。聊天示例使用 created_time，其余使用 real_time。

## API

| 参数 | 约定 |
| --- | --- |
| `category` | `{field:'entities', attribute?:string}` 或 `{field:'topics'}` |
| `axis` | `order`（默认）或 `time` |
| `order` | 仅顺序轴，当前只支持 `source`（默认） |
| `timeField` | 时间轴必填，使用模型四种语义时钟之一；顺序轴不可传入 |
| `timeZone` / `locale` | 时间显示默认 UTC / zh-CN，不改变时间数值 |
| `followSelection` | 默认 true，选中后在轨道内部滚动定位；可关闭 |
| `label` / `className` | 区域名称与样式扩展 |

实体轨道按 entity ID 保持身份，显示原实体名称。`attribute` 设置原属性菜单初值：非 name 属性沿用原组件的按属性值聚合及计数编码；缺少该属性的实体不进入该属性列。主题通过独立的内部 trackItems 投影，不写入真实 entities，提示中的实体仍是模型实体。

## occurrence 的含义

一个标记表示一个 item / block 具有某个 entityId 或 topic。它是标注成员关系，不是关键词搜索结果、词频或字符范围标注。同一对象相同标注重复记录只画一次；一个对象属于多个轨道时，会出现多个共享同一 TextTarget 的标记。未标注对象不伪造“其他实体”，而显示未标注数量。

items scope 读取 item.entityIds / topics；blocks scope 读取 block.entityIds / topics。不会从父 item 继承或从全文自动抽取。引用锚点仍由 Citation / TextReader 管理，本阶段没有新增实体字符跨度模型。

## 原布局与交互

直接复用 `EntityDisplay` / `EntityVisual`，保留纵向轨道、白底黑边圆点、同一事件跨实体连接线、蓝色选中与引导线、橙色固定轨道、原属性菜单和悬停提示。

- 横向是实体／主题列，纵向是文本顺序或所选时钟。顺序模式保持原 Paragraph Index 布局，过滤保留原编号。
- 时间模式沿用同一渲染器，圆点位于开始时间，区间增加纵向持续线。未知时间放在独立标注的行，不借用其他时钟。
- 轨道与时间域来自未筛选的当前 scope／分支。过滤保留空列与固定状态。
- 点击列名切换本地轨道高亮；Ctrl/Cmd 点击列名或点击轨道线固定／取消固定。增加 Enter/Space 与 Ctrl/Cmd+Enter 键盘操作。
- 沿用原重排优先级：选中轨道、固定轨道、当前事件关联轨道、其余轨道，保留列移动动画。原组件没有拖拽重排或上下按钮。
- 固定状态跨过滤、顺序／时间切换和工作台标签切换保留；实体与主题使用不同身份空间。

## 共享筛选与定位

共享 `ScopeFilter` 的 entityId、topic、query、time 条件采用 AND 组合，示例外部控件统一驱动 Reader、TimePlot、RelationGraph 和 OccurrenceTracks。原列名点击保持本地轨道选择语义，不改成共享过滤按钮。

点击事件圆点或 Enter/Space 更新同一个 TextTarget；多轨道圆点共同高亮。来自 Reader、TimePlot、RelationGraph 的选择也定位到轨道。items scope 对 block selection 高亮所属 item，但不改写全局身份。过滤隐藏选择不会清除它；恢复过滤后重新高亮。未标注对象不伪造轨道。

聊天遵循当前阅读分支，选择其他分支事件时通过统一 provider 更新路径。自动定位滚动原组件内部及工作台面板，不滚动整个文档、不抢焦点。

## 实现与限制

公共 API 仍为 OccurrenceTracks。`src/react/bridges/occurrences.ts` 将新模型转换为脱离源数据的渲染记录，并维护数值渲染 ID → TextTarget 映射；`EntityRenderBridge` 只提供未筛选全集、可选时间尺度与渲染完成通知。原内部组件不恢复旧公共兼容入口。


当前仍无虚拟化、字符范围 occurrence、自动实体识别、拖拽重排或可控 pin/order 公共 API。时间相同的事件可重叠，沿用原轨道绘制方式。
