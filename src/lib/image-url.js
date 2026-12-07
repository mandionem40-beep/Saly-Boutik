// Les anciennes photos (hébergées par Base44) sont servies par son service d'images,
// redimensionnées et compressées. Les nouvelles photos (Supabase) sont servies telles quelles.
const PUBLIC_FILE = /^https?:\/\/base44\.app\/api\/apps\/([^/]+)\/files\/mp\/public\/\1\/(.+)$/i;

export function optimizedImage(url) {
  const raw = String(url || "").trim();
  if (!raw) return raw;
  const match = PUBLIC_FILE.exec(raw);
  if (!match) return raw;
  return `https://media.base44.com/images/public/${match[1]}/${match[2]}`;
}
