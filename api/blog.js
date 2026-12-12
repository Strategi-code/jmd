// /blog/ : every published post from the Strategi CMS, newest first. See _lib.js.
const { SITE, esc, ld, getPosts, postPath, fmtDate, page, send } = require('./_lib')

function card(p) {
  const img = p.featured_image
    ? `<img src="${esc(p.featured_image.url_card || p.featured_image.url)}" alt="${esc(p.featured_image.alt || '')}" loading="lazy" width="640" height="360">`
    : '<span class="noimg" aria-hidden="true"><img src="/img/jmd-logo.png" alt="" width="950" height="373"></span>'
  const meta = [fmtDate(p.published_at), p.reading_time_minutes ? `${p.reading_time_minutes} min read` : ''].filter(Boolean).join(' · ')
  return `<li class="blog-card"><a href="${esc(postPath(p))}">${img}<span class="meta">${esc(meta)}</span><h2>${esc(p.title)}</h2>${
    p.excerpt ? `<p>${esc(p.excerpt)}</p>` : ''
  }</a></li>`
}

module.exports = async (req, res) => {
  const posts = await getPosts()
  const title = 'Export insights for importers | JMD Enterprises'
  const description =
    'Guides for importers, distributors and wholesalers buying Indian food, alcoholic drink and personal care brands: sourcing, documents, shipping and the brands themselves.'
  const list = posts.length
    ? `<ul class="blog-grid">${posts.map(card).join('')}</ul>`
    : '<p style="font-size:18px;color:#555">Our first articles are on their way. Meanwhile, <a href="/reach-out/" style="color:#E81D2C">ask us anything</a> about sourcing Indian brands.</p>'
  const body = `<section class="blog-hero"><div><h1>Export insights</h1><p>${esc(description)}</p></div></section>
<div class="blog-wrap">${list}</div>`
  const schema = posts.length && {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'JMD Enterprises export insights',
    url: `${SITE}/blog/`,
    publisher: { '@type': 'Organization', name: 'JMD Enterprises', url: `${SITE}/` },
    blogPost: posts.slice(0, 20).map((p) => ({ '@type': 'BlogPosting', headline: p.title, url: SITE + postPath(p), datePublished: p.published_at })),
  }
  send(res, 200, page({ title, description, canonical: `${SITE}/blog/`, head: ld(schema), body, noindex: !posts.length }))
}
