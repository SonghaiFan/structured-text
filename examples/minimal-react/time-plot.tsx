import {useState} from 'react';
import {TimePlot} from 'structured-text/react';
import 'structured-text/styles/time-plot.css';
import {mountComponent,type Scene} from './component-demo';
function View({scene}:{scene:Scene}){const [mode,setMode]=useState<'timeline'|'topics'|'sequence'>('timeline');return <><div className="demo-controls">{(["timeline", "topics", "sequence"] as const).map(value=><button key={value} aria-pressed={mode===value} onClick={()=>setMode(value)}>{value}</button>)}</div><TimePlot timeField={scene==='chat'?'created_time':'real_time'} {...(mode==='sequence'?{mode:'sequence',order:'source'}:{mode:'timeline',groupBy:mode==='topics'?{field:'topics'}:undefined})}/></>;}
mountComponent(View,'TimePlot');
