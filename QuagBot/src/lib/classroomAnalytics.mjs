import { isPracticeExamRequest } from './historySync.mjs';

// Classroom usage analytics for teachers. Everything here works on counts only: message text
// is read to classify it (is it a practice exam request?) and is never returned.

// The server always builds this many days; the dashboard narrows the view to 7 or 14 days
// in the browser, so changing the range never costs another round of AI service requests.
export const WINDOW_DAYS = 30;
export const RANGE_OPTIONS = [7, 14, 30];

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_CONVERSATIONS_PER_STUDENT = 40;
// A practice exam the bot declined to write (too little conversation) is not an exam.
const DECLINED_EXAM = /"isValid"\s*:\s*false|Could not generate practice exam/i;
const ROLE_ORDER = { user: 0, assistant: 1 };

export function resolveTimeZone(value) {
  if (typeof value !== 'string' || !value || value.length > 64) return 'UTC';
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value });
    return value;
  } catch {
    return 'UTC';
  }
}

// Returns a function that maps a timestamp (ms) to its calendar day, "YYYY-MM-DD", in the zone.
export function dayFormatter(timeZone) {
  const format = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
  return (ms) => {
    const parts = format.formatToParts(ms);
    const part = (type) => parts.find((item) => item.type === type).value;
    return `${part('year')}-${part('month')}-${part('day')}`;
  };
}

// The last `count` calendar days ending today, oldest first. Stepping back through the calendar
// (not by 24 hours) keeps days from repeating or being skipped when the clocks change.
export function lastDayKeys(count, now, timeZone) {
  const [year, month, day] = dayFormatter(timeZone)(now).split('-').map(Number);
  return Array.from({ length: count }, (_, index) =>
    new Date(Date.UTC(year, month - 1, day - (count - 1 - index))).toISOString().slice(0, 10));
}

function chronological(records) {
  return records
    .map((record) => ({ record, time: Date.parse(record.created_at) }))
    .filter(({ time }) => Number.isFinite(time))
    .sort((a, b) => a.time - b.time || (ROLE_ORDER[a.record.role] ?? 2) - (ROLE_ORDER[b.record.role] ?? 2));
}

// Adds one conversation's student messages and practice exams into `messages` and `exams`
// (arrays with one slot per day). A practice exam counts on the day it was requested, once
// the bot has answered with a finished exam. Returns the time of the latest counted message.
export function tallyConversation(records, { dayIndex, dayOf, messages, exams }) {
  let latest = 0;
  let waitingForExam = null;
  for (const { record, time } of chronological(records)) {
    if (record.role === 'user') {
      waitingForExam = null;
      if (!record.content?.trim()) continue;
      const slot = dayIndex.get(dayOf(time));
      if (slot === undefined) continue;
      messages[slot] += 1;
      latest = Math.max(latest, time);
      if (isPracticeExamRequest(record.content)) waitingForExam = slot;
    } else if (waitingForExam !== null) {
      const finished = record.status === 'completed' && record.content?.trim() && !DECLINED_EXAM.test(record.content);
      if (finished) exams[waitingForExam] += 1;
      waitingForExam = null;
    }
  }
  return latest;
}

export async function mapLimit(items, limit, task) {
  const results = new Array(items.length);
  let next = 0;
  async function worker() {
    while (next < items.length) {
      const index = next++;
      results[index] = await task(items[index], index);
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
}

// Loads one student's recent conversations and messages through the two injected readers.
// `partial` is true when some conversations were left out to keep the request affordable.
export async function collectStudentActivity({ listConversations, listMessages, now, concurrency = 3 }) {
  const cutoff = now - (WINDOW_DAYS + 1) * DAY_MS;
  const recent = (await listConversations())
    .filter((chat) => (Date.parse(chat.updated_at ?? chat.created_at) || 0) >= cutoff)
    .sort((a, b) => (Date.parse(b.updated_at ?? b.created_at) || 0) - (Date.parse(a.updated_at ?? a.created_at) || 0));
    const conversations = recent.slice(0, MAX_CONVERSATIONS_PER_STUDENT);
  const loaded = await mapLimit(conversations, concurrency, async (chat) => ({
    created_at: chat.created_at,
    records: await listMessages(chat.id),
  }));
  return { conversations: loaded, partial: recent.length > conversations.length };
}

// Builds the analytics payload from each student's loaded activity. A student whose activity
// is null could not be loaded; they stay on the roster, flagged `unavailable`, with zero counts.
export function buildClassroomAnalytics({ students, now, timeZone }) {
  const zone = resolveTimeZone(timeZone);
  const dayOf = dayFormatter(zone);
  const days = lastDayKeys(WINDOW_DAYS, now, zone);
  const dayIndex = new Map(days.map((day, index) => [day, index]));
  const empty = () => new Array(days.length).fill(0);

  const rows = students.map(({ id, name, activity }) => {
    const messages = empty();
    const exams = empty();
    const chats = empty();
    let latest = 0;
    for (const conversation of activity?.conversations ?? []) {
      const started = Date.parse(conversation.created_at);
      const startSlot = Number.isFinite(started) ? dayIndex.get(dayOf(started)) : undefined;
      if (startSlot !== undefined) chats[startSlot] += 1;
      latest = Math.max(latest, tallyConversation(conversation.records, { dayIndex, dayOf, messages, exams }));
    }
    return {
      id,
      name,
      messages,
      exams,
      chats,
      lastActiveAt: latest ? new Date(latest).toISOString() : null,
      unavailable: !activity,
    };
  });

  return {
    timeZone: zone,
    days,
    students: rows,
    partial: students.some(({ activity }) => activity?.partial),
  };
}

const sum = (values) => values.reduce((total, value) => total + value, 0);

// Narrows the analytics to the last `range` days and works out the dashboard totals.
export function summarizeAnalytics(analytics, range) {
  const size = Math.min(Math.max(Math.trunc(range) || WINDOW_DAYS, 1), analytics.days.length);
  const from = analytics.days.length - size;
  const days = analytics.days.slice(from);

  const students = analytics.students.map((student) => {
    const messages = student.messages.slice(from);
    const exams = student.exams.slice(from);
    const chats = student.chats.slice(from);
    return { ...student, messages, exams, chats, totalMessages: sum(messages), totalExams: sum(exams), totalChats: sum(chats) };
  }).sort((a, b) => b.totalMessages - a.totalMessages || String(a.name).localeCompare(String(b.name)));

  const perDay = days.map((day, index) => ({
    day,
    messages: sum(students.map((student) => student.messages[index])),
    exams: sum(students.map((student) => student.exams[index])),
    chats: sum(students.map((student) => student.chats[index])),
    activeStudents: students.filter((student) => student.messages[index] > 0).length,
  }));

  const busiest = perDay.reduce((best, entry) => (entry.messages > (best?.messages ?? 0) ? entry : best), null);

  return {
    days,
    students,
    perDay,
    totals: {
      students: students.length,
      activeStudents: students.filter((student) => student.totalMessages > 0).length,
      messages: sum(perDay.map((entry) => entry.messages)),
      exams: sum(perDay.map((entry) => entry.exams)),
      chats: sum(perDay.map((entry) => entry.chats)),
    },
    busiest,
    unavailableStudents: students.filter((student) => student.unavailable).length,
  };
}
