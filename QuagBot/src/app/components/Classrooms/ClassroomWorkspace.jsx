'use client';

import { useEffect, useState } from 'react';
import PageWrapper from '../Layout/PageWrapper';
import { authInput, buttonPrimary, pageTitle } from '../ui/styles';
import { createClassroom, joinClassroom, listClassrooms, listClassroomRoster } from '@/lib/classrooms';
import ClassroomAnalytics from './ClassroomAnalytics';
import StudentChats from './StudentChats';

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

export default function ClassroomWorkspace({ teacher = false, userId, initialClassroomId = null }) {
  const [classrooms, setClassrooms] = useState(null);
  const [selected, setSelected] = useState(initialClassroomId);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [revision, setRevision] = useState(0);
  const classroom = classrooms?.find(({ id }) => id === selected) ?? classrooms?.[0];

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
            <section className="min-w-0 space-y-4">
              <h2 className="break-words text-xl font-semibold">{classroom.name}</h2>
              {teacher && (
                <>
                  <p className="text-sm">Join code <code className="rounded bg-navbar-bg px-2 py-1 font-semibold">{classroom.join_code}</code></p>
                  <button type="button" onClick={() => setRevision((value) => value + 1)}
                    className="rounded-card border border-border px-3 py-1 text-sm hover:bg-navbar-bg">
                    Refresh
                  </button>
                  <ClassroomAnalytics key={`analytics:${classroom.id}:${revision}`} classroomId={classroom.id} />
                  <ClassroomRoster key={`${classroom.id}:${revision}`} classroomId={classroom.id} />
                </>
              )}
            </section>
          )}
          {classrooms?.length === 0 && <p className="text-sm text-text-muted">{teacher ? 'Create a classroom to get a join code.' : 'Enter a join code from your teacher.'}</p>}
        </div>
      </main>
    </PageWrapper>
  );
}
