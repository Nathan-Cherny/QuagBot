import assert from 'node:assert/strict';
import test from 'node:test';
import {
  addConversationClasses, createScopedConversation, getClassConversationIds, listClassConversations,
} from '../src/lib/class-chat.mjs';
import { assertTeacherCanView } from '../src/lib/teacherAccess.js';
import { mergeConversationCatalog } from '../src/lib/historySync.mjs';

const studentId = '00000000-0000-4000-8000-000000000001';
const classId = '00000000-0000-4000-8000-000000000002';
const otherClassId = '00000000-0000-4000-8000-000000000003';
const links = [
  { student_id: studentId, class_id: classId, conversation_id: 'class-chat' },
  { student_id: studentId, class_id: otherClassId, conversation_id: 'other-class-chat' },
];

// Model query filtering and storage failures. Live RLS needs the migration and real accounts.
function database({ member = true, owner = true, readError = null, saveError = null } = {}) {
  const writes = [];
  const db = {
    writes,
    async rpc(name) {
      return { data: name === 'is_classroom_owner' ? owner : true, error: null };
    },
    from(table) {
      const filters = [];
      const query = {
        select() { return query; },
        eq(key, value) { filters.push([key, value]); return query; },
        async maybeSingle() { return { data: member ? { class_id: classId } : null, error: readError }; },
        async insert(row) { writes.push(row); return { error: saveError }; },
        then(resolve, reject) {
          const data = links.filter((row) => filters.every(([key, value]) => row[key] === value));
          assert.equal(table, 'classroom_conversations');
          return Promise.resolve({ data, error: readError }).then(resolve, reject);
        },
      };
      return query;
    },
  };
  return db;
}

test('Personal creation uses AI Infra directly and does not create a class link', async () => {
  const db = database();
  const create = async (input) => {
    assert.equal(input.userId, studentId);
    return { id: 'personal-chat' };
  };
  assert.deepEqual(await createScopedConversation(db, { userId: studentId, title: 'Personal' }, { create }),
    { id: 'personal-chat' });
  assert.deepEqual(db.writes, []);
});

test('Class creation saves the authenticated student and selected class before returning', async () => {
  const db = database();
  const result = await createScopedConversation(db, { userId: studentId, classId, title: 'Yorktown' },
    { create: async () => ({ id: 'new-class-chat' }) });
  assert.deepEqual(result, { id: 'new-class-chat' });
  assert.deepEqual(db.writes, [{ student_id: studentId, class_id: classId, conversation_id: result.id }]);
});

test('invalid classes, missing membership and membership read failures cannot create AI conversations', async () => {
  const create = () => assert.fail('AI creation must follow membership validation');
  await assert.rejects(createScopedConversation(database(), { userId: studentId, classId: {} }, { create }), { status: 400 });
  await assert.rejects(createScopedConversation(database({ member: false }), { userId: studentId, classId }, { create }), { status: 403 });
  await assert.rejects(createScopedConversation(database({ readError: {} }), { userId: studentId, classId }, { create }), { status: 503 });
});

test('a failed class association attempts cleanup and returns an error instead of a usable chat ID', async () => {
  const removed = [];
  await assert.rejects(createScopedConversation(database({ saveError: {} }), { userId: studentId, classId }, {
    create: async () => ({ id: 'orphan' }),
    remove: async (input) => { removed.push(input); },
  }), { status: 503 });
  assert.deepEqual(removed, [{ userId: studentId, conversationId: 'orphan' }]);
});

test('teacher lists exclude Personal, legacy and other-class chats for the same student', async () => {
  const result = await listClassConversations(database(), { classId, studentId }, async ({ userId }) => {
    assert.equal(userId, studentId);
    return ['personal-chat', 'legacy-chat', 'class-chat', 'other-class-chat'].map((id) => ({ id }));
  });
  assert.deepEqual(result, [{ id: 'class-chat' }]);
  const allowed = await getClassConversationIds(database(), { classId, studentId });
  assert.equal(allowed.has('personal-chat'), false);
  assert.equal(allowed.has('other-class-chat'), false);
});

test('empty classes do not read AI history and database failures fail closed', async () => {
  const list = () => assert.fail('No AI read without class links');
  assert.deepEqual(await listClassConversations(database(), {
    classId, studentId: '00000000-0000-4000-8000-000000000004',
  }, list), []);
  await assert.rejects(listClassConversations(database({ readError: {} }), { classId, studentId }, list), { status: 503 });
});

test('a teacher must own the requested class and the student must still belong to it', async () => {
  await assertTeacherCanView(database(), studentId, classId);
  await assert.rejects(assertTeacherCanView(database(), studentId, null), { status: 400 });
  await assert.rejects(assertTeacherCanView(database({ owner: false }), studentId, classId), { status: 404 });
  await assert.rejects(assertTeacherCanView(database({ member: false }), studentId, classId), { status: 404 });
});

test('scope survives catalog refresh and legacy chats restore as Personal', async () => {
  const catalog = await addConversationClasses(database(), studentId, [
    { id: 'class-chat', title: 'Class' }, { id: 'legacy-chat', title: 'Personal' },
  ]);
  const merged = mergeConversationCatalog([], catalog);
  assert.equal(merged.find(({ backendConversationId }) => backendConversationId === 'class-chat').classId, classId);
  assert.equal(merged.find(({ backendConversationId }) => backendConversationId === 'legacy-chat').classId, null);
});
