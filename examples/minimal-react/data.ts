import { validateCollection, type TextCollection } from 'structured-text';

export const collection: TextCollection = validateCollection({
  version: 1,
  entities: [{id: 'team', name: '团队'}],
  items: [
    {
      id: 'article', kind: 'article', title: '发布说明',
      topics: [], entityIds: [], times: {},
      content: { structure: 'sequence', blocks: [
        { id: 'p1', kind: 'paragraph', entityIds: ['team'], topics: ['发布'], times: { real_time: {kind: 'point', at: 1780444800000} }, parts: [{ type: 'text', text: '详见来源。' }] },
      ] },
    },
    {
      id: 'source', kind: 'article', title: '原始记录',
      topics: [], entityIds: [], times: {},
      content: { structure: 'sequence', blocks: [
        { id: 'p1', kind: 'paragraph', entityIds: ['team'], topics: ['发布'], times: { real_time: {kind: 'point', at: 1780444800000} }, parts: [{ type: 'text', text: '原始证据。' }] },
      ] },
    },
    {
      id: 'chat', kind: 'thread', title: '方案讨论',
      topics: [], entityIds: [], times: {},
      content: { structure: 'tree', activeLeafId: 'a', blocks: [
        { id: 'q', kind: 'message', role: 'user', topics: ['发布'], entityIds: ['team'],
          times: { created_time: { kind: 'point', at: 1780444800000 } },
          parts: [{ type: 'text', text: '如何发布？' }] },
        { id: 'a', parentId: 'q', kind: 'message', role: 'assistant', topics: ['发布'], entityIds: ['team'],
          times: { created_time: { kind: 'point', at: 1780444860000 } },
          parts: [{ type: 'text', text: '先小范围发布。' }] },
        { id: 'b', parentId: 'q', kind: 'message', role: 'assistant', topics: ['发布'], entityIds: ['team'],
          times: { created_time: { kind: 'point', at: 1780444920000 } },
          parts: [{ type: 'text', text: '另一分支：先内部验证。' }] },
      ] },
    },
    {
      id: 'launch', kind: 'event', title: '发布',
      topics: ['产品'], entityIds: ['team'],
      times: { real_time: { kind: 'point', at: 1780444800000 } },
      content: { structure: 'sequence', blocks: [
        { id: 'body', kind: 'event', parts: [{ type: 'text', text: '开始发布。' }] },
      ] },
    },
    {
      id: 'review', kind: 'event', title: '观察期',
      topics: ['产品'], entityIds: ['team'],
      times: { real_time: { kind: 'interval', start: 1780444800000, end: 1780531200000 } },
      content: { structure: 'sequence', blocks: [
        { id: 'body', kind: 'event', parts: [{ type: 'text', text: '收集反馈。' }] },
      ] },
    },
  ],
  citations: [{
    id: 'citation-1',
    anchor: { itemId: 'article', blockId: 'p1', partIndex: 0, range: { start: 2, end: 4 } },
    target: { kind: 'item', itemId: 'source' },
  }],
  relations: [{ id: 'r1', source: 'launch', target: 'review',
    kind: 'follows', directed: true, provenance: 'source' }],
});
