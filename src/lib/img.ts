/** Serve a /public image through the Netlify Image CDN at a given width. */
export const cdn = (src: string, w: number, h?: number) =>
  `/.netlify/images?url=${encodeURIComponent(src)}&w=${w}${h ? `&h=${h}&fit=cover` : ''}&fm=webp&q=72`
