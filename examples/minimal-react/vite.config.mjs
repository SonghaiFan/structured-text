import {defineConfig} from 'vite';
import {gzipSync} from 'node:zlib';
export default defineConfig({
  build:{rollupOptions:{input:{main:'index.html',reader:'reader.html','time-plot':'time-plot.html','relation-graph':'relation-graph.html','occurrence-tracks':'occurrence-tracks.html','cards':'cards.html'}}},
  plugins:[{
    name:'consumer-bundle-report',
    generateBundle(_, bundle) {
      const chunks = Object.values(bundle).filter(asset=>asset.type==='chunk');
      const entries = chunks.filter(chunk=>chunk.isEntry).map(entry=>{
        const seen=new Set();
        const visit=(name)=>{if(seen.has(name))return;seen.add(name);const chunk=chunks.find(c=>c.fileName===name);chunk?.imports.forEach(visit);};
        visit(entry.fileName);
        const loaded=chunks.filter(chunk=>seen.has(chunk.fileName));
        const css=[...new Set(loaded.flatMap(c=>[...(c.viteMetadata?.importedCss ?? [])]))];
        return {name:entry.name,css,cssBytes:css.reduce((n,id)=>n+Buffer.byteLength(bundle[id].source),0),cssGzipBytes:css.reduce((n,id)=>n+gzipSync(bundle[id].source).length,0), bytes:loaded.reduce((sum,c)=>sum+Buffer.byteLength(c.code),0), gzipBytes:loaded.reduce((sum,c)=>sum+gzipSync(c.code).length,0),chunks:[...seen],modules:loaded.flatMap(c=>Object.entries(c.modules).filter(([,m])=>m.renderedLength>0).map(([id])=>id.replaceAll('\\','/').split('/node_modules/').pop()))};
      });
      const reader = entries.find(entry=>entry.name==='reader');
      const forbidden = reader?.modules.filter(id=>/(^|\/)d3(?:-|\/)|react-resizable-panels|lodash\/|fuse\.js\/|structured-text\/dist\/(?:react\/(?:TimePlot|RelationGraph|OccurrenceTracks|TextWorkbench)|native\/.*(?:DagLayout|ForceLayout|time-visual|topic-visual))/.test(id));
      if(forbidden?.length) this.error(`Reader eagerly includes visualizations: ${forbidden.join(', ')}`);
      for(const entry of entries.filter(e=>['time-plot','relation-graph','occurrence-tracks','cards'].includes(e.name))){
        const own={'time-plot':'TimePlot','relation-graph':'RelationGraph','occurrence-tracks':'OccurrenceTracks',cards:'TextCards'}[entry.name];
        const bad=entry.modules.filter(id=> /structured-text\/dist\/react\/(TextReader|TextCards|TimePlot|RelationGraph|OccurrenceTracks|TextWorkbench)\.js/.test(id)&&!id.endsWith(`/${own}.js`));
        if(entry.name==='cards')bad.push(...entry.modules.filter(id=>/(^|\/)d3(?:-|\/)|react-resizable-panels/.test(id)));
        if(bad.length)this.error(`${entry.name} includes unrelated components: ${bad.join(', ')}`);
      }
      this.emitFile({type:'asset',fileName:'bundle-report.json',source:JSON.stringify(entries,null,2)});
    },
  }],
});
