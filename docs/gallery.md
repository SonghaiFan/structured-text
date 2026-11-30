# 统一组件展示页

入口：`/` 或 `/gallery.html`。文档入口 `/docs.html`，联动示例 `/playground.html`。

展示页有 24 个条目，按阅读与卡片、时间投影、关系投影、标注分布、组合布局组织。每个条目单独注明视觉形式、语义投影、布局和 scope，避免把布局参数当成新图种。

预览使用公共新 API，内部继续运行原组件；外壳复用原 LayoutContainer。支持文章、聊天、事件三个虚构 TextCollection。TextConversation 仅在聊天场景可用；集合视图使用 items scope，其余文章／聊天视图使用 blocks scope。

同一场景共享 TextProvider：切换组件保留选择、分支和筛选；切换场景使用另一数据集并重置状态。原组件内部的局部展示状态在切换组件卸载时可重置。API 面板显示当前场景与模式的代码，可复制；数据面板提供完整当前 TextCollection，供保存到 data 模块使用。API 示例给出初始配置，视图内部临时 UI 调整不自动回写代码。

目录及代码生成：`example/gallery-catalog.ts`；展示实现：`example/gallery-main.tsx`。主工作台 `/playground.html` 提供“组件展示与 API”链接。
