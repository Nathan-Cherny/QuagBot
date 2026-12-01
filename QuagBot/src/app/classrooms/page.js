import { redirect } from 'next/navigation';
import { isDocumentId } from '@/lib/pdfCitations.mjs';
import { createClient } from '@/lib/supabase/server';
import ClassroomWorkspace from '../components/Classrooms/ClassroomWorkspace';

export default async function StudentClassrooms({ searchParams }) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub;
  if (!userId) redirect('/login');

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', userId).maybeSingle();
  if (profile?.role === 'teacher') redirect('/teacherdash');
  const target = await searchParams;
  return <ClassroomWorkspace userId={userId}
    initialClassroomId={isDocumentId(target.classroom) ? target.classroom : null}
    targetActivityId={isDocumentId(target.activity) ? target.activity : null} />;
}
