<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset=".github/brand/lockup-dark.svg" />
    <img src=".github/brand/lockup-light.svg" width="360" alt="Structured Text" />
  </picture>
</h1>

<p align="center"><b>Read the text. Explore its structure. Keep both connected.</b></p>

<p align="center"><a href="https://github.com/SonghaiFan/structured-text">GitHub</a> · <a href="https://structured-text.vercel.app/">Live gallery</a> · <a href="https://structured-text.vercel.app/docs.html">Live docs</a> · <a href="docs/getting-started.md">Get started</a> · <a href="docs/api.md">Public API</a> · <a href="#explore-the-local-gallery">Local gallery</a> · <a href="examples/minimal-react/README.md">React example</a> · <a href="README.zh-CN.md">中文</a></p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/brand/overview-dark.svg" />
  <img src=".github/brand/overview-light.svg" width="1200" alt="Structured Text workflow illustration; not an application screenshot." />
</picture>

Structured Text is a React library for reading and visualizing structured, time-dependent text. Articles, branching chats and events share one data model, while readers, timelines, tracks and graphs share selection and scope.

## Build linked reading views

- **Keep text readable.** Use the reader, cards or conversation view without replacing the original content.
- **Explore structure.** Show time, entities, topics and relationships in linked views.
- **Share context.** One Provider owns data, selection and branches; a Scope defines the objects and filters used by its views.

## Use the local package

This is a React / React DOM 19 package distributed from source. Build it from this checkout, then install it in the consuming project.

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

## Explore the local gallery

```sh
npm run dev
```

Open the Vite address printed in the terminal:

| Route | Purpose |
| --- | --- |
| `/` or `/gallery.html` | Browse components and article / chat / event examples |
| `/playground.html` | Three linked multi-view scenarios |
| `/docs.html` | Getting started, API, component and loading guides |

`npm run build:site` creates the static site; `npm run preview` previews it. The [live gallery](https://structured-text.vercel.app/) and [documentation](https://structured-text.vercel.app/docs.html) deploy from this repository’s `main` branch using `vercel.json`. The [shared brand component](docs/brand-assets.md) belongs to this site rather than the library API.

## Verify real package integration

```sh
npm run check
npm test
npm run prepare:consumer
npm run build:consumer
npm --prefix examples/minimal-react run preview
```

The independent React example uses the packed library, without source aliases. See [the consumer example](examples/minimal-react/README.md), [bundling and lazy loading](docs/bundling.md) and [maintenance](docs/maintaining.md).

## Documentation

[Getting started](docs/getting-started.md) · [Public API](docs/api.md) · [Composition](docs/composition.md) · [Gallery](docs/gallery.md) · [Documentation index](docs/README.md)

The existing detailed guides are in Chinese. Active native renderers remain in `src/native/`; archived comparison copies are not public package entries.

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

## License

Original project code is available under the [MIT license](LICENSE). Third-party code, fonts and media retain their own licenses; see [third-party notices](THIRD_PARTY_NOTICES.md).
