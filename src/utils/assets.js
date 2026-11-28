/**
 * Resolve public static assets cleanly across local dev (/), custom domains,
 * and GitHub Pages project subpaths (e.g. /Learn-chinese/).
 */
export function assetUrl(path) {
  if (!path) return '';
  if (/^https?:\/\//.test(path) || path.startsWith('data:') || path.startsWith('blob:')) {
    return path;
  }
  const clean = path.replace(/^\/+/, '');
  const base = import.meta.env.BASE_URL || './';
  return `${base.endsWith('/') ? base : `${base}/`}${clean}`;
}
