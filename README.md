<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/brand/lockup-dark.svg" />
    <img src=".github/brand/lockup-light.svg" width="360" alt="Structured Text" />
  </picture>
</h1>

<p align="center"><b>Read the text. Explore its structure. Keep both connected.</b></p>

<p align="center">阅读文本，探索结构，保留两者之间的联系。</p>

<p align="center"><a href="https://github.com/SonghaiFan/structured-text">GitHub</a> · <a href="https://structured-text.vercel.app/">Live gallery / 在线展示</a> · <a href="https://structured-text.vercel.app/docs.html">Live docs / 在线文档</a> · <a href="docs/getting-started.md">Get started / 快速上手</a> · <a href="docs/api.md">Public API / 公开 API</a> · <a href="#explore-the-local-gallery--探索本地展示">Local gallery / 本地展示</a> · <a href="examples/minimal-react/README.md">React example / 独立 React 示例</a></p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/brand/overview-dark.svg" />
  <img src=".github/brand/overview-light.svg" width="1200" alt="Structured Text workflow illustration; not an application screenshot." />
</picture>

Structured Text is a React library for reading and visualizing structured, time-dependent text. Articles, branching chats and events share one data model, while readers, timelines, tracks and graphs share selection and scope.

Structured Text 将结构化、带时间的文本变成可联动的 React 阅读与可视化组件。文章、分支聊天与事件共享同一底层数据模型；阅读器、时间线、轨道与关系图共享选择状态与 scope。

## Build linked reading views / 构建联动阅读视图

- **Keep text readable.** Use the reader, cards or conversation view without replacing the original content.<br>**保持文本可读。** 在不替代原始内容的前提下，使用阅读器、卡片或对话视图。
- **Explore structure.** Show time, entities, topics and relationships in linked views.<br>**探索结构。** 在联动视图中呈现时间、实体、主题与关系。
- **Share context.** One Provider owns data, selection and branches; a Scope defines the objects and filters used by its views.<br>**共享上下文。** 同一 Provider 管理数据、选择与分支，同一 Scope 定义其视图使用的对象范围与过滤条件。

## Use the local package / 使用本地包

This is a React / React DOM 19 package distributed from source. Build it from this checkout, then install it in the consuming project.

本包面向 React / React DOM 19，从源码构建后分发。在本仓库完成构建后，再安装到消费项目中。

```sh
# In this checkout
npm install
npm run build

# In your consuming project
npm install /absolute/path/to/structured-text
```

```tsx
import { TextProvider, TextScope, TextReader } from 'structured-text/react';
import 'structured-text/styles.css';

// collection is a TextCollection; see the getting-started guide for complete data.
<TextProvider data={collection}>
  <TextScope level="items">
    <div style={{ height: 600 }}><TextReader /></div>
  </TextScope>
</TextProvider>;
```

`structured-text` exports the data model, validation and adapters; `structured-text/react` exports components, hooks and prop types. Use public entries rather than deep-importing native renderers.

`structured-text` 导出数据模型、校验与适配层；`structured-text/react` 导出组件、hooks 与 Props 类型。请使用公开入口，不要深层导入内部渲染器。

## Explore the local gallery / 探索本地展示

```sh
npm run dev
```

Open the Vite address printed in the terminal:

打开终端输出的 Vite 地址：

| Route / 路由 | Purpose / 用途 |
| --- | --- |
| `/` or `/gallery.html` | Browse components and article / chat / event examples<br>浏览组件以及文章、聊天、事件示例 |
| `/playground.html` | Three linked multi-view scenarios<br>三场景多视图联动 |
| `/docs.html` | Getting started, API, component and loading guides<br>上手、API、组件与按需加载指南 |

`npm run build:site` creates the static site; `npm run preview` previews it. The [live gallery](https://structured-text.vercel.app/) and [documentation](https://structured-text.vercel.app/docs.html) deploy from this repository’s `main` branch using `vercel.json`. The [shared brand component](docs/brand-assets.md) belongs to this site rather than the library API.

`npm run build:site` 构建静态站点，`npm run preview` 用于本地预览。[在线展示](https://structured-text.vercel.app/)与[在线文档](https://structured-text.vercel.app/docs.html)通过 `vercel.json` 从本仓库 `main` 分支部署。[共享品牌组件](docs/brand-assets.md)属于展示站点，不属于组件库公开 API。

## Verify real package integration / 验证真实包接入

```sh
npm run check
npm test
npm run prepare:consumer
npm run build:consumer
npm --prefix examples/minimal-react run preview
```

The independent React example uses the packed library, without source aliases. See [the consumer example](examples/minimal-react/README.md), [bundling and lazy loading](docs/bundling.md) and [maintenance](docs/maintaining.md).

独立 React 示例直接使用打包后的产物，不依赖源码路径别名。详见[接入示例](examples/minimal-react/README.md)、[打包与懒加载指南](docs/bundling.md)以及[开发与维护](docs/maintaining.md)。

## Documentation / 文档

[Getting started / 快速上手](docs/getting-started.md) · [Public API / 公开 API](docs/api.md) · [Composition / 组合方式](docs/composition.md) · [Gallery / 组件展示](docs/gallery.md) · [Documentation index / 文档目录](docs/README.md)

The existing detailed guides are in Chinese. Active native renderers remain in `src/native/`; archived comparison copies are not public package entries.

现有详细指南以中文撰写。正在使用的原生渲染器保留在 `src/native/`，归档的对照副本不属于公开包入口。

## License / 许可证

Original project code is available under the [MIT license](LICENSE). Third-party code, fonts and media retain their own licenses; see [third-party notices](THIRD_PARTY_NOTICES.md).

本项目原创代码采用 [MIT 许可证](LICENSE)。第三方代码、字体和媒体保留各自的许可证，见[第三方声明](THIRD_PARTY_NOTICES.md)。

---

<!-- series-footer:start -->

<p align="center">
<a href="https://github.com/SonghaiFan/her-os"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/her-os.svg" width="32" height="32" alt="her-os" title="her-os" /></a>&nbsp;
  <a href="https://github.com/SonghaiFan/leftopen"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/leftopen.svg" width="32" height="32" alt="LeftOpen" title="LeftOpen" /></a>&nbsp;
  <a href="https://github.com/SonghaiFan/token-flow"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/token-flow.svg" width="32" height="32" alt="Token Flow" title="Token Flow" /></a>&nbsp;
  <a href="https://github.com/SonghaiFan/aboard"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/aboard.svg" width="32" height="32" alt="Aboard" title="Aboard" /></a>&nbsp;
  <a href="https://github.com/SonghaiFan/roc-ui"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/roc.svg" width="32" height="32" alt="ROC" title="ROC" /></a>&nbsp;
  <a href="https://github.com/SonghaiFan/structured-text"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/structured-text.svg" width="32" height="32" alt="Structured Text" title="Structured Text" /></a>&nbsp;
  <a href="https://github.com/SonghaiFan/tasty-text"><img src="https://raw.githubusercontent.com/SonghaiFan/SonghaiFan/main/assets/series/tasty-text.svg" width="32" height="32" alt="Tasty Text" title="Tasty Text" /></a>
</p>

<p align="center"><sub>Franklin series · Made by <a href="https://github.com/SonghaiFan">Songhai Fan</a></sub></p>

<!-- series-footer:end -->

<p align="right">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/brand/frank-signature-dark.svg" />
    <img src=".github/brand/frank-signature-light.svg" width="72" alt="Frank" />
  </picture>
</p>
