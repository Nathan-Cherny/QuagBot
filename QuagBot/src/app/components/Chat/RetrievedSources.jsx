export default function RetrievedSources({ sources, matchPercent }) {
  if (!sources?.length) return null;

  return (
    <section aria-label="Retrieved sources" className="mt-3 rounded-xl border border-border bg-surface px-3 py-2 text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h3 className="font-semibold italic text-sm">Sources Referenced</h3>
        {Number.isInteger(matchPercent) && (
          <span className="text-xs text-text-muted" title="Similarity between the question and the best-matching passage">
            Retrieval match {matchPercent}%
          </span>
        )}
      </div>
      <ul className="mt-1 divide-y divide-border">
        {sources.map((source, i) => (
          <li key={JSON.stringify([source.document_id, source.citation_id])} className="py-1.5">
            <details>
              <summary className="cursor-pointer rounded text-text-muted hover:text-text">
                <span className="mx-1 font-bold ">[{source.citation_id}]</span>
                <span className="font-light">{source.filename.split(".")[0]}</span>
                {source.page_number !== null && ` · PDF page ${source.page_number}`}
              </summary>
              <blockquote className="mt-2 whitespace-pre-wrap break-words border-l-2 border-border pl-3 text-text-muted">
                {source.passage}
              </blockquote>
            </details>
          </li>
        ))}
      </ul>
    </section>
  );
}
