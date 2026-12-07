// /blog-sitemap.xml : the blog index and every published post. Listed in robots.txt. See _lib.js.
const { SITE, esc, getPosts, postPath } = require('./_lib')

module.exports = async (req, res) => {
  const posts = await getPosts()
  const urls = posts.length ? [`<url><loc>${SITE}/blog/</loc></url>`] : []
  for (const p of posts) {
    const mod = p.date_modified || p.published_at
    urls.push(`<url><loc>${esc(SITE + postPath(p))}</loc>${mod ? `<lastmod>${esc(new Date(mod).toISOString())}</lastmod>` : ''}</url>`)
  }
  res.statusCode = 200
  res.setHeader('Content-Type', 'application/xml; charset=utf-8')
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=300')
  res.end(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join('')}</urlset>`)
}
