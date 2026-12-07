// /blog/<slug>/ (or /blog/<category>/<slug>/) : one post from the Strategi CMS. See _lib.js.
const { SITE, esc, ld, getPost, postPath, wholeTitle, fmtDate, page, send } = require('./_lib')

function notFound(res) {
  const body = `<section class="blog-hero"><div><p class="crumbs"><a href="/blog/">Export insights</a></p><h1>Article not found</h1><p>It may have moved. See <a href="/blog/" style="color:#fff">all articles</a>.</p></div></section>`
  send(res, 404, page({ title: 'Article not found | JMD Enterprises', body, noindex: true }), false)
}

module.exports = async (req, res) => {
  const slug = String((req.query && req.query.slug) || '').trim()
  if (!/^[a-z0-9][a-z0-9-]{0,200}$/i.test(slug)) return notFound(res)
  const p = await getPost(slug)
  if (!p || !p.slug) return notFound(res)

  // One address per post: a different category (or none) redirects to the right one.
  const want = postPath(p)
  const asked = String(req.query.category || '')
  const wantCategory = (p.category && p.category.slug) || ''
  if (asked !== wantCategory) {
    res.statusCode = 308
    res.setHeader('Location', want)
    return res.end()
  }

  const url = SITE + want
  const m = p.meta || {}
  const title = wholeTitle(m.title, p.title)
  const description = m.description || p.excerpt || ''
  const image = m.og_image_url || (p.featured_image && p.featured_image.url_wide) || `${SITE}/img/jmd-logo.png`
  const ogTitle = wholeTitle(m.og_title, p.title)

  const head = `<meta property="og:type" content="article"><meta property="og:title" content="${esc(ogTitle)}"><meta property="og:description" content="${esc(
    m.og_description || description
  )}"><meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${esc(image)}"><meta property="og:site_name" content="JMD Enterprises"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${esc(
    wholeTitle(m.twitter_title, p.title)
  )}"><meta name="twitter:description" content="${esc(m.twitter_description || description)}"><meta name="twitter:image" content="${esc(m.twitter_image || image)}">${
    p.published_at ? `<meta property="article:published_time" content="${esc(p.published_at)}">` : ''
  }${p.date_modified ? `<meta property="article:modified_time" content="${esc(p.date_modified)}">` : ''}${articleLd(p, url, image)}${ld(
    p.schema && p.schema.faq
  )}${ld({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
      { '@type': 'ListItem', position: 2, name: 'Export insights', item: `${SITE}/blog/` },
      { '@type': 'ListItem', position: 3, name: p.title, item: url },
    ],
  })}`

  const meta = [
    p.author && p.author.name ? `By ${p.author.name}` : '',
    fmtDate(p.published_at),
    p.reading_time_minutes ? `${p.reading_time_minutes} min read` : '',
  ]
    .filter(Boolean)
    .join(' · ')
  const cover = p.featured_image
    ? `<img class="post-cover" src="${esc(p.featured_image.url_wide || p.featured_image.url)}" alt="${esc(p.featured_image.alt || '')}" width="1200" height="630">`
    : ''
  const author =
    p.author && p.author.name
      ? `<aside class="post-author"><strong>${esc(p.author.name)}</strong>${p.author.bio ? esc(p.author.bio) : ''}${
          p.author.url ? ` <a href="${esc(p.author.url)}" rel="noopener" target="_blank" style="color:#E81D2C">Profile</a>` : ''
        }</aside>`
      : ''
  const related = (p.related || []).slice(0, 3)
  const relatedHtml = related.length
    ? `<section class="related"><h2>More from JMD</h2><ul class="blog-grid">${related
        .map(
          (r) =>
            `<li class="blog-card"><a href="${esc(postPath(r))}"><span class="meta">${esc(fmtDate(r.published_at))}</span><h2>${esc(r.title)}</h2>${
              r.excerpt ? `<p>${esc(r.excerpt)}</p>` : ''
            }</a></li>`
        )
        .join('')}</ul></section>`
    : ''

  const body = `<section class="blog-hero"><div><p class="crumbs"><a href="/">Home</a> / <a href="/blog/">Export insights</a></p><h1>${esc(
    p.title
  )}</h1>${meta ? `<p class="post-meta" style="color:#fff;opacity:.85">${esc(meta)}</p>` : ''}</div></section>
<article class="post">${cover}<div class="post-body">${p.body_html || ''}</div>${author}
<div class="post-cta"><h2>Sourcing Indian brands?</h2><p>Tell us your market and the brands you need. We'll come back with a price list, lead time and the documents your shipment needs.</p><a href="/reach-out/">Reach out to us</a></div></article>
${relatedHtml}`

  send(res, 200, page({ title, description, canonical: url, head, body }))
}

/** The CMS's BlogPosting with this site's address, the whole headline and an image. */
function articleLd(p, url, image) {
  const a = p.schema && p.schema.article
  if (!a || typeof a !== 'object') return ''
  const out = { ...a, url, mainEntityOfPage: { '@type': 'WebPage', '@id': url } }
  if (typeof out.headline === 'string') out.headline = wholeTitle(out.headline, p.title)
  if (!out.image) out.image = image
  return ld(out)
}
