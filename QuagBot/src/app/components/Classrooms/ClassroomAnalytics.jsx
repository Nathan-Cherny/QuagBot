'use client';

import { useEffect, useMemo, useState } from 'react';
import { fetchClassroomAnalytics } from '@/lib/api/teacherStudents';
import { RANGE_OPTIONS, summarizeAnalytics } from '@/lib/classroomAnalytics.mjs';

const CARD = 'rounded-card border border-border bg-surface p-space-4';
const MAX_NAMES_LISTED = 10;

function dayLabel(key, options = { month: 'short', day: 'numeric' }) {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString(undefined, { ...options, timeZone: 'UTC' });
}

function plural(count, one, many = `${one}s`) {
  return `${count} ${count === 1 ? one : many}`;
}

// Rounds the top of the chart up to 4, or to 1, 2, 5 or 10 times a power of ten,
// so the three axis labels (0, half, top) are whole numbers.
function niceMax(value) {
  if (value <= 4) return 4;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  return [1, 2, 5, 10].find((factor) => value <= factor * magnitude) * magnitude;
}

function Stat({ label, value, hint }) {
  return (
    <div className="rounded-card border border-border p-space-3">
      <dt className="text-xs text-text-muted">{label}</dt>
      <dd className="text-xl font-semibold">{value}</dd>
      {hint && <p className="text-xs text-text-muted">{hint}</p>}
    </div>
  );
}

function BarChart({ title, data, unit, description }) {
  const width = 420;
  const height = 180;
  const margin = { left: 30, right: 8, top: 10, bottom: 24 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const top = niceMax(Math.max(0, ...data.map((entry) => entry.value)));
  const band = plotWidth / data.length;
  const barWidth = Math.max(2, band * 0.7);
  const labelEvery = Math.ceil(data.length / 7);

  return (
    <figure className="min-w-0">
      <figcaption className="mb-1 text-sm font-medium">{title}</figcaption>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`${title}. ${description}`} className="w-full">
        {[0, 0.5, 1].map((fraction) => {
          const y = margin.top + plotHeight * (1 - fraction);
          return (
            <g key={fraction}>
              <line x1={margin.left} x2={width - margin.right} y1={y} y2={y} stroke="var(--color-border)" />
              <text x={margin.left - 4} y={y + 3} textAnchor="end" fontSize="9" fill="var(--color-text-muted)">
                {Math.round(top * fraction)}
              </text>
            </g>
          );
        })}
        {data.map((entry, index) => {
          const barHeight = (plotHeight * entry.value) / top;
          const slot = margin.left + band * index;
          return (
            <g key={entry.day}>
              <rect x={slot + (band - barWidth) / 2} y={margin.top + plotHeight - barHeight} width={barWidth}
                height={barHeight} rx="1.5" fill="var(--color-accent)" />
              {(data.length - 1 - index) % labelEvery === 0 && (
                <text x={slot + band / 2} y={height - 8} textAnchor="middle" fontSize="9" fill="var(--color-text-muted)">
                  {dayLabel(entry.day)}
                </text>
              )}
              {/* Covers the whole column so days with a zero count still show their tooltip. */}
              <rect x={slot} y={margin.top} width={band} height={plotHeight} fill="transparent">
                <title>{`${dayLabel(entry.day, { weekday: 'short', month: 'short', day: 'numeric' })}: ${plural(entry.value, unit)}`}</title>
              </rect>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

function Heatmap({ summary }) {
  const { days, students } = summary;
  const peak = Math.max(0, ...students.flatMap((student) => student.messages));
  const header = 'px-0.5 py-1 text-center font-normal text-text-muted';

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-separate border-spacing-0 text-xs">
        <caption className="sr-only">Messages each student sent to QuagBot, per day</caption>
        <thead>
          <tr>
            <th scope="col" className="sticky left-0 bg-surface py-1 pr-2 text-left font-medium">Student</th>
            {days.map((day, index) => (
              <th scope="col" key={day} title={dayLabel(day, { weekday: 'short', month: 'short', day: 'numeric' })} className={header}>
                <span className="block text-[10px] leading-3">
                  {index === 0 || day.endsWith('-01') ? dayLabel(day, { month: 'short' }) : ' '}
                </span>
                {Number(day.slice(8))}
              </th>
            ))}
            <th scope="col" className="px-2 py-1 text-right font-medium">Messages</th>
            <th scope="col" className="px-2 py-1 text-right font-medium">Exams</th>
            <th scope="col" className="px-2 py-1 text-right font-medium whitespace-nowrap">Last active</th>
          </tr>
        </thead>
        <tbody>
          {students.map((student) => (
            <tr key={student.id}>
              <th scope="row" className="sticky left-0 max-w-40 truncate bg-surface py-0.5 pr-2 text-left font-normal">
                {student.name ?? 'Unnamed student'}
                {student.unavailable && <span className="block text-[10px] text-error">Couldn&apos;t load</span>}
              </th>
              {student.messages.map((count, index) => {
                const strength = peak > 0 ? count / peak : 0;
                return (
                  <td key={days[index]} className="px-0.5 py-0.5">
                    <div
                      title={`${student.name ?? 'Student'}, ${dayLabel(days[index])}: ${plural(count, 'message')}`}
                      className="flex h-6 min-w-6 items-center justify-center rounded text-[11px]"
                      style={count > 0 ? {
                        background: `color-mix(in srgb, var(--color-accent) ${Math.round(12 + strength * 75)}%, transparent)`,
                        color: strength > 0.55 ? 'var(--color-accent-contrast)' : 'var(--color-text)',
                      } : { background: 'var(--color-navbar-bg)' }}
                    >
                      {count > 0 ? count : <span className="sr-only">0</span>}
                    </div>
                  </td>
                );
              })}
              <td className="px-2 text-right font-medium">{student.totalMessages}</td>
              <td className="px-2 text-right">{student.totalExams}</td>
              <td className="px-2 text-right whitespace-nowrap text-text-muted">
                {student.lastActiveAt ? new Date(student.lastActiveAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) : '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// Teacher view of how a classroom uses QuagBot. It shows counts only; what students wrote stays private.
export default function ClassroomAnalytics({ classroomId }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [range, setRange] = useState(14);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    fetchClassroomAnalytics(classroomId, { signal: controller.signal })
      .then(setData)
      .catch((err) => { if (!controller.signal.aborted) setError(err.message); });
    return () => controller.abort();
  }, [classroomId, attempt]);

  console.log(JSON.stringify(data))

  const summary = useMemo(() => (data ? summarizeAnalytics(data, range) : null), [data, range]);

  function retry() {
    setError('');
    setAttempt((count) => count + 1);
  }

  const { totals, busiest, perDay } = summary ?? {};
  const idle = summary?.students.filter((student) => !student.unavailable && student.totalMessages === 0) ?? [];

  return (
    <section className={`${CARD} space-y-4`} aria-labelledby="usage-heading">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="usage-heading" className="font-semibold">Usage analytics</h3>
        <div role="group" aria-label="Time range" className="flex gap-1">
          {RANGE_OPTIONS.map((option) => (
            <button key={option} type="button" aria-pressed={range === option} onClick={() => setRange(option)}
              className="rounded-card border border-border px-3 py-1 text-sm hover:bg-navbar-bg aria-pressed:border-accent">
              {option} days
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div role="alert" className="space-y-2 text-sm text-error">
          <p>{error}</p>
          <button type="button" onClick={retry} className="rounded-card border border-border px-3 py-1 text-text hover:bg-navbar-bg">
            Try again
          </button>
        </div>
      )}
      {!data && !error && <p role="status" className="text-sm">Loading usage…</p>}

      {summary && totals.students === 0 && (
        <p className="text-sm text-text-muted">Usage appears here once students join this classroom and start chatting.</p>
      )}

      {summary && totals.students > 0 && (
        <>
          <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            <Stat label="Students" value={totals.students} />
            <Stat label="Active students" value={`${totals.activeStudents} of ${totals.students}`} hint="Sent at least one message" />
            <Stat label="Messages" value={totals.messages}
              hint={totals.activeStudents > 0 ? `${(totals.messages / totals.activeStudents).toFixed(1)} per active student` : undefined} />
            <Stat label="Practice exams" value={totals.exams} hint="Created by students" />
            <Stat label="Chats started" value={totals.chats} />
            <Stat label="Busiest day" value={busiest ? dayLabel(busiest.day) : '—'}
              hint={busiest ? `${plural(busiest.messages, 'message')} from ${plural(busiest.activeStudents, 'student')}` : 'No messages yet'} />
          </dl>

          <div className="grid gap-4 md:grid-cols-2">
            <BarChart title="Messages per day" unit="message" data={perDay.map(({ day, messages }) => ({ day, value: messages }))}
              description={`${plural(totals.messages, 'message')} over the last ${summary.days.length} days${busiest ? `, most on ${dayLabel(busiest.day)}` : ''}.`} />
            <BarChart title="Practice exams per day" unit="practice exam" data={perDay.map(({ day, exams }) => ({ day, value: exams }))}
              description={`${plural(totals.exams, 'practice exam')} created over the last ${summary.days.length} days.`} />
          </div>

          <div className="space-y-1">
            <h4 className="text-sm font-medium">Messages by student and day</h4>
            <Heatmap summary={summary} />
          </div>

          {idle.length > 0 && (
            <p className="text-sm">
              <span className="font-medium">No activity in the last {summary.days.length} days:</span>{' '}
              <span className="text-text-muted">
                {idle.slice(0, MAX_NAMES_LISTED).map((student) => student.name ?? 'Unnamed student').join(', ')}
                {idle.length > MAX_NAMES_LISTED && `, and ${idle.length - MAX_NAMES_LISTED} more`}
              </span>
            </p>
          )}

          {(summary.unavailableStudents > 0 || data.partial) && (
            <p role="status" className="text-sm text-error">
              {summary.unavailableStudents > 0
                ? `Usage couldn't be loaded for ${plural(summary.unavailableStudents, 'student')}, so their counts show as zero. `
                : ''}
              {data.partial ? 'Some students have more chats than can be counted at once, so their totals may be low. ' : ''}
              Use Refresh to try again.
            </p>
          )}

          <p className="text-xs text-text-muted">
            Message counts include practice exam requests. Days follow your time zone ({data.timeZone}).
            Only counts are shown; what students wrote stays private.
          </p>
        </>
      )}
    </section>
  );
}
