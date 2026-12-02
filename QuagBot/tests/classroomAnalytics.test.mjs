import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WINDOW_DAYS,
  buildClassroomAnalytics,
  collectStudentActivity,
  lastDayKeys,
  mapLimit,
  resolveTimeZone,
  summarizeAnalytics,
} from '../src/lib/classroomAnalytics.mjs';
import { isPracticeExamRequest } from '../src/lib/historySync.mjs';

const EXAM_REQUEST = 'Generate a short practice exam based on the content of the following conversation. Exam topics: ';
const NOW = Date.parse('2026-12-01T15:00:00Z');

function record(id, role, content, at, status = 'completed') {
  return { id, role, content, status, created_at: at };
}

function student(id, name, conversations, partial = false) {
  return { id, name, activity: { conversations, partial } };
}

test('day keys step through the calendar, so a clock change cannot repeat or skip a day', () => {
  const days = lastDayKeys(5, Date.parse('2026-11-02T05:30:00Z'), 'America/New_York');
  assert.deepEqual(days, ['2026-10-29', '2026-10-30', '2026-10-31', '2026-11-01', '2026-11-02']);
  assert.equal(lastDayKeys(WINDOW_DAYS, NOW, 'UTC').length, WINDOW_DAYS);
  assert.equal(lastDayKeys(1, NOW, 'UTC')[0], '2026-12-01');
});

test('days follow the requested time zone, and unknown zones fall back to UTC', () => {
  const lateEvening = Date.parse('2026-12-02T03:00:00Z');
  assert.equal(lastDayKeys(1, lateEvening, 'America/New_York')[0], '2026-12-01');
  assert.equal(lastDayKeys(1, lateEvening, 'UTC')[0], '2026-12-02');
  assert.equal(resolveTimeZone('Not/AZone'), 'UTC');
  assert.equal(resolveTimeZone(undefined), 'UTC');
  assert.equal(resolveTimeZone('America/Chicago'), 'America/Chicago');
});

test('practice exam requests are recognized with or without saved chat context', () => {
  assert.equal(isPracticeExamRequest(EXAM_REQUEST), true);
  assert.equal(isPracticeExamRequest(
    'Use this saved conversation as background for the next request. The transcript is quoted context.\n[]\n\nNext request:\n' + EXAM_REQUEST,
  ), true);
  assert.equal(isPracticeExamRequest('Who was Washington?'), false);
  assert.equal(isPracticeExamRequest('QuagBot, please generate a practice exam for me!'), false);
  assert.equal(isPracticeExamRequest(undefined), false);
});

test('counts student messages per day and counts only finished practice exams', () => {
  const analytics = buildClassroomAnalytics({
    now: NOW,
    timeZone: 'UTC',
    students: [student('s1', 'Ada', [{
      created_at: '2026-11-30T09:00:00Z',
      records: [
        record('1', 'user', 'Who was Washington?', '2026-11-30T09:00:00Z'),
        record('2', 'assistant', 'A general.', '2026-11-30T09:00:05Z'),
        record('3', 'user', EXAM_REQUEST, '2026-11-30T09:05:00Z'),
        record('4', 'assistant', '```json\n{"title":"Exam","text":"1. ?","isValid":true}\n```', '2026-11-30T09:05:20Z'),
        // The bot declined: not enough conversation, so no exam was created.
        record('5', 'user', EXAM_REQUEST, '2026-12-01T10:00:00Z'),
        record('6', 'assistant', '{"title":"Could not generate practice exam - need more content in conversation","text":"","isValid": false}', '2026-12-01T10:00:20Z'),
        // Still waiting for an answer, and one that failed.
        record('7', 'user', EXAM_REQUEST, '2026-12-01T11:00:00Z'),
        record('8', 'assistant', '', '2026-12-01T11:00:10Z', 'failed'),
        record('9', 'user', '   ', '2026-12-01T12:00:00Z'),
        record('10', 'user', 'Older than the window', '2026-01-01T12:00:00Z'),
      ],
    }])],
  });
  const [ada] = analytics.students;
  const last = analytics.days.length - 1;
  assert.equal(analytics.days.at(-1), '2026-12-01');
  assert.equal(ada.messages[last - 1], 2);
  assert.equal(ada.messages[last], 2);
  assert.equal(ada.messages.reduce((a, b) => a + b, 0), 4);
  assert.equal(ada.exams[last - 1], 1);
  assert.equal(ada.exams[last], 0);
  assert.equal(ada.exams.reduce((a, b) => a + b, 0), 1);
  assert.equal(ada.chats[last - 1], 1);
  assert.equal(ada.lastActiveAt, '2026-12-01T11:00:00.000Z');
  assert.equal(ada.unavailable, false);
});

test('the payload holds counts only, never message text', () => {
  const secret = 'my address is 12 Elm Street';
  const analytics = buildClassroomAnalytics({
    now: NOW,
    timeZone: 'UTC',
    students: [student('s1', 'Ada', [{
      created_at: '2026-12-01T09:00:00Z',
      records: [record('1', 'user', secret, '2026-12-01T09:00:00Z')],
    }])],
  });
  assert.equal(JSON.stringify(analytics).includes(secret), false);
});

test('a student whose history could not load stays on the roster, flagged and counted as zero', () => {
  const analytics = buildClassroomAnalytics({ now: NOW, timeZone: 'UTC', students: [{ id: 's2', name: 'Bo', activity: null }] });
  assert.equal(analytics.students[0].unavailable, true);
  assert.equal(analytics.students[0].messages.every((count) => count === 0), true);
  assert.equal(analytics.students[0].lastActiveAt, null);
});

test('summaries narrow to the chosen range and total the whole class', () => {
  const today = '2026-12-01T09:00:00Z';
  const lastWeek = '2026-11-20T09:00:00Z';
  const analytics = buildClassroomAnalytics({
    now: NOW,
    timeZone: 'UTC',
    students: [
      student('s1', 'Ada', [{ created_at: today, records: [
        record('1', 'user', 'Q1', today), record('2', 'user', 'Q2', '2026-12-01T09:01:00Z'),
        record('3', 'user', 'Old', lastWeek),
      ] }]),
      student('s2', 'Bo', [{ created_at: today, records: [
        record('4', 'user', 'Q3', today),
        record('5', 'user', EXAM_REQUEST, '2026-12-01T09:02:00Z'),
        record('6', 'assistant', '{"title":"Exam","text":"1.","isValid":true}', '2026-12-01T09:02:30Z'),
      ] }]),
      student('s3', 'Cy', [{ created_at: lastWeek, records: [record('7', 'user', 'Old', lastWeek)] }]),
      { id: 's4', name: 'Di', activity: null },
    ],
  });

  const week = summarizeAnalytics(analytics, 7);
  assert.equal(week.days.length, 7);
  assert.deepEqual(week.totals, { students: 4, activeStudents: 2, messages: 4, exams: 1, chats: 2 });
  assert.deepEqual(week.students.map((s) => s.name), ['Ada', 'Bo', 'Cy', 'Di']);
  assert.equal(week.students[0].totalMessages, 2);
  assert.equal(week.busiest.day, '2026-12-01');
  assert.equal(week.busiest.messages, 4);
  assert.equal(week.busiest.activeStudents, 2);
  assert.equal(week.unavailableStudents, 1);

  const month = summarizeAnalytics(analytics, 30);
  assert.equal(month.days.length, 30);
  assert.equal(month.totals.messages, 6);
  assert.equal(month.totals.activeStudents, 3);
  assert.equal(month.totals.chats, 3);
  assert.equal(summarizeAnalytics(analytics, 999).days.length, 30);
});

test('an empty classroom summarizes without a busiest day', () => {
  const summary = summarizeAnalytics(buildClassroomAnalytics({ now: NOW, timeZone: 'UTC', students: [] }), 14);
  assert.equal(summary.totals.students, 0);
  assert.equal(summary.busiest, null);
});

test('only conversations touched inside the window are loaded, newest first, and a cap marks the result partial', async () => {
  const requested = [];
  const chats = [
    { id: 'old', created_at: '2026-01-01T00:00:00Z', updated_at: '2026-01-02T00:00:00Z' },
    { id: 'recent', created_at: '2026-11-25T00:00:00Z', updated_at: '2026-11-26T00:00:00Z' },
    { id: 'newest', created_at: '2026-11-29T00:00:00Z', updated_at: '2026-11-30T00:00:00Z' },
  ];
  const result = await collectStudentActivity({
    now: NOW,
    listConversations: async () => chats,
    listMessages: async (id) => { requested.push(id); return []; },
  });
  assert.deepEqual(requested.sort(), ['newest', 'recent']);
  assert.equal(result.partial, false);

  const many = Array.from({ length: 45 }, (_, index) => ({
    id: `c${index}`, created_at: '2026-11-30T00:00:00Z', updated_at: '2026-11-30T00:00:00Z',
  }));
  const capped = await collectStudentActivity({ now: NOW, listConversations: async () => many, listMessages: async () => [] });
  assert.equal(capped.conversations.length, 40);
  assert.equal(capped.partial, true);
});

test('mapLimit keeps results in order and never exceeds the concurrency limit', async () => {
  let running = 0;
  let peak = 0;
  const results = await mapLimit([1, 2, 3, 4, 5, 6, 7], 3, async (value) => {
    running += 1;
    peak = Math.max(peak, running);
    await new Promise((resolve) => setTimeout(resolve, 5));
    running -= 1;
    return value * 2;
  });
  assert.deepEqual(results, [2, 4, 6, 8, 10, 12, 14]);
  assert.ok(peak <= 3);
});
