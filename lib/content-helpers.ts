/** Strip HTML tags and collapse whitespace into a plain-text preview. */
export function stripHtml(html: string, maxLength = 140): string {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/** Normalize relative JSON asset paths into root-relative URLs. */
export function normalizeImg(raw: string): string {
  if (raw.startsWith('http') || raw.startsWith('/')) return raw;
  return `/${raw.replace(/^\.\.\//, '')}`;
}

/** Remove the "Nivel " prefix from routine levels (e.g. "Nivel Principiante" → "Principiante"). */
export function formatRoutineLevel(level?: string): string {
  return (level ?? '').replace(/^Nivel\s+/i, '').trim();
}
