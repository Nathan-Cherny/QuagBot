'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { UploadStatus, useUploadQueue } from '../Chat/UploadStatus';
import PageWrapper from '../Layout/PageWrapper';
import { authInput, buttonPrimary, pageTitle } from '../ui/styles';
import { createClassroom, joinClassroom, listClassrooms, loadClassroom, publishActivity, recordActivity } from '@/lib/classrooms';
import { saveQuotaSettings } from './teacherSettingSaver';

const CARD = 'rounded-card border border-border bg-surface p-space-4';
const INPUT = `${authInput} w-full`;

import { createClient } from '@/lib/supabase/client';

function PublishActivity({ classroomId, onPublish }) {
  const [sources, setSources] = useState(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [libraryRevision, setLibraryRevision] = useState(0);
  const { uploads, startUpload, dismiss } = useUploadQueue();
  const uploading = uploads.some(({ status }) => status === 'uploading');

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch('/api/education-sources', { signal: controller.signal, cache: 'no-store' });
        if (!response.ok) throw new Error('Could not load the shared education library.');
        setSources(await response.json());
      } catch (error) {
        if (!controller.signal.aborted) setError(error.message);
      }
    }
    void load();
    return () => controller.abort();
  }, [libraryRevision]);

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const source = sources.find(({ id }) => id === fields.get('source'));
    const title = fields.get('title').trim();
    const prompt = fields.get('prompt').trim();
    if (!source || !title || !prompt || saving) return;
    setSaving(true);
    setError('');
    try {
      onPublish(await publishActivity(classroomId, { title, prompt, source }));
      form.reset();
    } catch (error) {
      setError(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={submit} className={`${CARD} space-y-3`}>
      <h2 className="font-semibold">Publish a reading activity</h2>
      <label className="block text-sm">Title
        <input name="title" maxLength={120} required className={INPUT} />
      </label>
      <label className="block text-sm">Reading source
        <select name="source" required disabled={!sources?.length} className={INPUT} defaultValue="">
          <option value="" disabled>{sources ? 'Choose a source' : error ? 'Library unavailable' : 'Loading sources…'}</option>
          {sources?.map(({ id, title }) => <option key={id} value={id}>{title}</option>)}
        </select>
      </label>
      <details className="text-sm">
        <summary className="cursor-pointer font-medium">Upload a PDF to the shared education library</summary>
        <p className="mt-2 text-text-muted">Shared PDFs are available to everyone using the education corpus.</p>
        <input type="file" accept=".pdf,application/pdf" multiple disabled={uploading} aria-label="Upload shared education PDFs"
          className="mt-2 max-w-full"
          onChange={(event) => {
            const files = Array.from(event.currentTarget.files);
            event.currentTarget.value = '';
            void startUpload(files, () => setLibraryRevision((value) => value + 1));
          }} />
        <UploadStatus uploads={uploads} onDismiss={dismiss} />
      </details>
      {sources?.length === 0 && <p className="text-sm text-text-muted">The education library has no sources yet.</p>}
      <label className="block text-sm">Prompt
        <textarea name="prompt" rows={3} maxLength={4000} required className={INPUT} />
      </label>
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
      <button type="submit" disabled={saving || !sources?.length} className={buttonPrimary}>
        {saving ? 'Publishing…' : 'Publish activity'}
      </button>
    </form>
  );
}

function StudentActivity({ activity, progress, onProgress }) {
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  async function submit(event) {
    event.preventDefault();
    const answer = new FormData(event.currentTarget).get('response').trim();
    if (!answer || saving) return;
    setSaving(true);
    setError('');
    try {
      onProgress(await recordActivity(activity.id, answer));
    } catch (error) {
      setError(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <p className="text-sm text-text-muted">{progress?.submitted_at ? 'Submitted' : progress ? 'Started' : 'Not started'}</p>
      <Link href={`/activity-chat/${activity.id}`} className="inline-block text-sm font-medium underline">
        Open activity in QuagBot
      </Link>
      <form onSubmit={submit} className="space-y-2">
        <label className="block text-sm">Your response
          <textarea id={`activity-response-${activity.id}`} name="response" defaultValue={progress?.response ?? ''} rows={3} maxLength={4000} required className={INPUT} />
        </label>
        {error && <p role="alert" className="text-sm text-error">{error}</p>}
        <button type="submit" disabled={saving} className={buttonPrimary}>
          {saving ? 'Submitting…' : progress?.submitted_at ? 'Update response' : 'Submit response'}
        </button>
      </form>
    </>
  );
}

function ClassroomDetails({ classroom, teacher, targetActivityId }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    loadClassroom(classroom.id, teacher)
      .then((value) => { if (active) setData(value); })
      .catch((error) => { if (active) setError(error.message); });
    return () => { active = false; };
  }, [classroom.id, teacher]);

  useEffect(() => {
    if (!data?.activities.some(({ id }) => id === targetActivityId)) return;
    const response = document.getElementById(`activity-response-${targetActivityId}`);
    response?.focus();
  }, [data?.activities, targetActivityId]);

  function recordProgress(progress) {
    setData((current) => ({
      ...current,
      progress: [...current.progress.filter((row) => row.activity_id !== progress.activity_id), progress],
    }));
  }

  return (
    <section className="min-w-0 space-y-4">
      <div>
        <h2 className="text-xl font-semibold break-words">{classroom.name}</h2>
        {teacher && <p className="mt-1 text-sm">Join code <code className="rounded bg-navbar-bg px-2 py-1 font-semibold">{classroom.join_code}</code></p>}
      </div>
      {error && <p role="alert" className="text-error">{error}</p>}
      {!data && !error && <p role="status">Loading classroom…</p>}
      {data && (
        <>
          {teacher && (
            <>
              <section className={CARD}>
                <h3 className="font-semibold">Roster <span className="text-sm text-text-muted">({data.roster.length})</span></h3>
                {data.roster.length ? (
                  <ul className="mt-2 list-inside list-disc text-sm">
                    {data.roster.map((student) => <li key={student.student_id}>{student.display_name}</li>)}
                  </ul>
                ) : <p className="mt-2 text-sm text-text-muted">Share the join code with students to build your roster.</p>}
              </section>
              <PublishActivity classroomId={classroom.id} onPublish={(activity) => {
                setData((current) => ({ ...current, activities: [activity, ...current.activities] }));
              }} />
            </>
          )}
          <h3 className="font-semibold">Reading activities</h3>
          {!data.activities.length && <p className="text-sm text-text-muted">No reading activities have been published.</p>}
          {data.activities.map((activity) => {
            const progress = data.progress.filter(({ activity_id }) => activity_id === activity.id);
            const byStudent = new Map(progress.map((row) => [row.student_id, row]));
            return (
              <article key={activity.id} className={`${CARD} space-y-2`}>
                <h4 className="font-semibold break-words">{activity.title}</h4>
                <p className="text-sm text-text-muted break-words">{activity.source_title}</p>
                <p className="whitespace-pre-wrap break-words">{activity.prompt}</p>
                {teacher ? (
                  <details className="mt-3">
                    <summary className="w-fit cursor-pointer text-sm font-medium">
                      {progress.filter(({ submitted_at }) => submitted_at).length} of {data.roster.length} submitted
                    </summary>
                    <ul className="mt-2 divide-y divide-border text-sm">
                      {data.roster.map((student) => {
                        const entry = byStudent.get(student.student_id);
                        return (
                          <li key={student.student_id} className="py-2">
                            <p>{student.display_name} · {entry?.submitted_at ? 'Submitted' : entry ? 'Started' : 'Not started'}</p>
                            {entry?.response && <p className="whitespace-pre-wrap break-words text-text-muted">{entry.response}</p>}
                          </li>
                        );
                      })}
                    </ul>
                  </details>
                ) : <StudentActivity activity={activity} progress={progress[0]} onProgress={recordProgress} />}
              </article>
            );
          })}
        </>
      )}
    </section>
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
export default function ClassroomWorkspace({ teacher = false, userId, initialClassroomId = null, targetActivityId = null }) {
  const [classrooms, setClassrooms] = useState(null);
  const [selected, setSelected] = useState(initialClassroomId);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [revision, setRevision] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const classroom = classrooms?.find(({ id }) => id === selected) ?? classrooms?.[0];

  useEffect(() => {
    let active = true;
    listClassrooms(teacher, userId)
      .then((items) => { if (active) setClassrooms(items); })
      .catch((error) => { if (active) setError(error.message); });
    return () => { active = false; };
  }, [teacher, userId]);

  // Reset settings panel when switching classrooms
  useEffect(() => {
    setSettingsOpen(false);
  }, [classroom?.id]);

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
            <div className="min-w-0">
              {/* Action bar with Refresh and Settings buttons */}
              <div className="mb-3 flex flex-wrap items-center gap-2">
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
                  onClick={() => setSettingsOpen((prev) => !prev)}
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
                  onClose={() => setSettingsOpen(false)}
                />
              )}
              <ClassroomDetails
                key={`${classroom.id}:${revision}`}
                classroom={classroom}
                teacher={teacher}
                targetActivityId={classroom.id === initialClassroomId ? targetActivityId : null}
              />
            </div>
          )}
          {classrooms?.length === 0 && <p className="text-sm text-text-muted">{teacher ? 'Create a classroom to get a join code.' : 'Enter a join code from your teacher.'}</p>}
        </div>
      </main>
    </PageWrapper>
  );
}