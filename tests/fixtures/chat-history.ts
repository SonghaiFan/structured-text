import type { ChatHistory, ChatThread } from '../../src/adapters/chat/history';
import type { ChatMessage } from '../../src/adapters/chat/model';

// Authored fixtures, not copied from any account. All normalized dates are epoch ms.
const stories: [string, string[], string, string, string, string][] = [
  ['Design a reading workspace', ['Design', 'Reading'], '2026-09-08T09:00:00Z', '2026-11-05T10:00:00Z', 'How can a reader keep their place when switching to a graph?', 'Keep the selected passage stable. Use the same selection ID in both views, and restore the reading position when the reader returns.'],
  ['Plan a coastal weekend', ['Travel', 'Photography'], '2026-09-12T12:00:00Z', '2026-09-12T12:20:00Z', 'Sketch a relaxed two-day coastal trip with time for photos.', 'Day one: a short walk and sunset by the water. Day two: a morning lookout and a slow return. Leave gaps between activities.'],
  ['Reading notes', ['Reading', 'Research'], '2026-09-18T08:00:00Z', '2026-09-19T08:15:00Z', 'Help me organize notes on how people navigate long documents.', 'Separate observations, interpretations, and open questions. Link each observation back to its passage so you can inspect the evidence.'],
  ['时间线上的重叠事件', ['Visualization', 'Design'], '2026-09-22T03:00:00Z', '2026-10-20T05:30:00Z', '同一天有很多聊天，时间线上怎么避免重叠？', '保留真实的横向时间位置，用不同的行分开展示。选择一个话题后缩小范围，仍然保留选中的线程。'],
  ['A small herb garden', ['Home', 'Planning'], '2026-10-02T07:00:00Z', '2026-10-02T07:12:00Z', 'I have three pots and a sunny windowsill. Help me make a simple plan.', 'Start with three clearly labelled pots. Record planting dates and observations in a short weekly note. Adjust the plan based on what you observe.'],
  ['Photo journal layout', ['Photography', 'Design'], '2026-10-08T09:00:00Z', '2026-10-10T09:40:00Z', 'How should a photo journal combine captions and a route?', 'Let the photos lead the reading order. Show a small route overview alongside them, with shared selection between each stop and its photograph.'],
  ['Compare graph layouts', ['Visualization', 'Research'], '2026-10-14T06:00:00Z', '2026-10-15T06:45:00Z', 'Compare a force graph with a chronological layout.', 'A force graph emphasizes connections. A chronological layout makes timing explicit. Compare them using the same nodes and selection, with a clear explanation of what position means.'],
  ['Reading notes', ['Reading'], '2026-10-18T08:00:00Z', '2026-10-18T08:25:00Z', 'Summarize my fictional notes about a story set in a library.', 'The story follows a librarian tracing notes left in returned books. Its recurring themes are memory, interpretation, and the connections readers make between stories.'],
  ['Prepare interview questions', ['Research', 'Planning'], '2026-10-22T02:00:00Z', '2026-10-23T02:30:00Z', 'Draft questions about finding an older conversation.', 'Ask participants to recall a recent search, describe what they remembered, and show where they looked first. Follow up on titles, dates, and topics without suggesting a preferred method.'],
  ['Organize a recipe collection', ['Home', 'Design'], '2026-10-26T10:00:00Z', '2026-10-27T10:15:00Z', 'Could a recipe collection use several overlapping categories?', 'Yes. A recipe can belong to a meal type, ingredient group, and preparation style. Treat these as independent labels so filtering does not force every recipe into one folder.'],
  ['Prototype topic filters', ['Visualization', 'Design'], '2026-11-01T09:00:00Z', '2026-11-02T09:30:00Z', 'Should a thread be allowed to have multiple topics?', 'Yes. A conversation about a photo journal can connect photography and design. Show shared-topic relationships as label overlap, without implying that one conversation caused another.'],
  ['Review the research plan', ['Research', 'Planning'], '2026-11-03T04:00:00Z', '2026-11-05T10:00:00Z', 'What should I check before comparing the two interfaces?', 'Keep the underlying data and tasks consistent. Record what each layout helps people find, and distinguish observed behavior from your interpretation.'],
];

export function createDemoHistory(): ChatHistory {
  const threads: ChatThread[] = stories.map(([title, topics, start, end, prompt, answer], i) => {
    const id = `demo-thread-${i + 1}`;
    const createdAt = Date.parse(start), updatedAt = Date.parse(end);
    const message = (suffix: string, role: string, text: string, time: number, parentId?: string): ChatMessage => ({
      id: `${id}-${suffix}`, role, parentId, createdAt: time,
      parts: [{ type: 'text', text, raw: null }], raw: null,
    });
    const first = message('user', 'user', prompt, createdAt);
    const reply = message('assistant', 'assistant', answer, createdAt + 60_000, first.id);
    const follow = message('follow-up', 'user', 'Can you turn that into a concrete next step?', updatedAt - 60_000, reply.id);
    const last = message('next-step', 'assistant', 'Make one small example using the ideas above, then compare it with the original question. Write down what the example clarifies and what remains unresolved.', updatedAt, follow.id);
    const messages = [first, reply, follow, last];
    if (i === 0) messages.push(message('alternative', 'assistant', 'An alternative is a split view: keep the text visible and move only the graph camera when a passage is selected.', createdAt + 90_000, first.id));
    return { id, title, topics: [...topics], createdAt, updatedAt,
      conversation: { id, title, format: 'openai-chat', messages, activeLeafId: last.id, warnings: [] } };
  });
  threads.push({ id: 'demo-metadata-only', title: 'A thread with details not loaded', topics: ['Planning'], createdAt: Date.parse('2026-10-12T12:00:00Z'), updatedAt: Date.parse('2026-10-12T12:00:00Z') });
  threads.push({ id: 'demo-unknown-time', title: 'A note without dates or topics', topics: [] });
  return { threads, warnings: [] };
}
