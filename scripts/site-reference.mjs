import { readFile, mkdir, cp } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
const root = process.cwd();
const allowed = path => path.startsWith('docs/') || path === 'examples/minimal-react/README.md';
export function siteReference() {
  return {
    name: 'site-reference-markdown',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        if (!req.url?.startsWith('/reference/')) return next();
        const name = decodeURIComponent(req.url.split('?')[0].slice('/reference/'.length));
        const path = resolve(root, name);
        if (!allowed(name) || !path.startsWith(root + sep) || !path.endsWith('.md')) return next();
        try { res.setHeader('Content-Type', 'text/plain; charset=utf-8'); res.end(await readFile(path)); } catch { next(); }
      });
    },
    async closeBundle() {
      const out = resolve(root, 'example/dist/reference');
      await mkdir(out, { recursive: true });
      for (const name of ['docs', 'examples/minimal-react/README.md']) {
        await mkdir(resolve(out, name, '..'), { recursive: true });
        await cp(resolve(root, name), resolve(out, name), { recursive: true });
      }
    },
  };
}
