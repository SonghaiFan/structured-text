import {useState} from 'react';
import {OccurrenceTracks} from 'structured-text/react';
import 'structured-text/styles/occurrence-tracks.css';
import {mountComponent,type Scene} from './component-demo';
function View({scene}:{scene:Scene}){const [mode,setMode]=useState<'order'|'time'>('order');return <><div className="demo-controls">{(["order", "time"] as const).map(value=><button key={value} aria-pressed={mode===value} onClick={()=>setMode(value)}>{value}</button>)}</div><OccurrenceTracks category={{field:'entities'}} {...(mode==='time'?{axis:'time',timeField:scene==='chat'?'created_time':'real_time'}:{order:'source'})}/></>;}
mountComponent(View,'OccurrenceTracks');
