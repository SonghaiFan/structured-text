import {lazy, Suspense, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {TextProvider, TextScope, TextReader} from 'structured-text/react';
import 'structured-text/styles/reader.css';
import './shell.css';
import {collection} from './data';
const Workbench = lazy(()=>import('./workbench-app'));
function ReaderExample() {
  const [scene, setScene] = useState<'article'|'chat'|'events'>('article');
  const [openWorkbench, setOpenWorkbench] = useState(false);
  if(openWorkbench) return <Suspense fallback={<p>加载工作台…</p>}><Workbench/></Suspense>;
  return <main className="demo-shell"><h1>TextReader · 按需接入</h1>
    <nav className="demo-controls">{(['article','chat','events'] as const).map(value =>
      <button key={value} onClick={()=>setScene(value)}>{value}</button>)}
      <button onClick={()=>setOpenWorkbench(true)}>按需加载完整工作台</button></nav>
    <TextProvider data={collection}><TextScope {...(scene==='events'
      ? {level:'items' as const,itemIds:['launch','review']}
      : {level:'blocks' as const,itemId:scene})}>
      <div style={{height:720}}><TextReader presentation={scene==='chat'?'conversation':'document'}/></div>
    </TextScope></TextProvider></main>;
}
createRoot(document.getElementById('root')!).render(<ReaderExample/>);
