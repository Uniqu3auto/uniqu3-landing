import reviewsFile from "../../data/reviews.json";

type Review = {
  name: string;
  date: string;
  service: string | null;
  text: string;
  proReply: string | null;
};

function optionalText(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function reviews(): Review[] {
  if (!Array.isArray(reviewsFile.reviews)) return [];
  const items: Review[] = [];
  for (const review of reviewsFile.reviews) {
    if (!review || review.rating !== 5) continue;
    if (typeof review.name !== "string" || typeof review.text !== "string" || typeof review.date !== "string") {
      continue;
    }
    items.push({
      name: review.name,
      date: review.date,
      service: optionalText(review.service),
      text: review.text,
      proReply: optionalText(review.pro_reply),
    });
  }
  return items;
}

export function Reviews() {
  const items = reviews();
  return (
    <section id="reviews" className="bg-[#fffaf0] px-5 py-16 text-[#292b26]" aria-labelledby="reviews-heading">
      <div className="mx-auto flex max-w-6xl flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="reviews-heading" className="text-4xl font-semibold tracking-tight">
            Mechanic Reviews
          </h2>
          <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#5c584f]">
            Published customer reviews, kept word for word. UNIQU3&apos;s own reviews are not live yet.
          </p>
        </div>
        <p className="inline-flex w-fit rounded-full border border-gold bg-white px-4 py-2 text-sm" data-testid="jobs-completed">
          <span className="text-gold">1,200+</span>
          <span className="ml-2">jobs completed</span>
        </p>
      </div>
      <div className="mx-auto mt-8 grid max-w-6xl gap-4 lg:grid-cols-2">
        {items.map((review, index) => (
          <article key={`${review.name}-${review.date}-${index}`} className="rounded-3xl border border-gold/40 bg-white p-5" data-testid="review-card">
            <p className="text-gold" aria-label="5 stars">★★★★★</p>
            <h3 className="mt-2 text-lg font-semibold">{review.name}</h3>
            <p className="mt-1 text-sm text-[#5c584f]">
              {review.date}
              {review.service ? (
                <>
                  <span className="px-2 text-ash">·</span>
                  {review.service}
                </>
              ) : null}
            </p>
            <p className="mt-4 whitespace-pre-wrap leading-relaxed text-[#292b26]">{review.text}</p>
            {review.proReply ? (
              <p className="mt-4 border-t border-white/10 pt-4 text-sm text-[#C8C9C2]">
                <span className="font-semibold text-[#292b26]">Reply. </span>
                {review.proReply}
              </p>
            ) : null}
          </article>
        ))}
      </div>
    </section>
  );
}
