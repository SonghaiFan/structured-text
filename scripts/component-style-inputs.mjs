import {existsSync,readFileSync} from 'node:fs';
import {dirname,resolve,relative} from 'node:path';
/** Scan local rendering dependencies so utility classes in tooltips and controls are retained. */
export function componentSources(entry) {
  const seen=new Set();
  function visit(file){
    file=resolve(file);if(seen.has(file))return;seen.add(file);
    const source=readFileSync(file,'utf8');
    for(const match of source.matchAll(/(?:from\s*|import\s*)["'](\.[^"']+)["']/g)){
      const base=resolve(dirname(file),match[1]);
      const child=[base,...['.ts','.tsx','.js','.jsx','/index.ts','/index.tsx'].map(ext=>base+ext)].find(p=>existsSync(p)&&/\.[jt]sx?$/.test(p));
      if(child)visit(child);
    }
  }
  visit(entry);return [...seen].map(file=>relative(process.cwd(),file));
}
export const componentStyles = {
  overview: {entry:'TextOverview',css:['composition']},
  workbench: {entry:'TextWorkbench',css:['workbench']},
  explorer: {entry:'TextExplorer',css:['reader']},
  collection: {entry:'TextCollectionView',css:['chat-components','chat-history']},
  conversation: {entry:'TextConversation',css:[]},
  'time-plot': {entry:'TimePlot',css:['time-plot']},
  'relation-graph': {entry:'RelationGraph',css:['relation-graph']},
  'occurrence-tracks': {entry:'OccurrenceTracks',css:['occurrence-tracks']},
  cards: {entry:'TextCards',css:['reader','composition']},
};
