import { NextResponse } from 'next/server';
import { authenticatedRoute } from '@/lib/ai-route';
import { listAIDocuments, uploadAIPDF } from '@/lib/ai-backend.mjs';
import { isDocumentId } from '@/lib/pdfCitations.mjs';
import { readPDFUpload, storePDFPreview } from '@/lib/pdfPreviewStorage';

export const GET = authenticatedRoute(async (request, _body, userId) => {
  const documents = await listAIDocuments({ userId, signal: request.signal });
  return NextResponse.json(documents, {
    headers: { 'Cache-Control': 'private, no-store', 'X-QuagBot-Account': userId },
  });
});

export const POST = authenticatedRoute(async (request, _body, userId, _context, supabase) => {
  const file = await readPDFUpload(request);
  const document = await uploadAIPDF({ userId, file, signal: request.signal });
  // The document is already indexed if preview storage is unavailable.
  const previewSaved = isDocumentId(document.id) &&
    await storePDFPreview(supabase, userId, document.id, file).catch(() => false);
  return NextResponse.json({ ...document, previewAccountId: userId, previewSaved }, {
    status: 201,
    headers: { 'Cache-Control': 'private, no-store' },
  });
}, { parseBody: false });
