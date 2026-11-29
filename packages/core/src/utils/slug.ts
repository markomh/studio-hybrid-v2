/**
 * Converts a string into a URL-friendly slug.
 * Rules: lowercase, remove accents, spaces to hyphens, remove special chars.
 */
export function slugify(text: string): string {
  return text
    .toString()
    .normalize('NFD') // separate accents from characters
    .replace(/[\u0300-\u036f]/g, '') // remove accents
    .toLowerCase()
    .trim()
    .replace(/\s+/g, '-') // spaces to hyphens
    .replace(/[^\w-]+/g, '') // remove non-word chars (except hyphens)
    .replace(/--+/g, '-') // collapse multiple hyphens
    .replace(/^-+/, '') // trim leading hyphen
    .replace(/-+$/, ''); // trim trailing hyphen
}
