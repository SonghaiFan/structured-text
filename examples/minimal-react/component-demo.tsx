import {useState, type ComponentType} from 'react';
import {createRoot} from 'react-dom/client';
import {TextProvider, TextScope, useText, useTextScope} from 'structured-text/react';
import {collection} from './data';
import './shell.css';
export type Scene = 'article'|'chat'|'events';
function Controls(){const {selection}=useText();const {filter,setFilter}=useTextScope({branches:'all'});return <div className="demo-controls"><input aria-label="共享搜索" value={filter.query??''} onChange={e=>setFilter({...filter,query:e.target.value})}/><output aria-label="当前选择">{JSON.stringify(selection)}</output></div>;}
export function mountComponent(View:ComponentType<{scene:Scene}>,title:string){
 function App(){const [scene,setScene]=useState<Scene>('article');return <main className="demo-shell"><h1>{title} · 独立接入</h1><nav className="demo-controls">{(['article','chat','events'] as const).map(s=><button key={s} onClick={()=>setScene(s)}>{s}</button>)}<a href="/">完整组合</a></nav><TextProvider data={collection}><TextScope {...(scene==='events'?{level:'items' as const,itemIds:['launch','review']}:{level:'blocks' as const,itemId:scene})}><Controls/><div style={{height:720}}><View scene={scene}/></div></TextScope></TextProvider></main>;}
 createRoot(document.getElementById('root')!).render(<App/>);
}
