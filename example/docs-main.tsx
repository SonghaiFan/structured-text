/// <reference types="vite/client" />
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Brand } from './components/Brand';
import { marked } from 'marked';
import './docs.css';

// Only maintained public guides are included in the documentation site.
const pages = [
  ['getting-started', '3 分钟上手'], ['api', '公开 API'],
  ['foundation', '数据模型与 Scope'], ['reader', 'TextReader'],
  ['time-plot', 'TimePlot'], ['relation-graph', 'RelationGraph'],
  ['occurrence-tracks', 'OccurrenceTracks'], ['composition', 'Cards / Overview'],
  ['workbench', 'TextWorkbench'], ['gallery', '组件展示'],
  ['gallery-api', '三场景用法'], ['bundling', '按需加载'],
  ['maintaining', '开发与构建'],
];
const sources = import.meta.glob(['../docs/getting-started.md', '../docs/api.md', '../docs/foundation.md', '../docs/reader.md', '../docs/time-plot.md', '../docs/relation-graph.md', '../docs/occurrence-tracks.md', '../docs/composition.md', '../docs/workbench.md', '../docs/gallery.md', '../docs/gallery-api.md', '../docs/bundling.md', '../docs/maintaining.md'], { query: '?raw', import: 'default' });
function App() {
  const [page, setPage] = useState(location.hash.slice(1) || 'getting-started');
  const [html, setHtml] = useState('');
  useEffect(() => {
    const change = () => setPage(location.hash.slice(1) || 'getting-started');
    addEventListener('hashchange', change);
    return () => removeEventListener('hashchange', change);
  }, []);
  useEffect(() => {
    let active = true;
    const key = pages.some(([id]) => id === page) ? page : 'getting-started';
    setHtml('');
    sources[`../docs/${key}.md`]().then(async source => {
      const rendered = await marked.parse(String(source));
      if (!active) return;
      // Repository-authored Markdown only; never render user datasets as HTML.
      const content = document.createElement('div');
      content.innerHTML = rendered;
      content.querySelectorAll('a[href]').forEach(link => {
        const href = link.getAttribute('href')!;
        const target = href.replace(/^\.\//, '').replace(/\.md(?:#.*)?$/, '');
        if (pages.some(([id]) => id === target)) link.setAttribute('href', `#${target}`);
        else if (!/^(https?:|#)/.test(href)) {
          // Serve repository reference material as downloadable source, not a broken site route.
          link.setAttribute('href', `./reference/${href.startsWith("../") ? href.slice(3) : `docs/${href}`}`);
        }
      });
      setHtml(content.innerHTML);
      document.title = `Structured Text · ${pages.find(([id]) => id === key)?.[1]}`;
      window.scrollTo(0, 0);
    });
    return () => { active = false; };
  }, [page]);
  return <><header><Brand /><nav><a href="./gallery.html">组件展示</a><a href="./playground.html">联动示例</a><a href="./docs.html">文档</a></nav></header>
    <div className="docs-layout"><aside>{pages.map(([id, title]) => <a key={id} href={`#${id}`} aria-current={page === id ? 'page' : undefined}>{title}</a>)}</aside>
      <main dangerouslySetInnerHTML={{ __html: html || '<p>正在加载文档…</p>' }} /></div></>;
}
createRoot(document.getElementById('root')!).render(<App />);
