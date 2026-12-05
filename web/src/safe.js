// Links built from model output, saved plan JSON or third-party posts go through here: only web and mail links survive.
const OK = new Set(['http:', 'https:', 'mailto:']);
export function safeHref(u) {
  if (typeof u !== 'string' || !u.trim()) return undefined;
  try { return OK.has(new URL(u.trim(), location.href).protocol) ? u.trim() : undefined; } catch { return undefined; }
}
// A link typed by a person: web links only. A missing scheme gets https://, any other scheme is dropped.
export function withScheme(t) {
  const v = String(t || '').trim();
  if (!v) return v;
  if (/^https?:\/\//i.test(v)) return v;
  return /^[a-z][a-z0-9+.-]*:\/\//i.test(v) ? '' : 'https://' + v;
}
