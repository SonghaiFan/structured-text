import assert from 'node:assert/strict';
import {existsSync, lstatSync, realpathSync} from 'node:fs';
import {dirname, join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root = dirname(fileURLToPath(import.meta.url));
for (const name of ['structured-text', 'structured-text/react', 'structured-text/styles.css', 'structured-text/styles/reader.css', ...['time-plot','relation-graph','occurrence-tracks','cards','overview','workbench','explorer','collection','conversation'].map(name=>`structured-text/styles/${name}.css`), 'react', 'react-dom']) {
  const resolved = realpathSync(fileURLToPath(import.meta.resolve(name)));
  assert.ok(resolved.startsWith(join(root, 'node_modules') + '/'), `${name} resolved outside independent install: ${resolved}`);
}
const library = join(root, 'node_modules/structured-text');
assert.equal(lstatSync(library).isSymbolicLink(), false, 'Use a tarball, not a source symlink');
assert.equal(existsSync(join(library, 'src')), false, 'Consumer must not receive library source');
console.log('Package isolation OK: local dependencies, public exports, dist only.');
