<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/brand/lockup-dark.svg" />
    <img src=".github/brand/lockup-light.svg" width="360" alt="Structured Text" />
  </picture>
</h1>

<p align="center"><b>阅读文本，探索结构，保留两者之间的联系。</b></p>

<p align="center"><a href="https://github.com/SonghaiFan/structured-text">GitHub</a> · <a href="https://structured-text.vercel.app/">在线展示</a> · <a href="https://structured-text.vercel.app/docs.html">在线文档</a> · <a href="docs/getting-started.md">3 分钟上手</a> · <a href="docs/api.md">公开 API</a> · <a href="docs/README.md">文档目录</a> · <a href="examples/minimal-react/README.md">独立 React 示例</a> · <a href="README.md">English</a></p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/brand/overview-dark.svg" />
  <img src=".github/brand/overview-light.svg" width="1200" alt="Structured Text 工作流示意；不是应用截图。" />
</picture>

Structured Text 将结构化、带时间的文本变成可联动的 React 阅读与可视化组件。文章、分支聊天、事件使用同一底层模型；阅读器、卡片、关系图、实体 / 主题轨道和工作台共享选择与 scope。

保留现有组件的 UI 与交互，按实际任务组合视图。当前从公开仓库的源码构建后接入 React 19 项目。详见 [品牌资源](docs/brand-assets.md)。

## 接入

从本仓库的源码构建安装，需要 React / React DOM 19。在本仓库运行 `npm install` 和 `npm run build`，消费项目通过 `npm install /绝对路径/structured-text` 安装。

```tsx
import { TextProvider, TextScope, TextReader } from 'structured-text/react';
import 'structured-text/styles.css';
// collection 是 TextCollection；完整的文章、聊天、事件数据见上手指南。
<TextProvider data={collection}>
  <TextScope level="items">
    <div style={{height: 600}}><TextReader /></div>
  </TextScope>
</TextProvider>
```

`structured-text` 导出模型、校验和数据适配；`structured-text/react` 导出组件、hooks 和 Props 类型。同一 Provider 共享选择／分支，同一 Scope 共享对象范围／过滤。原渲染器通过内部适配层接入，不需要使用旧 Provider 或深层导入。

## 本地展示与维护

`npm run dev` 启动同一个展示与文档站：

- `/` 或 `/gallery.html`：按 ontology 浏览组件，切换文章、聊天、事件，查看 API 和数据。
- `/playground.html`：三场景多视图联动。
- `/docs.html`：上手、API、组件指南和按需加载文档。

`npm run build` 构建库；`npm run build:site` 构建静态展示与文档站；`npm run preview` 预览站点。`npm run docs` 从 Gallery catalog 更新场景用法。

公开入口仅为 `structured-text`、`structured-text/react` 和 `structured-text/styles*.css`。旧展示与对照副本已移除，正在使用的原渲染器保留在 `src/native/`。目录边界与维护命令见 [开发与构建](docs/maintaining.md)。

## 验证真实包接入

`npm run prepare:consumer` 构建并打包库，安装到独立 React 示例；`npm run build:consumer` 检查公开导出、完整类型声明并构建消费者。随后 `npm --prefix examples/minimal-react run preview` 在 5180 展示三个场景。详见 [接入示例](examples/minimal-react/README.md)。

按需加载：从原公开入口具名导入即可 tree-shake；独立示例的 `/reader.html` 可验证 Reader 首屏与点击后加载工作台。[打包与懒加载指南](docs/bundling.md)。

<br />

<!-- series-footer:start -->

<p align="center">
<a href="https://github.com/SonghaiFan/her-os"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/her-os.svg" width="32" height="32" alt="her-os" title="her-os" /></a>&nbsp;
  <a href="https://github.com/SonghaiFan/leftopen"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/leftopen.svg" width="32" height="32" alt="LeftOpen" title="LeftOpen" /></a>&nbsp;
  <a href="https://github.com/SonghaiFan/token-flow"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/token-flow.svg" width="32" height="32" alt="Token Flow" title="Token Flow" /></a>&nbsp;
  <a href="https://github.com/SonghaiFan/aboard"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/aboard.svg" width="32" height="32" alt="Aboard" title="Aboard" /></a>&nbsp;
  <a href="https://github.com/SonghaiFan/roc-ui"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/roc.svg" width="32" height="32" alt="ROC" title="ROC" /></a>&nbsp;
  <a href="https://structured-text.vercel.app/"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/structured-text.svg" width="32" height="32" alt="Structured Text" title="Structured Text" /></a>&nbsp;
  <a href="https://songhaifan.github.io/tasty-text/"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/tasty-text.svg" width="32" height="32" alt="Tasty Text" title="Tasty Text" /></a>
</p>

<p align="center"><a href="https://github.com/SonghaiFan/rea">REA</a> · <a href="https://github.com/SonghaiFan/franklin-comments">Franklin Comments</a> · <a href="https://github.com/SonghaiFan/obsidian-blog-publisher">Obsidian Blog Publisher</a></p>

<p align="center"><sub>Franklin series · Made by <a href="https://github.com/SonghaiFan">Songhai Fan</a></sub></p>

<!-- series-footer:end -->

<p align="right">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/brand/frank-signature-dark.svg" />
    <img src=".github/brand/frank-signature-light.svg" width="72" alt="Frank" />
  </picture>
</p>

## 许可证

本项目原创代码采用 [MIT 许可证](LICENSE)。第三方代码、字体和媒体保留各自的许可证，见[第三方声明](THIRD_PARTY_NOTICES.md)。
