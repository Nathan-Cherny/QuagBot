import { authenticatedRoute } from '@/lib/ai-route';
import { AIError, listAIDocuments } from '@/lib/ai-backend.mjs';
import { isDocumentId } from '@/lib/pdfCitations.mjs';
import { loadPDFPreview, readPDFUpload, storePDFPreview } from '@/lib/pdfPreviewStorage';

async function getDocumentId(context) {
  const { documentId } = await context.params;
  if (!isDocumentId(documentId)) throw new AIError('Choose a valid document.', 400);
  return documentId;
}

export const GET = authenticatedRoute(async (_request, _body, userId, context, supabase) => {
  const documentId = await getDocumentId(context);
  const pdf = await loadPDFPreview(supabase, userId, documentId);
  if (!pdf) throw new AIError('A saved PDF preview is unavailable.', 404);

  return new Response(pdf, {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    },
  });
});

export const PUT = authenticatedRoute(async (request, _body, userId, context, supabase) => {
  const documentId = await getDocumentId(context);
  const file = await readPDFUpload(request);
  const documents = await listAIDocuments({ userId, signal: request.signal });
  const original = documents.find(({ id }) => id === documentId);
  if (!original) throw new AIError('This document is unavailable for your account.', 404);
  if (file.name !== original.filename || (original.size_bytes != null && original.size_bytes !== file.size)) {
    throw new AIError('Choose the original PDF to restore this preview.', 400);
  }
  if (!await storePDFPreview(supabase, userId, documentId, file) &&
      !await loadPDFPreview(supabase, userId, documentId)) {
    throw new AIError('The preview could not be saved to your account.', 503);
  }
  return new Response(null, { status: 204, headers: { 'Cache-Control': 'private, no-store' } });
}, { parseBody: false });
