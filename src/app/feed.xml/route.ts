import assert from 'assert'
import * as cheerio from 'cheerio'
import { Feed } from 'feed'
import { siteUrl, siteUrlFor } from '@/lib/site-url'

export async function GET(req: Request) {
  if (!process.env.NEXT_PUBLIC_SITE_URL) {
    throw Error('Missing NEXT_PUBLIC_SITE_URL environment variable')
  }

  let author = {
    name: 'Petrus Nguyễn Thái Học (hoc081098)',
    email: 'hoc081098@gmail.com',
  }

  // A protected preview needs the visitor's authentication cookie on same-origin requests.
  const isPreview = process.env.VERCEL_ENV === 'preview'
  const headers = new Headers()
  const cookie = req.headers.get('cookie')
  if (isPreview && cookie) headers.set('cookie', cookie)

  let feed = new Feed({
    title: author.name,
    description:
      'Articles on mobile development, backend services, reactive programming, and clean architecture.',
    author,
    id: siteUrl,
    link: siteUrl,
    image: siteUrlFor('/favicon.ico'),
    favicon: siteUrlFor('/favicon.ico'),
    copyright: `All rights reserved ${new Date().getFullYear()}`,
    feedLinks: {
      rss2: siteUrlFor('/feed.xml'),
    },
  })

  let articleIds = require
    .context('../articles', true, /\/page\.mdx$/)
    .keys()
    .filter((key) => key.startsWith('./'))
    .map((key) => key.slice(2).replace(/\/page\.mdx$/, ''))

  for (let id of articleIds) {
    let url = String(new URL(`/articles/${id}`, req.url))
    let response = await fetch(url, {
      headers,
      redirect: 'manual',
      ...(isPreview && { cache: 'no-store' }),
    })
    if (!response.ok) {
      throw new Error(`Unable to fetch article ${id}: HTTP ${response.status}`)
    }
    let html = await response.text()
    let $ = cheerio.load(html)

    let publicUrl = siteUrlFor(`/articles/${id}`)
    let article = $('article').first()
    let title = article.find('h1').first().text()
    let createdAt = article
      .find('time[data-created-at]')
      .first()
      .attr('datetime')
    let content = article.find('[data-mdx-content]').first().html()

    assert(typeof title === 'string')
    assert(typeof createdAt === 'string')
    assert(typeof content === 'string')

    feed.addItem({
      title,
      id: publicUrl,
      link: publicUrl,
      content,
      author: [author],
      contributor: [author],
      date: new Date(`${createdAt}T00:00:00Z`),
    })
  }

  return new Response(feed.rss2(), {
    status: 200,
    headers: {
      'content-type': 'application/xml',
      'cache-control': isPreview ? 'private, no-store' : 's-maxage=31556952',
    },
  })
}
