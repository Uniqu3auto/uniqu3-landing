export type ZipPlace = { zip: string; city: string; state: string };

let cache: Promise<Record<string, [string, string]>> | null = null;

/**
 * Looks up a ZIP in the bundled US ZIP list (src/data/us-zips.json, from GeoNames).
 * The list is loaded only when needed, so it is not part of every page.
 * Returns null when the ZIP is not a real US ZIP code.
 */
export async function lookupZip(zip: string): Promise<ZipPlace | null> {
  if (!/^[0-9]{5}$/.test(zip)) return null;
  if (!cache) {
    cache = import("@/data/us-zips.json").then(
      (mod) => (mod.default ?? mod) as unknown as Record<string, [string, string]>,
    );
  }
  const table = await cache;
  const hit = table[zip];
  if (!hit) return null;
  return { zip, city: hit[0], state: hit[1] };
}

export const INVALID_ZIP_MESSAGE = "Please enter a valid US ZIP code.";

export function formatZipPlace(place: ZipPlace): string {
  const where = [place.city, place.state].filter(Boolean).join(", ");
  return where ? `${place.zip} \u00b7 ${where}` : place.zip;
}
