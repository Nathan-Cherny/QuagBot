export async function uploadFile(files, { signal } = {}) {
  const body = new FormData();
  for (const file of files) body.append('files', file);
  const response = await fetch('/api/upload', { method: 'POST', signal, body });
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(result?.error || 'Could not upload the selected PDFs.');
  return result;
}
