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
// A request path assembled from ids: rebuilt one character at a time from a fixed alphabet, so nothing else can reach fetch().
const PATH_CHARS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/-_';
export function cleanPath(p) {
  // Doubled slashes are collapsed too: '//host/x' would otherwise be read as another site.
  return Array.from(String(p ?? ''), (c) => PATH_CHARS.charAt(PATH_CHARS.indexOf(c))).join('').replace(/\/{2,}/g, '/');
}
