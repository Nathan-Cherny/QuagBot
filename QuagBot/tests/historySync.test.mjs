import test from 'node:test';
import assert from 'node:assert/strict';
import { addSavedChatContext, findMissingConversations, mergeConversationCatalog, restoreMessages } from '../src/lib/historySync.mjs';

const remote = { id: 'server-1', title: 'Washington', updated_at: '2026-11-03T12:00:00Z' };
const user = { id: 'u1', role: 'user', text: 'Who was Washington?' };
const local = { id: 'local-1', backendConversationId: remote.id, title: 'My title', renamed: true, content: [user], updatedAt: 0 };

test('history merges by backend ID while preserving local IDs, pending messages, titles', () => {
  const merged = mergeConversationCatalog([local], [remote]);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].id, local.id);
  assert.equal(merged[0].title, local.title);
  assert.deepEqual(merged[0].content, [user]);
  assert.equal(merged[0].updatedAt, Date.parse(remote.updated_at));
});

test('a fresh browser restores remote metadata without making up messages', () => {
  const merged = mergeConversationCatalog([], [remote]);
  assert.equal(merged[0].backendConversationId, remote.id);
  assert.equal(merged[0].title, remote.title);
  assert.deepEqual(merged[0].content, []);
  assert.deepEqual(mergeConversationCatalog(merged, [remote]), merged);
});

test('a stale history fetch preserves local practice chats and newly created AI conversations', () => {
  const practice = { id: 'old', title: 'Practice', content: [] };
  const created = { ...local, backendConversationId: 'new-server' };
  const merged = mergeConversationCatalog([practice, created], []);
  assert.deepEqual(merged, [practice, created]);
});

const records = [
  { id: 'u1', role: 'user', content: user.text, status: 'completed', created_at: '2026-11-03T12:00:00Z' },
  { id: 'a1', role: 'assistant', content: 'A general.', status: 'completed', created_at: '2026-11-03T12:00:01Z' },
];

test('restored messages are chronological and assistant roles render as QuagBot', () => {
  const restored = restoreMessages([...records].reverse());
  assert.deepEqual(restored.messages, [user, { id: 'a1', role: 'quagbot', text: 'A general.' }]);
  assert.equal(restored.pending, false);
});

test('failed or pending assistants are not displayed as successful answers', () => {
  const pendingRecords = [records[0], { ...records[1], status: 'pending' }];
  const submittedAt = Date.parse(records[1].created_at);
  const restored = restoreMessages(pendingRecords, [], submittedAt + 1000);
  assert.equal(restoreMessages(pendingRecords, [], submittedAt + 6 * 60 * 1000).pending, false);
  assert.deepEqual(restored.messages, [user]);
  assert.equal(restored.pending, true);
  assert.equal(restoreMessages([{ ...records[1], status: 'failed' }]).messages.length, 0);
});

test('unsent questions survive refresh, including a repeated question', () => {
  const cached = [user, { id: 'a-local', role: 'quagbot', text: 'A general.' }, { ...user, id: 'u2' }];
  assert.equal(restoreMessages(records, cached).messages.at(-1).id, 'u2');
  assert.deepEqual(restoreMessages(records, [user]).messages, restoreMessages(records).messages);
});

test('local fallback turns and unsent questions survive newer backend turns and repeated sync', () => {
  const offlineQuestion = { id: 'offline-u', role: 'user', text: 'Why?' };
  const fallback = { id: 'fallback', role: 'quagbot', text: 'A local practice answer.', source: 'local' };
  const unsent = { id: 'draft', role: 'user', text: 'Not sent yet' };
  const cached = [user, { id: 'local-answer', role: 'quagbot', text: 'A general.' }, offlineQuestion, fallback, unsent];
  const newer = [...records, { id: 'remote-next-u', role: 'user', content: 'From another device', status: 'completed', created_at: '2026-11-03T13:00:00Z' }];
  const result = restoreMessages(newer, cached);
  assert.ok(result.messages.some((item) => item.id === 'fallback'));
  assert.ok(result.messages.some((item) => item.id === 'offline-u'));
  assert.ok(result.messages.some((item) => item.id === 'draft'));
  assert.ok(result.messages.some((item) => item.id === 'remote-next-u'));
  assert.deepEqual(restoreMessages(newer, result.messages), result);
  assert.deepEqual(cached.at(-1), unsent);
});

test('matches backend explanation prompts while keeping the original local question', () => {
  const remoteText = 'Explain at a high-school level with relevant historical terms, supporting detail, and causes and effects. Keep facts and citations accurate.\n\nWho was Washington?';
  const enrichedRecords = [{ ...records[0], content: remoteText }, records[1]];
  const cached = [{ ...user, id: 'local-question', remoteText }];
  const restored = restoreMessages(enrichedRecords, cached);
  assert.equal(restored.messages.length, 2);
  assert.equal(restored.messages[0].text, user.text);
  assert.equal(restored.messages[0].id, 'local-question');
  assert.equal(restored.messages[0].backendMessageId, 'u1');
  assert.equal(restoreMessages(enrichedRecords).messages[0].text, user.text);
});

test('restores transformed practice-exam messages without exposing the generated prompt twice', () => {
  const prompt = 'Generate a short practice exam based on the content of the following conversation. Question settings';
  const question = { id: 'local-exam', role: 'user', text: 'QuagBot, please generate a practice exam for me!', remoteText: prompt };
  const record = { id: 'remote-exam', role: 'user', content: prompt, status: 'completed' };
  assert.equal(restoreMessages([record], [question]).messages.length, 1);
  assert.equal(restoreMessages([record]).messages[0].text, question.text);
});

test('empty or stale server results never erase cached messages', () => {
  const cached = [user, { id: 'fallback', role: 'quagbot', text: 'Local fallback' }, { id: 'unsent', role: 'user', text: 'Another question' }];
  assert.deepEqual(restoreMessages([], cached).messages, cached);
  assert.ok(restoreMessages(records.slice(0, 1), cached).messages.some((item) => item.id === 'fallback'));
});

test('locally hidden backend chats do not reappear during catalog synchronization', () => {
  const hidden = new Set([remote.id]);
  const other = { ...remote, id: 'other-server' };
  assert.deepEqual(mergeConversationCatalog([], [remote], hidden), []);
  assert.equal(mergeConversationCatalog([], [remote, other], hidden)[0].backendConversationId, other.id);
  assert.deepEqual([...hidden], [remote.id]);
});

test('continuing saved history supplies context while restoring only the new question', () => {
  const question = 'What did he do next?';
  const previous = [user, { id: 'a-local', role: 'quagbot', text: 'A general.' }];
  const outgoing = addSavedChatContext(question, previous);
  assert.ok(outgoing.includes(user.text));
  assert.ok(outgoing.includes(previous[1].text));
  assert.equal(addSavedChatContext(outgoing, previous), outgoing);
  const record = { ...records[0], id: 'next', content: outgoing };
  const cached = [...previous, { id: 'local-next', role: 'user', text: question, remoteText: outgoing }];
  assert.equal(restoreMessages([record]).messages[0].text, question);
  const restored = restoreMessages([record], cached).messages;
  assert.deepEqual(restored.slice(0, -1), previous);
  assert.equal(restored.at(-1).backendMessageId, 'next');
});

test('saved context fits the message limit and omits the welcome message', () => {
  const welcome = { id: 'welcome', role: 'quagbot', text: 'Hello!' };
  assert.equal(addSavedChatContext('Question', [welcome]), 'Question');
  const question = 'q'.repeat(18000);
  const outgoing = addSavedChatContext(question, [welcome, { ...user, text: 'x'.repeat(2500) }]);
  assert.ok(outgoing.length > question.length && outgoing.length <= 20000);
  assert.ok(outgoing.endsWith(question));
  assert.ok(!outgoing.includes(welcome.text));
});

test('restores PDF references from remote history with or without a local cache', () => {
  const documentId = '11111111-2222-4333-8444-555555555555';
  const citations = [{
    number: 1, document_id: documentId, filename: 'Notes.pdf',
    page_number: 7, section_name: 'The Stamp Act',
  }];
  const records = [
    { id: 'question', role: 'user', content: 'What did it tax?', document_id: documentId, status: 'completed' },
    { id: 'answer', role: 'assistant', content: 'Printed materials [1].', citations, status: 'completed' },
  ];
  const restored = restoreMessages(records).messages;
  assert.equal(restored[0].documentId, documentId);
  assert.deepEqual(restored[1].citations, citations);
  assert.deepEqual(restoreMessages(records, restored).messages, restored);
});

test('restores retrieved passages and match percentage into existing or fresh history', () => {
  const sources = [{
    document_id: 'source-id', filename: 'Notes.pdf', chunk_index: 0, page_number: 7,
    excerpt: 'Printed materials were taxed.', source_start_line: null, source_end_line: null,
  }];
  const records = [{
    id: 'answer', role: 'assistant', content: 'Printed materials.', status: 'completed',
    sources, retrieval_match_percent: 73,
  }];
  const result = restoreMessages(records).messages;
  assert.deepEqual(result, [{
    id: 'answer', role: 'quagbot', text: 'Printed materials.', sources, matchPercent: 73,
  }]);
  const cached = [{ id: 'local-answer', role: 'quagbot', text: 'Printed materials.' }];
  assert.deepEqual(restoreMessages(records, cached).messages, [{
    ...cached[0], backendMessageId: 'answer', sources, matchPercent: 73,
  }]);
});

test('cross-browser sync removes only absent conversations confirmed missing by the server', async () => {
  const browserOnly = { id: 'practice', content: [user] };
  const omitted = { ...local, id: 'omitted', backendConversationId: 'omitted' };
  const unavailable = { ...local, id: 'unavailable', backendConversationId: 'unavailable' };
  const listed = { ...local, id: 'listed', backendConversationId: 'listed' };
  const cached = [local, browserOnly, omitted, unavailable, listed];
  const catalog = [{ ...remote, id: 'listed' }];
  const checked = [];
  const missing = await findMissingConversations(cached, catalog, async (id) => {
    checked.push(id);
    if (id === remote.id) throw Object.assign(new Error('Missing'), { status: 404 });
    if (id === 'unavailable') throw Object.assign(new Error('Unavailable'), { status: 503 });
    return [];
  });

  assert.deepEqual(checked, [remote.id, 'omitted', 'unavailable']);
  assert.deepEqual([...missing], [remote.id]);
  assert.deepEqual(
    mergeConversationCatalog(cached, [...catalog, remote], missing).map(({ id }) => id),
    ['practice', 'omitted', 'unavailable', 'listed'],
  );
});
