import { AIError } from './ai-backend.mjs';

const BUCKET = 'quagbot-pdf-previews';
// The proxy buffers up to 10 MiB, including the multipart envelope.
const MAX_PDF_BYTES = 10 * 1024 * 1024;

export async function readPDFUpload(request) {
  if (Number(request.headers.get('content-length')) > MAX_PDF_BYTES) {
    throw new AIError('The PDF upload must be under 10 MB.', 413);
  }
  let form;
  try {
    form = await request.formData();
  } catch {
    throw new AIError('Send one PDF as a multipart upload.', 400);
  }
  const files = form.getAll('files');
  const file = files[0];
  if (files.length !== 1 || !(file instanceof File) || !file.name.toLowerCase().endsWith('.pdf')) {
    throw new AIError('Choose one PDF file.', 400);
  }
  if (file.size >= MAX_PDF_BYTES) {
    throw new AIError('The PDF upload must be under 10 MB.', 413);
  }
  if (await file.slice(0, 5).text() !== '%PDF-') {
    throw new AIError('The selected file is not a valid PDF.', 400);
  }
  return file;
}

function pathFor(userId, documentId) {
  return `${userId}/${documentId.toLowerCase()}.pdf`;
}

export async function storePDFPreview(supabase, userId, documentId, file) {
  const { error } = await supabase.storage.from(BUCKET).upload(pathFor(userId, documentId), file, {
    contentType: 'application/pdf',
    cacheControl: '0',
  });
  return !error;
}

export async function loadPDFPreview(supabase, userId, documentId) {
  const { data, error } = await supabase.storage.from(BUCKET).download(pathFor(userId, documentId));
  return error ? null : data;
}
