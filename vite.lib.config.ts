import {defineConfig} from 'vite';
import {readFileSync} from 'node:fs';
const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));
const external = [...Object.keys(pkg.dependencies), ...Object.keys(pkg.peerDependencies)];
export default defineConfig({
  plugins:[{name:'client-entry-directive',transform(code,id){
    if(id.endsWith('.tsx')) return {code:code.replace(/^['"]use client['"];?\s*/,''),map:null};
  }}],
  build:{
    lib:{entry:{index:'src/index.ts',react:'src/react/index.ts'},formats:['es']},
    rollupOptions:{
      external:id=>external.some(dep=>id===dep||id.startsWith(dep+'/')),
      output:{
        preserveModules:true,
        preserveModulesRoot:'src',
        entryFileNames:'[name].js',
        banner:chunk=>chunk.name==='react'||chunk.facadeModuleId?.endsWith('.tsx')?'"use client";':'',
      },
      onwarn(warning,warn){if(warning.code!=='MODULE_LEVEL_DIRECTIVE')warn(warning);},
    },
  },
});
