# 独立最小 React 示例

只使用 `structured-text`、`structured-text/react` 和 `structured-text/styles.css`。安装的是 `npm pack` 生成的 tarball，拥有独立 package.json、lockfile、node_modules 和 TypeScript 配置；无源码 alias、额外 Tailwind 配置或 Gallery 样式。

在**组件库根目录**运行：

```sh
npm run prepare:consumer
npm run build:consumer
npm --prefix examples/minimal-react run preview
```

打开 http://127.0.0.1:5180/ 。也可用 `npm --prefix examples/minimal-react run dev` 开发，端口相同，勿同时运行。

`prepare:consumer` 构建组件库、打包、显式重新安装 tarball；更改库代码后再次运行即可更新。tarball 不提交到仓库。携带 `vendor/structured-text-0.3.0.tgz` 后，本目录可以复制到仓库外，单独运行 `npm ci && npm run build && npm run preview`。

## 文件与三个场景

- `data.ts`：独立的 TextCollection，包含带引用文章、三消息分支聊天、点／区间事件，以及显式实体标注。无 Gallery fixture 依赖。
- `main.tsx` / `workbench-app.tsx`：单个 Provider + Scope，原 TextReader / TextCards、TimePlot、RelationGraph、OccurrenceTracks 和 TextWorkbench。
- `shell.css`：仅示例外壳；组件样式全部来自包的 styles.css。
- `verify-package.mjs`：构建前确认入口解析到本地 node_modules，库不是符号链接且未携带 src。

文章用 blocks scope 和 citations；聊天用 tree blocks scope、parent 关系与 created_time；事件用 items scope、relations 与 real_time。输入框通过 useTextScope 修改共享 filter；选择通过 useText 显示完整身份。场景、阅读形式和面板切换均保持 Provider / Scope 挂载。切换场景后，上一个场景的选择可能不可见，点击“清除选择”或选择当前对象即可；这是保留共享状态的预期行为。

## 已确认的接入要求

应用入口导入一次公共 CSS；阅读和可视化容器需要高度，这里由 TextWorkbench height 提供。React / React DOM 为消费者依赖。不要深层导入 dist 文件或原渲染器，也不需要复制 native CSS。

当前 Vite 构建会提示依赖中的 `use client` 在 SPA 打包时被忽略，以及组合包体积较大；不影响构建结果。示例保持原组件完整实现，未为减小体积替换原 UI。

## 按需加载

`/reader.html` 只静态加载 TextReader 所需模块，支持三个场景；点击按钮后动态加载 `workbench-app.tsx`，显示完整原工作台。`/` 仍直接显示完整工作台。

构建生成 `dist/bundle-report.json`，并检查 Reader 静态依赖中没有 D3、图、时间线、轨道和面板库。见 [打包说明](../../docs/bundling.md)。

Reader 页面改用 `structured-text/styles/reader.css`，完整工作台组合导入各视图与面板的按需样式。构建报告也记录每个入口实际加载的 CSS 字节数；Reader 首屏会检查排除 Lodash 和 Fuse。详见 [打包说明](../../docs/bundling.md)。

四个独立组件页面：`/time-plot.html`、`/relation-graph.html`、`/occurrence-tracks.html`、`/cards.html`。各自只具名导入对应组件和专用 CSS，可切换文章／聊天／事件及组件模式；`/` 对照完整组合。`dist/bundle-report.json` 记录每个入口的实际 JS/CSS 与 gzip 大小，构建会检查视图之间的依赖隔离。

工作台现已组合导入各个视图的按需 CSS 和 `styles/workbench.css`，不再统一导入完整 CSS。多个入口引用相同共享样式片段，由 Vite 合并复用。
