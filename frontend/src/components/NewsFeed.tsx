import { LoadPlaceholder } from "@/components/LoadPlaceholder";
import { formatTime, isSafeHttpUrl } from "@/lib/format";
import type { NewsItem } from "@/lib/types";

type NewsFeedProps = {
  items: NewsItem[];
  loading?: boolean;
  error?: string | null;
  emptyMessage?: string;
};

export function NewsFeed({
  items,
  loading,
  error,
  emptyMessage = "No headlines are available right now.",
}: NewsFeedProps) {
  if (error) {
    return (
      <div className="rounded-2xl border border-rose-400/20 bg-rose-500/10 p-4 text-sm text-rose-100">
        {error}
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-3">
        {Array.from({ length: 4 }).map((_, index) => (
          <LoadPlaceholder key={index} className="h-20 rounded-2xl" />
        ))}
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-white/10 p-6 text-sm text-slate-400">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className="load-reveal space-y-3">
      {items.map((item) => {
        const href = isSafeHttpUrl(item.url) ? item.url : undefined;
        const content = (
          <>
            <div className="flex items-center justify-between gap-3 text-xs text-slate-400">
              <span>{item.publisher}</span>
              <span>{formatTime(item.publishedAt)}</span>
            </div>
            <h3 className="mt-2 text-sm font-medium leading-6 text-white">{item.title}</h3>
            {item.summary ? (
              <p className="mt-2 line-clamp-2 text-xs leading-5 text-slate-400">{item.summary}</p>
            ) : null}
            {item.relatedSymbols.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {item.relatedSymbols.slice(0, 4).map((symbol) => (
                  <span
                    key={symbol}
                    className="rounded-full bg-white/5 px-2 py-0.5 text-[11px] text-cyan-200"
                  >
                    {symbol}
                  </span>
                ))}
              </div>
            ) : null}
          </>
        );

        return href ? (
          <a
            key={item.id}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition hover:border-cyan-300/40 hover:bg-white/[0.05]"
          >
            {content}
          </a>
        ) : (
          <article
            key={item.id}
            className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
          >
            {content}
          </article>
        );
      })}
    </div>
  );
}
