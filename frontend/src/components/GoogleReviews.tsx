import { ArrowUpRight, Star } from "lucide-react";
import { cacheLife } from "next/cache";

type Review = {
  rating: number;
  relativePublishTimeDescription?: string;
  text?: { text: string };
  originalText?: { text: string };
  authorAttribution?: { displayName?: string; uri?: string };
};

type Place = { rating?: number; userRatingCount?: number; googleMapsUri?: string; reviews?: Review[] };

async function loadPlace(): Promise<Place | null> {
  "use cache";
  cacheLife("hours");
  const key = process.env.GOOGLE_PLACES_API_KEY;
  const id = process.env.GOOGLE_PLACE_ID;
  if (!key || !id) return null;
  try {
    const res = await fetch(`https://places.googleapis.com/v1/places/${encodeURIComponent(id)}?languageCode=en`, {
      headers: { "X-Goog-Api-Key": key, "X-Goog-FieldMask": "rating,userRatingCount,reviews,googleMapsUri" },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    return (await res.json()) as Place;
  } catch {
    return null;
  }
}

function Stars({ value, className = "size-4" }: { value: number; className?: string }) {
  return (
    <span className="inline-flex gap-0.5" aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          className={`${className} ${n <= Math.round(value) ? "fill-accent text-accent" : "fill-transparent text-border-strong"}`}
          strokeWidth={1.5}
          aria-hidden
        />
      ))}
    </span>
  );
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join("");
}

export async function GoogleReviews() {
  const place = await loadPlace();
  const reviews = (place?.reviews ?? []).filter((r) => (r.text?.text ?? r.originalText?.text)?.trim());
  if (!place?.rating || reviews.length === 0) return null;

  return (
    <section id="reviews" aria-labelledby="reviews-title" className="mx-auto max-w-6xl scroll-mt-24 px-4 pb-16 sm:pb-24">
      <div className="grid gap-6 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.16em] text-highlight uppercase">Reviews on Google</p>
          <h2 id="reviews-title" className="mt-3 font-display text-[clamp(30px,3.6vw,46px)] leading-[1.05] font-bold tracking-[-0.02em]">
            What our customers
            <br />
            <span className="text-highlight">say about us.</span>
          </h2>
        </div>
        <div className="flex items-center gap-4 rounded-2xl bg-surface-2 px-5 py-4">
          <span className="font-display text-5xl leading-none font-bold tracking-tight tabular-nums">{place.rating.toFixed(1)}</span>
          <span>
            <Stars value={place.rating} />
            <span className="mt-1 block text-sm text-muted">
              {place.userRatingCount ? `${place.userRatingCount.toLocaleString("en-IN")} reviews on Google` : "Rating on Google"}
            </span>
          </span>
        </div>
      </div>

      <ul className="scrollbar-none -mx-4 mt-10 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 lg:mx-0 lg:grid lg:grid-cols-3 lg:overflow-visible lg:px-0">
        {reviews.map((r, i) => {
          const name = r.authorAttribution?.displayName ?? "Google user";
          const text = (r.text?.text ?? r.originalText?.text ?? "").trim();
          return (
            <li
              key={`${name}-${i}`}
              className={`flex w-[min(85vw,360px)] shrink-0 snap-start flex-col rounded-3xl border border-border bg-surface p-5 lg:w-auto ${i > 2 ? "lg:hidden" : ""}`}
            >
              <Stars value={r.rating} className="size-3.5" />
              <p className="mt-3 line-clamp-6 text-[15px] leading-relaxed">{text}</p>
              <div className="mt-auto flex items-center gap-3 pt-5">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-2 text-xs font-bold">{initials(name)}</span>
                <span className="min-w-0">
                  {r.authorAttribution?.uri ? (
                    <a href={r.authorAttribution.uri} target="_blank" rel="noopener noreferrer" className="block truncate text-sm font-semibold hover:underline">
                      {name}
                    </a>
                  ) : (
                    <span className="block truncate text-sm font-semibold">{name}</span>
                  )}
                  <span className="block text-xs text-muted">{r.relativePublishTimeDescription ?? "On Google"}</span>
                </span>
              </div>
            </li>
          );
        })}
      </ul>

      {place.googleMapsUri && (
        <a
          href={place.googleMapsUri}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold underline-offset-4 hover:underline"
        >
          See all reviews on Google <ArrowUpRight className="size-4" aria-hidden />
        </a>
      )}
    </section>
  );
}
