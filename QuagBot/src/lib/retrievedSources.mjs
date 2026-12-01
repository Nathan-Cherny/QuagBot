export function normalizeRetrievedSources(payload) {
  const metadata = {};
  const match = payload?.retrieval_match_percent;
  if (Number.isInteger(match) && match >= 0 && match <= 100) {
    metadata.retrieval_match_percent = match;
  }
  if (!Array.isArray(payload?.sources)) return metadata;

  const sources = [];
  const seen = new Set();
  for (const source of payload.sources) {
    if (typeof source?.document_id !== 'string' || !source.document_id ||
        typeof source.filename !== 'string' || !source.filename.trim() ||
        !Number.isSafeInteger(source.chunk_index) || source.chunk_index < 0 ||
        typeof source.excerpt !== 'string' || !source.excerpt.trim()) continue;

    const key = JSON.stringify([source.document_id, source.chunk_index]);
    if (seen.has(key)) continue;
    seen.add(key);
    const start = positiveInteger(source.source_start_line);
    const end = positiveInteger(source.source_end_line);
    sources.push({
      document_id: source.document_id,
      filename: source.filename,
      chunk_index: source.chunk_index,
      excerpt: source.excerpt,
      page_number: positiveInteger(source.page_number),
      source_start_line: start && end >= start ? start : null,
      source_end_line: start && end >= start ? end : null,
    });
  }
  if (sources.length || payload.sources.length === 0) metadata.sources = sources;
  return metadata;
}

function positiveInteger(value) {
  return Number.isSafeInteger(value) && value >= 1 ? value : null;
}
