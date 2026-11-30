import {execFileSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
const root = fileURLToPath(new URL('../', import.meta.url));
const consumer = join(root, 'examples/minimal-react');
const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
mkdirSync(join(consumer, 'vendor'), {recursive:true});
const [artifact] = JSON.parse(execFileSync(npm, ['pack', '--json', '--pack-destination', join(consumer,'vendor')], {cwd:root, encoding:'utf8'}));
// Explicit tarball installation refreshes its integrity even when the package version is unchanged.
execFileSync(npm, ['install', `./vendor/${artifact.filename}`, '--save-exact', '--no-audit', '--no-fund'], {cwd:consumer, stdio:'inherit'});
console.log('Consumer installed from packed build. Next: npm run build:consumer');
