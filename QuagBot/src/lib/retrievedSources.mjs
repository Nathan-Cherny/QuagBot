export function normalizeRetrievedSources(payload) {
  const metadata = {};
  const match = payload?.retrieval_match_percent;
  if (Number.isInteger(match) && match >= 0 && match <= 100) {
    metadata.retrieval_match_percent = match;
  }
  if (!Array.isArray(payload?.sources)) return metadata;

  const sources = [];
  for (const source of payload.sources) {
    console.log(JSON.stringify(source))
    if (typeof source?.document_id !== 'string' || !source.document_id ||
        typeof source.filename !== 'string' || !source.filename.trim() ||
        typeof source.passage !== 'string' || !source.passage.trim()) continue;

    sources.push({
      authors: source.authors,
      document_id: source.document_id,
      filename: source.filename,
      passage: source.passage,
      citation_id: source.citation_id,
      page_number: positiveInteger(source.page_number),
    });
  }
  if (sources.length || payload.sources.length === 0) metadata.sources = sources;

  console.log(metadata)

  return metadata;
}

function positiveInteger(value) {
  return Number.isSafeInteger(value) && value >= 1 ? value : null;
}
