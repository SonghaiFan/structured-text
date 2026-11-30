import {useState} from 'react';
import {RelationGraph} from 'structured-text/react';
import 'structured-text/styles/relation-graph.css';
import {mountComponent,type Scene} from './component-demo';
function View({scene}:{scene:Scene}){const [mode,setMode]=useState<'layered'|'force'>('layered');return <><div className="demo-controls">{(["layered", "force"] as const).map(value=><button key={value} aria-pressed={mode===value} onClick={()=>setMode(value)}>{value}</button>)}</div><RelationGraph edges={scene==='article'?'citations':scene==='chat'?'parent':'relations'} layout={mode}/></>;}
mountComponent(View,'RelationGraph');
