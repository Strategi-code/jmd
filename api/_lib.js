/**
 * Blog from the Strategi CMS (client.strategi.is), rendered on request.
 *
 * The site is static HTML, so /blog/, /blog/<slug>/ and /blog-sitemap.xml are
 * served by these functions (see the rewrites in vercel.json). The page frame
 * (head, styles, header, footer) is read from company/index.html at run time,
 * so the blog keeps the site's look whenever the site changes.
 *
 * Host settings (server-side only):
 *   STRATEGI_CMS_API_KEY   required: the org's key (CMS: API Keys)
 *   STRATEGI_CMS_ORG_SLUG  optional, default jmd-enterprises
 *   STRATEGI_CMS_URL       optional, default https://client.strategi.is
 * Without the key the blog shows no posts and is kept out of search.
 *
 * Pages are cached at the edge for 60 seconds, so a post the CMS publishes or
 * changes is live within about a minute; a brand-new post's own page is live at once.
 */
const fs = require('node:fs')
const path = require('node:path')

const SITE = 'https://www.jmd-entp.com'
const BASE = (process.env.STRATEGI_CMS_URL || 'https://client.strategi.is').replace(/\/+$/, '')
const KEY = process.env.STRATEGI_CMS_API_KEY
const ORG = process.env.STRATEGI_CMS_ORG_SLUG || 'jmd-enterprises'

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])

/** JSON for a <script type="application/ld+json">: "</" can't close the tag early. */
const ld = (o) => (o ? `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>` : '')

async function cms(p, params = {}) {
  if (!KEY) return null
  const url = new URL(BASE + p)
  url.searchParams.set('site', ORG)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
  try {
    const res = await fetch(url, { headers: { Authorization: `Bearer ${KEY}` } })
    if (!res.ok) {
      if (res.status !== 404) console.error(`cms: ${p} answered ${res.status}`)
      return null
    }
    return await res.json()
  } catch (err) {
    console.error(`cms: ${p} failed: ${err && err.message}`)
    return null
  }
}

/** Every published post, newest first. */
async function getPosts() {
  const posts = []
  let cursor = ''
  for (let page = 0; page < 20; page++) {
    const data = await cms('/api/v1/posts', { limit: '50', ...(cursor ? { cursor } : {}) })
    if (!data) break
    posts.push(...(data.posts || []))
    if (!data.next_cursor) break
    cursor = data.next_cursor
  }
  return posts
}

const getPost = (slug) => cms(`/api/v1/posts/${encodeURIComponent(slug)}`)

/** A post's address on this site. The site uses trailing slashes everywhere. */
const postPath = (p) => `/blog/${p.category && p.category.slug ? `${p.category.slug}/` : ''}${p.slug}/`

/** The CMS cuts long meta titles with "…"; the post's own title stands in, whole. */
const wholeTitle = (cut, title) =>
  cut && cut.endsWith('…') && title.startsWith(cut.slice(0, -1).trimEnd()) ? title : cut || title

const fmtDate = (iso) =>
  iso ? new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Asia/Kolkata' }) : ''

let frame
/** Head start, styles, body top (through the header) and footer, from the About page. */
function getFrame() {
  if (frame) return frame
  const html = fs.readFileSync(path.join(process.cwd(), 'company', 'index.html'), 'utf8')
  const cut = (a, b, from = 0) => {
    const i = html.indexOf(a, from)
    const j = html.indexOf(b, i)
    if (i < 0 || j < 0) throw new Error(`blog frame: ${a} … ${b} not found in company/index.html`)
    return html.slice(i, j + b.length)
  }
  const headStart = html.slice(0, html.indexOf('<title>'))
  const style = cut('<style>', '</style>')
  const top = cut('<body>', '</header>')
    // No nav item is the current page on the blog.
    .replace('style="text-decoration: none; font-weight: 600"', 'style="text-decoration: none"')
  const bottom = html.slice(html.indexOf('<footer'))
  frame = { headStart, style, top, bottom }
  return frame
}

const BLOG_CSS = `<style>
.blog-hero{background:#E81D2C;color:#fff;border-radius:0 0 160px 0;padding:56px 32px 96px}
.blog-hero>div{max-width:1376px;margin:0 auto}
.blog-hero h1{font-family:'Inter Tight',Inter,sans-serif;font-weight:600;font-size:clamp(34px,5vw,64px);line-height:1.05;letter-spacing:-.02em;margin:0;max-width:22ch}
.blog-hero p{font-size:18px;max-width:60ch;margin:18px 0 0;opacity:.92}
.blog-hero .crumbs{font-size:14px;margin:0 0 18px;opacity:.85}.blog-hero .crumbs a{color:#fff}
.blog-wrap{max-width:1376px;margin:0 auto;padding:64px 32px 96px}
.blog-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:28px;list-style:none;margin:0;padding:0}
.blog-card a{display:flex;flex-direction:column;gap:12px;color:inherit;text-decoration:none;height:100%}
.blog-card img{width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:18px;background:#f2f2f2;display:block}
.blog-card .noimg img{width:55%;height:auto;aspect-ratio:auto;object-fit:contain;border-radius:0;background:none}.blog-card .noimg{aspect-ratio:16/9;border-radius:18px;background:#f4f4f4;display:flex;align-items:center;justify-content:center;font-family:'Inter Tight',sans-serif;font-weight:600;color:#E81D2C;font-size:22px}
.blog-card h2{font-family:'Inter Tight',Inter,sans-serif;font-size:22px;line-height:1.2;margin:0;font-weight:600}
.blog-card p{margin:0;color:#555;font-size:15px;line-height:1.5}
.blog-card .meta,.post-meta{font-family:'JetBrains Mono',monospace;font-size:12px;color:#777;text-transform:uppercase;letter-spacing:.04em}
.blog-card a:hover h2{text-decoration:underline}
.post{max-width:760px;margin:0 auto;padding:56px 32px 96px}
.post-cover{width:100%;border-radius:22px;display:block;margin:0 0 36px}
.post-body{font-size:18px;line-height:1.7;color:#1a1a1a}
.post-body h2{font-family:'Inter Tight',Inter,sans-serif;font-size:30px;line-height:1.2;margin:48px 0 14px;font-weight:600;letter-spacing:-.01em}
.post-body h3{font-family:'Inter Tight',Inter,sans-serif;font-size:22px;margin:32px 0 10px;font-weight:600}
.post-body p,.post-body ul,.post-body ol{margin:0 0 18px}.post-body li{margin:0 0 8px}
.post-body a{color:#E81D2C}
.post-body img{max-width:100%;height:auto;border-radius:14px}
.post-body blockquote{margin:24px 0;padding:4px 0 4px 20px;border-left:4px solid #E81D2C;color:#333}
.post-body table{width:100%;border-collapse:collapse;margin:24px 0;font-size:15px;display:block;overflow-x:auto}
.post-body th,.post-body td{border:1px solid #e3e3e3;padding:10px 12px;text-align:left;vertical-align:top}
.post-body th{background:#f6f6f6;font-weight:600}
.post-author{margin:48px 0 0;padding:24px;border-radius:18px;background:#f6f6f6;font-size:15px;line-height:1.6}
.post-author strong{display:block;font-size:17px}
.post-cta{margin:40px 0 0;padding:32px;border-radius:24px;background:#000;color:#fff}
.post-cta h2{font-family:'Inter Tight',sans-serif;margin:0 0 10px;font-size:26px;font-weight:600}
.post-cta p{margin:0 0 20px;color:#cfcfcf}
.post-cta a{display:inline-flex;align-items:center;min-height:48px;padding:0 24px;border-radius:999px;background:#E81D2C;color:#fff;text-decoration:none;font-weight:500}
.related{max-width:1376px;margin:0 auto;padding:0 32px 96px}
.related h2{font-family:'Inter Tight',sans-serif;font-size:28px;margin:0 0 24px;font-weight:600}
@media (max-width:700px){.blog-hero{border-radius:0 0 80px 0;padding:40px 20px 72px}.blog-wrap,.post,.related{padding-left:20px;padding-right:20px}}
</style>`

function page({ title, description, canonical, head = '', body, noindex = false }) {
  const f = getFrame()
  return `${f.headStart}<title>${esc(title)}</title>${
    description ? `<meta name="description" content="${esc(description)}">` : ''
  }${canonical ? `<link rel="canonical" href="${esc(canonical)}">` : ''}${
    noindex ? '<meta name="robots" content="noindex">' : ''
  }
<link rel="icon" href="/img/jmd-logo.png">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400..700&family=Inter:wght@400..600&family=JetBrains+Mono:wght@400;500&display=swap">${f.style}${BLOG_CSS}${head}</head>${f.top}
${body}
${f.bottom}`
}

function send(res, status, html, cache = true) {
  res.statusCode = status
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.setHeader('Cache-Control', cache ? 'public, max-age=0, s-maxage=60, stale-while-revalidate=300' : 'no-store')
  res.end(html)
}

module.exports = { SITE, KEY, esc, ld, getPosts, getPost, postPath, wholeTitle, fmtDate, page, send }
