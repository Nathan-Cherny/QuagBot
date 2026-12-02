'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

export default function ChatScope({ userId, classId, onChange, locked }) {
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    if (!userId || userId === 'guest') return;
    createClient().from('classroom_members').select('classrooms(id,name)').eq('user_id', userId)
      .then(({ data, error }) => {
        if (!active) return;
        if (error) setError('Classrooms could not be loaded. You can start a Personal chat.');
        else setClassrooms(data.map(({ classrooms }) => classrooms).filter(Boolean));
        setLoading(false);
      });
    return () => { active = false; };
  }, [userId]);

  const classroom = classrooms.find(({ id }) => id === classId);
  return (
    <div className="flex flex-wrap items-center gap-2 border-b border-border bg-surface px-space-4 py-2 text-sm">
      {locked ? (
        <span>{classId ? `Class · ${classroom?.name ?? 'Classroom'}` : 'Personal'}</span>
      ) : (
        <label className="flex max-w-full flex-wrap items-center gap-2">
          Chat visibility
          <select value={classId ?? ''} onChange={(event) => onChange(event.target.value || null)}
            className="max-w-full rounded-card border border-border bg-surface px-2 py-1 text-text sm:max-w-64">
            <option value="">Personal</option>
            {classrooms.map(({ id, name }) => <option key={id} value={id}>Class · {name}</option>)}
          </select>
        </label>
      )}
      <span className="text-xs text-text-muted">
        {classId ? 'Your class teacher can view a summary and activity for this chat.' : 'Private from your teachers.'}
      </span>
      {!locked && loading && userId !== 'guest' && <span role="status">Loading classes…</span>}
      {error && !locked && <span role="status">{error}</span>}
    </div>
  );
}
