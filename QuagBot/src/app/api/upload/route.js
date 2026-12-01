import { NextResponse } from 'next/server';
import { authenticatedRoute } from '@/lib/ai-route';
import { AIError, uploadAIDocument } from '@/lib/ai-backend.mjs';

const MAX_BATCH_BYTES = 9 * 1024 * 1024;

export const POST = authenticatedRoute(async (request, _body, userId, _context, supabase) => {
  const { data: profile, error } = await supabase.from('profiles').select('role').eq('id', userId).maybeSingle();
  if (error || profile?.role !== 'teacher') throw new AIError('Shared library uploads require teacher access.', 403);

  const form = await request.formData().catch(() => null);
  const files = form?.getAll('files');
  if (!files?.length || files.some((file) => !(file instanceof File) || !file.name.toLowerCase().endsWith('.pdf'))) {
    throw new AIError('Choose one or more PDF files.', 400);
  }
  if (files.reduce((sum, file) => sum + file.size, 0) > MAX_BATCH_BYTES) {
    throw new AIError('Keep the total size of each upload under 9 MB.', 413);
  }
  for (const file of files) {
    if (await file.slice(0, 5).text() !== '%PDF-') throw new AIError('Each file must be a valid PDF.', 400);
  }
  return NextResponse.json(await uploadAIDocument({ files, signal: request.signal }), {
    headers: { 'Cache-Control': 'private, no-store' },
  });
}, { parseBody: false });
