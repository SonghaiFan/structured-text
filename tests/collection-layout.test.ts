import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createTimeScale} from '../src/native/narrative/components/features/narrative/shared/visualization-utils';
import {createExportDemo} from './fixtures/chatgpt-export';
import {selectItems} from '../src/collection/selectors';
test('short timelines retain readable ticks within the actual domain',()=>{
 for(const span of [0,60000,5*86400000,7*86400000]){
  const start=new Date('2025-11-01T02:30:00Z'),end=new Date(+start+span);
  const scale=createTimeScale(600,[start,end]);const ticks=scale.ticks();
  assert.ok(ticks.length>0);assert.ok(ticks.every(t=>+t>=+start&&+t<=+end));
  assert.ok(ticks.map(scale.tickFormat()).some(Boolean));
 }
});
test('export demo exercises resumed-thread ordering without changing identity or branch endpoints',()=>{
 const data=createExportDemo();
 const created=selectItems(data,'','','created_time'),updated=selectItems(data,'','','updated_time');
 assert.notEqual(created[0].id,updated[0].id);assert.equal(updated[0].id,'demo-export-1');
 assert.deepEqual(new Set(created.map(i=>i.id)),new Set(updated.map(i=>i.id)));
});
