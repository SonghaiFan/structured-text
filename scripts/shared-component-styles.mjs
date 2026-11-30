import {readFile,writeFile,mkdir,rm} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import postcss from 'postcss';
/** Atomic rules keep their canonical order, including nested media/supports rules. */
function atoms(root){
 const result=[];
 for(const node of root.nodes??[]){
  if(node.type==='comment')continue;
  if(node.type==='atrule' && node.nodes && !node.name.endsWith('keyframes')){
   for(const child of atoms(node)){const wrapper=node.clone({nodes:[]});wrapper.append(postcss.parse(child));result.push(wrapper.toString());}
  }else result.push(node.toString());
 }
 return result;
}
export async function shareComponentStyles(names,canonical){
 const dir='src/styles/generated';await rm(dir,{recursive:true,force:true});await mkdir(dir,{recursive:true});
 const sets=new Map(await Promise.all(names.map(async name=>[name,new Set(atoms(postcss.parse(await readFile(`src/styles/native-${name}.css`,'utf8'))))])));
 const order=[...new Set(atoms(postcss.parse(canonical)))];
 // Keep rare source-specific rules absent from the union at the end, never discard them.
 for(const rules of sets.values())for(const rule of rules)if(!order.includes(rule))order.push(rule);
 const groups=[];
 for(const rule of order){const members=names.filter(name=>sets.get(name).has(rule));if(!members.length)continue;
  const key=members.join('|');const previous=groups.at(-1);
  if(previous?.key===key)previous.rules.push(rule);else groups.push({key,members,rules:[rule]});
 }
 const imports=Object.fromEntries(names.map(name=>[name,[]]));
 for(const group of groups){const css=group.rules.join('\n');const file=createHash('sha256').update(css).digest('hex').slice(0,16)+'.css';await writeFile(`${dir}/${file}`,css);for(const name of group.members)imports[name].push(file);}
 await writeFile(`${dir}/manifest.json`,JSON.stringify(imports,null,2));
}
