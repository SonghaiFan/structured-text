# 开发与构建

Structured Text 是 React 19 的 ESM 组件库。源码、展示站和独立消费示例各有明确边界；原渲染器保持为内部实现，不作为公开入口。

## 三个交付物

| 交付物 | 命令 | 产物 |
| --- | --- | --- |
| React 库 | `npm run build` | `dist/`：ES modules、类型、完整与按需样式 |
| 展示与文档站 | `npm run build:site` | `example/dist/`：Gallery、联动示例、Docs |
| 独立消费示例 | `npm run prepare:consumer` 后 `npm run build:consumer` | `examples/minimal-react/dist/` |

本地开发运行 `npm run dev`：`/` 或 `/gallery.html` 为组件展示，`/playground.html` 为三场景联动，`/docs.html` 为文档。`npm run preview` 预览构建后的站点。站点使用相对资源路径，可部署到静态站点子目录。

## 代码边界

- `src/`：唯一的库实现；`src/index.ts` 与 `src/react/index.ts` 定义公开 API。
- `src/adapters/`：外部输入类型、聊天导入与 TextCollection 转换；不维护视图状态。
- `src/collection/`：统一模型、校验、scope 和投影计算；`components/` 为集合视图内部实现。
- `src/react/bridges/`：统一模型到原渲染器的数据转换；实体记录转换共用一份实现。
- `src/chat/`：聊天阅读与面板内部视图，数据输入转换位于 `adapters/chat/`。
- `src/native/`：保留的原渲染器；公共组件通过内部适配层连接新模型与 scope。
- `example/`：组件展示与文档站，通过当前模型展示文章、聊天、事件。
- `examples/minimal-react/`：从 tarball 安装库的独立 React 消费者，无源码 alias。
- `docs/`：手写指南；`gallery-api.md` 从 Gallery catalog 生成。
- `scripts/`：样式生成、构建和维护工具。

## 维护边界

当前仓库仅维护库源码、Gallery 与文档站、独立消费示例及对应构建工具和库测试。原渲染器位于 `src/native/`，保留视觉与交互；旧展示目录、对照副本和一次性迁移记录已移除。测试使用的历史输入夹具保留为数据适配回归材料。

## 打包与发布边界

当前包仍为 private，本次不发布 npm，也不部署网站。使用 `npm pack` 生成本地安装包；发布内容仅包含构建产物、当前指南和独立接入示例。保持 ESM 模块与 CSS 的公开入口；`dist/styles/shared/` 是内部实现，禁止深层导入。

改公开 API 时同步更新导出、指南和 Gallery catalog，再运行 `npm run docs`。`npm run check` 提供类型检查，`npm test` 提供回归测试，按修改范围选用。构建成功不代表浏览器交互已验收。

公开入口只有 `src/index.ts` 和 `src/react/index.ts`；内部目录没有兼容 barrel。旧 catalog、entries、旧 Provider 与未使用的 Gallery/默认布局包装层已删除。Gallery 的 LayoutContainer 位于 `example/components/`，不随库发布。
