export const YAHOO_FINANCE_LIVE_VIDEO_ID = "KQp-e_XQnDE";

const YOUTUBE_VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

type YoutubeEmbedProps = {
  videoId?: string;
  title?: string;
  compact?: boolean;
};

export function youtubeEmbedSrc(videoId: string): string | null {
  if (!YOUTUBE_VIDEO_ID.test(videoId)) {
    return null;
  }
  return `https://www.youtube.com/embed/${videoId}`;
}

export function YoutubeEmbed({
  videoId = YAHOO_FINANCE_LIVE_VIDEO_ID,
  title = "Yahoo Finance 24/7 Stream",
  compact = false,
}: YoutubeEmbedProps) {
  const src = youtubeEmbedSrc(videoId);

  if (!src) {
    return null;
  }

  return (
    <section
      aria-label={title}
      className={`overflow-hidden rounded-2xl border border-white/10 bg-[#101624] ${
        compact ? "w-full max-w-xl" : "w-full"
      }`}
    >
      <div className="flex items-center justify-between gap-3 px-4 py-2">
        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">Live market coverage</p>
        <p className="truncate text-sm text-slate-300">Yahoo Finance 24/7</p>
      </div>
      <div className="relative aspect-video w-full bg-black">
        <iframe
          className="absolute inset-0 h-full w-full"
          src={src}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
    </section>
  );
}
