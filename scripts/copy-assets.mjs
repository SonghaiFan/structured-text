import {componentStyles} from "./component-style-inputs.mjs";
import {copyFile,readFile,writeFile,mkdir,cp} from 'node:fs/promises';
await writeFile('dist/styles.css', (await readFile('src/styles/native.css','utf8'))+'\n'+(await readFile('src/styles/reader.css','utf8'))+'\n'+(await readFile('src/styles/time-plot.css','utf8'))+'\n'+(await readFile('src/styles/relation-graph.css','utf8'))+'\n'+(await readFile('src/styles/composition.css','utf8'))+'\n'+(await readFile('src/styles/occurrence-tracks.css','utf8'))+'\n'+(await readFile('src/styles/workbench.css','utf8'))+'\n'+(await readFile('src/styles/chat-components.css','utf8'))+'\n'+(await readFile('src/styles/chat-history.css','utf8')));
await copyFile('src/styles/native.css','dist/native.css');

await copyFile('src/styles/chat-history.css','dist/chat-history.css');

await copyFile('src/styles/chat-components.css','dist/chat-components.css');

await mkdir('dist/styles/shared', {recursive:true});
await cp('src/styles/generated','dist/styles/shared',{recursive:true});
const imports=JSON.parse(await readFile('src/styles/generated/manifest.json','utf8'));
const styles={reader:{css:['reader']},...componentStyles};
const fragments=[...new Set(Object.values(styles).flatMap(({css})=>css))];
for(const file of fragments)await copyFile(`src/styles/${file}.css`,`dist/styles/shared/${file}.css`);
for(const [name,{css}] of Object.entries(styles)) {
  await writeFile(`dist/styles/${name}.css`,[...(name === "overview" ? [] : imports[name]),...css.map(file=>file+'.css')].map(file=>`@import "./shared/${file}";`).join('\n')+'\n');
}
