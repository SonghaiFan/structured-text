import {shareComponentStyles} from "./shared-component-styles.mjs";
import {componentSources, componentStyles} from "./component-style-inputs.mjs";
import {readFile,writeFile} from 'node:fs/promises';
import postcss from 'postcss';
import tailwind from 'tailwindcss';
import config from '../tailwind.original.cjs';
const preflight=postcss.parse(await readFile('node_modules/tailwindcss/lib/css/preflight.css','utf8'));
preflight.walkRules(rule=>{rule.selectors=rule.selectors.map(s=>['html',':host','body'].includes(s)?'.st-original':`.st-original ${s}`)});
const layout=postcss.parse(await readFile('src/styles/native-layout.css','utf8'));
layout.walkRules(rule=>{rule.selectors=rule.selectors.map(s=>`.st-original ${s}`)});
for (const [output, content, full] of [
 ['src/styles/native.css', config.content, true],
 ['src/styles/native-union.css', [...config.content,'./src/react/**/*.tsx','./src/chat/**/*.tsx','./src/collection/**/*.tsx'], true],
 ['src/styles/native-reader.css', [
   './src/native/narrative/components/features/narrative/pure-text/**/*.{ts,tsx}',
   './src/native/articles/components/NewsCard.jsx',
   './src/react/TextReader.tsx', './src/chat/ChatReader.tsx',
 ], false],
 ...Object.entries(componentStyles).map(([name,{entry}])=>[`src/styles/native-${name}.css`,componentSources(`src/react/${entry}.tsx`),true]),
]) {
const result=await postcss([tailwind({...config, content})]).process('@tailwind base; @tailwind utilities;',{from:undefined});
// Tailwind transform/ring defaults are required by native labels and the cross handle.
result.root.walkRules(rule=>{
 if(rule.selector.includes('.st-original') || (rule.parent.type==='atrule' && rule.parent.name.endsWith('keyframes')))return;
 rule.selectors=rule.selectors.flatMap(s=>s==='*'?['.st-original','.st-original *']:[`.st-original ${s}`]);
});
const variables=await readFile('src/styles/native-theme.css','utf8');
await writeFile(output,preflight.toString()+`\n.st-original {${variables} font-family:Arial,Helvetica,sans-serif;line-height:1.5;color:#0f172a;}\n`+result.root.toString()+(full ? layout.toString()+'\n'+await readFile('src/styles/native-article-motion.css','utf8') : ''));

}

await shareComponentStyles(["reader",...Object.keys(componentStyles)],await readFile("src/styles/native-union.css","utf8"));
