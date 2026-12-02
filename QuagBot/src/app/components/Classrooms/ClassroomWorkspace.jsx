'use client';

import { useEffect, useState } from 'react';
import PageWrapper from '../Layout/PageWrapper';
import { authInput, buttonPrimary, pageTitle } from '../ui/styles';
import { createClassroom, joinClassroom, listClassrooms, listClassroomRoster } from '@/lib/classrooms';
import { createClient } from '@/lib/supabase/client';
import StudentChats from './StudentChats';
import ClassroomAnalytics from './ClassroomAnalytics';
import { saveQuotaSettings } from './teacherSettingSaver';

const CARD = 'rounded-card border border-border bg-surface p-space-4';
const INPUT = `${authInput} w-full`;

function ClassroomRoster({ classroomId }) {
  const [roster, setRoster] = useState(null);
  const [error, setError] = useState('');
  const [student, setStudent] = useState(null);

  useEffect(() => {
    let active = true;
    listClassroomRoster(classroomId)
      .then((students) => { if (active) setRoster(students); })
      .catch((error) => { if (active) setError(error.message); });
    return () => { active = false; };
  }, [classroomId]);

  return (
    <>
      <section className={CARD}>
        <h3 className="font-semibold">Roster{roster && <span className="text-sm text-text-muted"> ({roster.length})</span>}</h3>
        {error && <p role="alert" className="mt-2 text-sm text-error">{error}</p>}
        {!roster && !error && <p role="status" className="mt-2 text-sm">Loading roster…</p>}
        {roster?.length === 0 && <p className="mt-2 text-sm text-text-muted">Share the join code with students to build your roster.</p>}
        {roster?.length > 0 && (
          <>
            <p className="mt-1 text-xs text-text-muted">Click a student to see their chats and practice exams.</p>
            <ul className="mt-2 space-y-1 text-sm">
              {roster.map((s) => (
                <li key={s.student_id}>
                  <button type="button" aria-pressed={student?.student_id === s.student_id} onClick={() => setStudent(s)}
                    className="w-full rounded-card border border-border px-3 py-1 text-left hover:bg-navbar-bg aria-pressed:border-accent">
                    {s.display_name ?? 'Unnamed student'}
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      {student && <StudentChats key={student.student_id} student={student} classId={classroomId} onClose={() => setStudent(null)} />}
    </>
  );
}

function ClassroomSettings({teacher, userId, onClose }) {
  const [dailyLimit, setDailyLimit] = useState(0);
  const [datesTillReset, setDatesTillReset] = useState(0);
  const [automaticReset, setAutomaticReset] = useState(false);
  const [warningThreshold, setWarningThreshold] = useState(0);
  const [warningReset, setWarningReset] = useState(0);
  const [deadlockFlag, setDeadlockFlag] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedMessage, setSavedMessage] = useState('');

  useEffect(() => {
    if (!userId) return;
    const supabase = createClient();

    async function loadSettings() {
      const { data, error: fetchError } = await supabase
        .from('profiles')
        .select('daily_limit, dates_till_reset, automaticreset, warning_threshold, warningreset, deadlock_flag')
        .eq('id', userId)
        .maybeSingle();

      if (fetchError) {
        setError(fetchError.message);
        return;
      }
      if (data) {
        setDailyLimit(data.daily_limit ?? 0);
        setDatesTillReset(data.dates_till_reset ?? 0);
        setAutomaticReset(Boolean(data.automaticreset));
        setWarningThreshold(data.warning_threshold ?? 0);
        setWarningReset(data.warningreset ?? 0);
        setDeadlockFlag(Boolean(data.deadlock_flag));
      }
    }

    loadSettings();
  }, [userId]);

  async function handleSave(event) {
    event.preventDefault();
    if (saving) return;

    setSaving(true);
    setError('');
    setSavedMessage('');

    const update = {
      daily_limit: Number(dailyLimit),
      dates_till_reset: Number(datesTillReset),
      automaticreset: automaticReset,
      warning_threshold: Number(warningThreshold),
      warningreset: Number(warningReset),
      deadlock_flag: deadlockFlag,
      warning_flag: false,
    };
    
    try {
      await saveQuotaSettings(update);
      setSavedMessage('Settings saved.');
    } catch (err) {
      setError(err.message || 'Could not save settings.');
    } finally {
      setSaving(false);
    }
  }
  return (
    <section className={`${CARD} mb-4 space-y-4`}>
      <div className="flex items-center justify-between">
        <h2 className="font-semibold">Classroom settings</h2>
        <button
          type="button"
          onClick={onClose}
          className="text-sm text-text-muted hover:underline"
        >
          Close
        </button>
      </div>
      {teacher ? (
        <form onSubmit={handleSave} className="space-y-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm">
              Total message count
              <input
                type="number"
                min={0}
                value={dailyLimit}
                onChange={(e) => setDailyLimit(e.target.value)}
                required
                className={INPUT}
              />
            </label>
            <label className="block text-sm">
              Days until message reset
              <input
                type="number"
                min={0}
                value={datesTillReset}
                onChange={(e) => setDatesTillReset(e.target.value)}
                required
                className={INPUT}
              />
            </label>
            <label className="block text-sm">
              Warning threshold (messages left)
              <input
                type="number"
                min={0}
                value={warningThreshold}
                onChange={(e) => setWarningThreshold(e.target.value)}
                required
                className={INPUT}
              />
            </label>
            <label className="block text-sm">
              Days until warning resets
              <input
                type="number"
                min={0}
                value={warningReset}
                onChange={(e) => setWarningReset(e.target.value)}
                required
                className={INPUT}
              />
            </label>
          </div>
          <div className="space-y-2 pt-1">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={automaticReset}
                onChange={(e) => setAutomaticReset(e.target.checked)}
              />
              Enable automatic message reset
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={deadlockFlag}
                onChange={(e) => setDeadlockFlag(e.target.checked)}
              />
              Block messages when limit reach 0
            </label>
          </div>
          {error && (
            <p role="alert" className="text-sm text-error">
              {error}
            </p>
          )}
          {savedMessage && (
            <p role="status" className="text-sm text-text-muted">
              {savedMessage}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button type="submit" disabled={saving} className={buttonPrimary}>
              {saving ? 'Saving…' : 'Save settings'}
            </button>
          </div>
        </form>
      ) : null}
    </section>
  );
}
export default function ClassroomWorkspace({ teacher = false, userId, initialClassroomId = null }) {
  const [classrooms, setClassrooms] = useState(null);
  const [selected, setSelected] = useState(initialClassroomId);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [revision, setRevision] = useState(0);
  // Track which classroom the settings panel is open for, so it closes
  // automatically when switching classrooms (no reset effect needed).
  const [settingsFor, setSettingsFor] = useState(null);
  const classroom = classrooms?.find(({ id }) => id === selected) ?? classrooms?.[0];
  const settingsOpen = Boolean(classroom) && settingsFor === classroom.id;

  useEffect(() => {
    let active = true;
    listClassrooms(teacher, userId)
      .then((items) => { if (active) setClassrooms(items); })
      .catch((error) => { if (active) setError(error.message); });
    return () => { active = false; };
  }, [teacher, userId]);

  async function submitClass(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const value = new FormData(form).get('classroom').trim();
    if (!value || saving) return;
    setSaving(true);
    setError('');
    try {
      if (teacher) {
        const created = await createClassroom(value, userId);
        setClassrooms((items) => [created, ...(items ?? [])]);
        setSelected(created.id);
      } else {
        const id = await joinClassroom(value);
        setClassrooms(await listClassrooms(false, userId));
        setSelected(id);
      }
      form.reset();
    } catch (error) {
      setError(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <PageWrapper className="overflow-y-auto">
      <main className="mx-auto w-full max-w-6xl p-space-5">
        <h1 className={pageTitle}>{teacher ? 'Faculty Dashboard' : 'My classrooms'}</h1>
        <div className="mt-space-4 grid items-start gap-space-4 md:grid-cols-[16rem_minmax(0,1fr)]">
          <aside className="min-w-0 space-y-3">
            <form onSubmit={submitClass} className={`${CARD} space-y-2`}>
              <label className="block text-sm">{teacher ? 'Classroom name' : 'Classroom join code'}
                <input name="classroom" maxLength={teacher ? 100 : 32} required autoComplete="off" className={INPUT} />
              </label>
              <button type="submit" disabled={saving || !classrooms} className={buttonPrimary}>
                {saving ? 'Saving…' : teacher ? 'Create classroom' : 'Join classroom'}
              </button>
            </form>
            {error && <p role="alert" className="text-sm text-error">{error}</p>}
            {!classrooms && !error && <p role="status">Loading classrooms…</p>}
            {classrooms?.length > 0 && (
              <nav aria-label="Classrooms" className="space-y-2">
                {classrooms.map((item) => (
                  <button key={item.id} type="button" aria-pressed={classroom?.id === item.id} onClick={() => setSelected(item.id)}
                    className="block w-full rounded-card border border-border px-3 py-2 text-left break-words aria-pressed:border-accent">
                    {item.name}
                  </button>
                ))}
              </nav>
            )}
          </aside>
          {classroom && (
            <div className="min-w-0 space-y-4">
              <div>
                <h2 className="break-words text-xl font-semibold">{classroom.name}</h2>
                {teacher && <p className="mt-1 text-sm">Join code <code className="rounded bg-navbar-bg px-2 py-1 font-semibold">{classroom.join_code}</code></p>}
              </div>
              {/* Action bar with Refresh and Settings buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setRevision((value) => value + 1)}
                  className="rounded-card border border-border px-3 py-1 text-sm hover:bg-navbar-bg"
                >
                  Refresh classroom
                </button>
                <button
                  type="button"
                  aria-label="Classroom settings"
                  title="Classroom settings"
                  aria-expanded={settingsOpen}
                  onClick={() => setSettingsFor(settingsOpen ? null : classroom.id)}
                  className={`inline-flex items-center justify-center rounded-card border p-1.5 hover:bg-navbar-bg ${
                    settingsOpen ? 'border-accent bg-navbar-bg' : 'border-border'
                  }`}
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-4 w-4"
                    aria-hidden="true"
                  >
                    <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                </button>
              </div>
              {settingsOpen && (
                <ClassroomSettings
                  teacher={teacher}
                  userId={userId}
                  onClose={() => setSettingsFor(null)}
                />
              )}
              {teacher && (
                <>
                  <ClassroomAnalytics key={`analytics:${classroom.id}:${revision}`} classroomId={classroom.id} />
                  <ClassroomRoster key={`${classroom.id}:${revision}`} classroomId={classroom.id} />
                </>
              )}
            </div>
          )}
          {classrooms?.length === 0 && <p className="text-sm text-text-muted">{teacher ? 'Create a classroom to get a join code.' : 'Enter a join code from your teacher.'}</p>}
        </div>
      </main>
    </PageWrapper>
  );
}