import {useState} from 'react';
import {TextCards} from 'structured-text/react';
import 'structured-text/styles/cards.css';
import {mountComponent,type Scene} from './component-demo';
function View({scene}:{scene:Scene}){const [mode,setMode]=useState<'grid'|'list'|'paged'>('grid');return <><div className="demo-controls">{(["grid", "list", "paged"] as const).map(value=><button key={value} aria-pressed={mode===value} onClick={()=>setMode(value)}>{value}</button>)}</div><TextCards arrangement={mode} detail="full"/></>;}
mountComponent(View,'TextCards');
