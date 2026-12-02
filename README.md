<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/brand/lockup-dark.svg" />
    <img src=".github/brand/lockup-light.svg" width="360" alt="Structured Text" />
  </picture>
</h1>

<p align="center"><b>React 19 library for linked reading and visualization of structured, time-dependent text.</b></p>

<p align="center">面向结构化、带时间文本的 React 19 联动阅读与可视化组件库。</p>

<p align="center"><a href="https://structured-text.vercel.app/">Live / 在线访问</a> · <a href="https://structured-text.vercel.app/docs.html">Docs / 文档</a> · <a href="https://github.com/SonghaiFan/structured-text/issues">Issues</a></p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/brand/overview-dark.svg" />
  <img src=".github/brand/overview-light.svg" width="1200" alt="Structured Text workflow illustration; not an application screenshot." />
</picture>

Structured Text is a React 19 component library (`structured-text` and `structured-text/react`) where articles, branching chats, and events share one data model across linked readers, timelines, occurrence tracks, and relation graphs. Explore the live gallery and usage documentation at [structured-text.vercel.app](https://structured-text.vercel.app/) or browse [docs/README.md](docs/README.md).

Structured Text 是一个面向 React 19 的组件库（`structured-text` 与 `structured-text/react`），让文章、分支对话与事件共享同一数据模型，并在阅读器、时间线、出现轨道与关系图之间联动选择与作用域。访问 [structured-text.vercel.app](https://structured-text.vercel.app/) 体验在线展示与文档，或查看 [docs/README.md](docs/README.md)。

## Quick Start / 本地运行

Prerequisites: Node.js 24+ (used in CI) and npm; consuming apps require React / React DOM 19 as peer dependencies.

前置环境：Node.js 24+（CI 环境版本）与 npm；消费项目需提供 React / React DOM 19 作为 peer dependencies。

```bash
git clone https://github.com/SonghaiFan/structured-text.git
cd structured-text
npm ci

# Start local gallery (/gallery.html), playground (/playground.html), and docs (/docs.html)
npm run dev
```

To build the library from source and install it into a local consuming project:

从源码构建并在本地消费项目中安装：

```bash
npm run build
# In your consuming project:
npm install /absolute/path/to/structured-text
```

Import core models/adapters from `structured-text`, React components/hooks from `structured-text/react`, and stylesheets from `structured-text/styles.css` (or per-view `./styles/*.css`); avoid deep-importing `src/native/`.

请从 `structured-text` 导入数据模型与适配层，从 `structured-text/react` 导入组件与 hooks，从 `structured-text/styles.css`（或按需 `./styles/*.css`）导入样式；不要深层导入 `src/native/`。

## Architecture & Structure / 技术栈与目录结构

- **Stack**: React 19, TypeScript 5.7, Vite 6, D3 7 (`d3`, `d3-dag`, `d3-transition`), Fuse.js, Radix UI Select, Tailwind CSS 3, Node test runner + `tsx`.<br>**技术栈**：React 19、TypeScript 5.7、Vite 6、D3 7（`d3`、`d3-dag`、`d3-transition`）、Fuse.js、Radix UI Select、Tailwind CSS 3、Node 测试运行器 + `tsx`。

```text
src/                      Library source (index.ts, adapters/, chat/, collection/, react/, native/, styles/)
example/                  Local gallery, playground (/playground.html), and docs site deployed via vercel.json
examples/minimal-react/   Standalone React consumer verifying the packed library without source aliases
tests/                    Unit and contract tests (*.test.ts) executed via node --import tsx --test
scripts/                  Style compilation, doc generation, asset copy, consumer prep, and license notices
docs/                     Getting started, API, composition, bundling, and maintenance guides
```

## Development & Testing / 开发与测试

| Command / 命令 | Description / 说明 |
| --- | --- |
| `npm run dev` | Start Vite dev server for gallery, playground, and docs<br>启动展示站、Playground 与文档的 Vite 开发服务器 |
| `npm run check` | Run TypeScript type checking (`tsc --noEmit`)<br>运行 TypeScript 类型检查（`tsc --noEmit`） |
| `npm test` | Run all unit tests (`node --import tsx --test tests/*.test.ts`)<br>运行全部单元测试 |
| `npm run build` | Compile styles, library ESM bundles, `.d.ts` types, and assets into `dist/`<br>构建样式、ESM 产物、类型声明并复制到 `dist/` |
| `npm run build:site` | Generate docs and build the static gallery/docs site<br>生成文档并构建静态展示站点 |
| `npm run preview` | Preview the built static site locally<br>本地预览已构建的静态站点 |
| `npm run prepare:consumer` | Build library and install packed tarball into `examples/minimal-react`<br>构建组件库并打包安装到 `examples/minimal-react` |
| `npm run build:consumer` | Build the independent consumer example (`examples/minimal-react`)<br>构建独立的消费者接入示例（`examples/minimal-react`） |
| `npm run format` | Format source, examples, tests, and `README.md` with Prettier<br>使用 Prettier 格式化源码、示例、测试与 `README.md` |

## Contributing / 参与贡献

1. Fork this repository and create a branch from `main`.<br>Fork 本仓库并从 `main` 创建开发分支。
2. Run `npm run check`, `npm test`, `npm run build`, and `npm run build:site` locally (plus `prepare:consumer` / `build:consumer` when changing public exports); see [docs/maintaining.md](docs/maintaining.md).<br>在本地运行 `npm run check`、`npm test`、`npm run build` 与 `npm run build:site`（改动公开导出时同时验证 `prepare:consumer` 与 `build:consumer`），详见 [docs/maintaining.md](docs/maintaining.md)。
3. Open a pull request with a clear summary of changes.<br>提交包含清晰改动说明的 Pull Request。

## License / 许可证

Original project code is available under the [MIT License](LICENSE). Third-party code, fonts, and media retain their own licenses; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

本项目原创代码采用 [MIT 许可证](LICENSE)。第三方代码、字体与媒体保留各自许可证，详见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

---

<!-- series-footer:start -->

<p align="center">
<a href="https://github.com/SonghaiFan/her-os"><picture data-monochrome="her-os"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/her-os-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/her-os.png" width="32" height="32" alt="her-os" title="her-os" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/leftopen"><picture data-monochrome="leftopen"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/leftopen-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/leftopen.png" width="32" height="32" alt="LeftOpen" title="LeftOpen" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/token-flow"><picture data-monochrome="token-flow"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/token-flow-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/token-flow.png" width="32" height="32" alt="Token Flow" title="Token Flow" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/aboard"><picture data-monochrome="aboard"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/aboard-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/aboard.png" width="32" height="32" alt="Aboard" title="Aboard" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/roc-ui"><picture data-monochrome="roc"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/roc-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/roc.png" width="32" height="32" alt="ROC" title="ROC" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/structured-text"><picture data-monochrome="structured-text"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/structured-text-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/structured-text.png" width="32" height="32" alt="Structured Text" title="Structured Text" /></picture></a>&nbsp;
  <a href="https://github.com/SonghaiFan/tasty-text"><picture data-monochrome="tasty-text"><source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/tasty-text-dark.png"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/tasty-text.png" width="32" height="32" alt="Tasty Text" title="Tasty Text" /></picture></a>
</p>

<p align="center"><sub>Franklin series · Made by <a href="https://github.com/SonghaiFan">Songhai Fan</a></sub></p>

<!-- series-footer:end -->

<p align="right">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/brand/frank-signature-dark.svg" />
    <img src=".github/brand/frank-signature-light.svg" width="72" alt="Frank" />
  </picture>
</p>
