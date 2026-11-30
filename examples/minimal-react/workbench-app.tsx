import { useState } from 'react';
import { targetKey, type ScopeSpec } from 'structured-text';
import {
  TextProvider, TextScope, TextReader, TextCards, TextWorkbench,
  TimePlot, RelationGraph, OccurrenceTracks, useText, useTextScope,
  type WorkbenchView,
} from 'structured-text/react';
import 'structured-text/styles/reader.css';
import 'structured-text/styles/cards.css';
import 'structured-text/styles/time-plot.css';
import 'structured-text/styles/relation-graph.css';
import 'structured-text/styles/occurrence-tracks.css';
import 'structured-text/styles/workbench.css';
import './shell.css';
import { collection } from './data';

type Scene = 'article' | 'chat' | 'events';
const scenes: Record<Scene, string> = {article: '文章', chat: '聊天', events: '事件'};

function Controls() {
  const {selection, select} = useText();
  const {filter, setFilter, targets} = useTextScope({branches: 'all'});
  return <div className="demo-controls">
    <label>共享搜索 <input aria-label="共享搜索" value={filter.query ?? ''}
      onChange={event => setFilter({...filter, query:event.target.value})}/></label>
    <button onClick={() => setFilter({})}>清除筛选</button>
    <button onClick={() => select(null)}>清除选择</button>
    <span>范围内 {targets.length} 个对象</span>
    <output aria-label="当前选择">{selection ? targetKey(selection) : '未选择'}</output>
  </div>;
}

function Views({scene}: {scene: Scene}) {
  const [reading, setReading] = useState<'reader' | 'cards'>('reader');
  const clock = scene === 'chat' ? 'created_time' : 'real_time';
  const views: WorkbenchView[] = [
    {id:'graph', title:'关系', content:<RelationGraph
      edges={scene === 'article' ? 'citations' : scene === 'chat' ? 'parent' : 'relations'}
      layout="layered"/>},
    {id:'time', title:'时间', content:<TimePlot mode="timeline" timeField={clock}/>},
    {id:'tracks', title:'实体分布', content:<OccurrenceTracks category={{field:'entities'}}/>},
  ];
  return <>
    <Controls/>
    <div className="demo-controls">
      <button aria-pressed={reading === 'reader'} onClick={() => setReading('reader')}>原文阅读</button>
      <button aria-pressed={reading === 'cards'} onClick={() => setReading('cards')}>翻页卡片</button>
    </div>
    <TextWorkbench height={720} reader={reading === 'reader'
      ? <TextReader presentation={scene === 'chat' ? 'conversation' : 'document'}/>
      : <TextCards arrangement="paged" detail="full"/>} views={views}/>
  </>;
}

export default function App() {
  const [scene, setScene] = useState<Scene>('article');
  const scope: ScopeSpec = scene === 'events'
    ? {level:'items', itemIds:['launch','review']}
    : {level:'blocks', itemId:scene};
  return <main className="demo-shell">
    <h1>Structured Text · 最小 React 接入</h1>
    <p>同一份 TextCollection；同一 Provider 共享选择与分支，同一 Scope 共享筛选。</p>
    <nav className="demo-controls" aria-label="场景">
      {(Object.keys(scenes) as Scene[]).map(value => <button key={value}
        aria-pressed={scene === value} onClick={() => setScene(value)}>{scenes[value]}</button>)}
    </nav>
    <TextProvider data={collection}>
      <TextScope {...scope}><Views scene={scene}/></TextScope>
    </TextProvider>
  </main>;
}
