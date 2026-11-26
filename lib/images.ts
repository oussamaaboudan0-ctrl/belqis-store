/** Cloudinary delivery URL with automatic format/quality and a width/height cap (for plain <img> tags and OG images). */
export function cld(url: string | undefined | null, opts: { w?: number; h?: number; format?: 'auto' | 'jpg' } = {}): string {
  if (!url) return '';
  if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url;
  const parts = ['c_limit', 'q_auto', `f_${opts.format ?? 'auto'}`];
  if (opts.w) parts.push(`w_${opts.w}`);
  if (opts.h) parts.push(`h_${opts.h}`);
  return url.replace('/upload/', `/upload/${parts.join(',')}/`);
}
