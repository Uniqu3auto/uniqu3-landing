import photosFile from "../../data/photos.json";

export function JobPhotos() {
  return (
    <section id="photos" className="mx-auto max-w-6xl px-5 py-8" aria-labelledby="photos-heading">
      <p className="text-xs uppercase tracking-[0.22em] text-gold">From the job</p>
      <h2 id="photos-heading" className="mt-3 text-3xl font-semibold tracking-tight sm:text-4xl">
        Photos
      </h2>
      <p className="mt-3 max-w-2xl text-sm text-mist">
        Real photos from the owner&apos;s work. {photosFile.items.length} pictures, no stock images.
      </p>
      <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {photosFile.items.map((photo: { src: string; alt: string }) => (
          <figure key={photo.src} className="overflow-hidden rounded-2xl border border-white/10 bg-black/20" data-testid="job-photo">
            <img src={photo.src} alt={photo.alt} className="aspect-[3/4] w-full object-cover" loading="lazy" />
          </figure>
        ))}
      </div>
    </section>
  );
}
