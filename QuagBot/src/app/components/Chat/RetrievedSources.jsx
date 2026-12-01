export default function RetrievedSources({ sources, matchPercent }) {
  if (!sources?.length) return null;

  return (
    <section aria-label="Retrieved sources" className="mt-3 rounded-xl border border-border bg-surface px-3 py-2 text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 className="font-semibold">Retrieved sources</h3>
        {Number.isInteger(matchPercent) && (
          <span className="text-xs text-text-muted" title="Similarity between the question and the best-matching passage">
            Retrieval match {matchPercent}%
          </span>
        )}
      </div>
      <ul className="mt-1 divide-y divide-border">
        {sources.map((source) => (
          <li key={JSON.stringify([source.document_id, source.chunk_index])} className="py-1.5">
            <details>
              <summary className="cursor-pointer rounded text-text-muted hover:text-text">
                <span className="font-medium text-text">{source.filename}</span>
                {source.page_number !== null && ` · PDF page ${source.page_number}`}
                {source.source_start_line !== null && (
                  source.source_start_line === source.source_end_line
                    ? ` · Extracted line ${source.source_start_line}`
                    : ` · Extracted lines ${source.source_start_line}–${source.source_end_line}`
                )}
              </summary>
              <blockquote className="mt-2 whitespace-pre-wrap break-words border-l-2 border-border pl-3 text-text-muted">
                {source.excerpt}
              </blockquote>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}
