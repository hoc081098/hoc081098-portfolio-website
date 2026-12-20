import { type MetadataRoute } from 'next'
import {
  getAllArticles,
  getAllArticleSeries,
  getArticlesBySeries,
  type Instant,
} from '@/lib/articles'
import { siteUrlFor } from '@/lib/site-url'

// Update these dates when the primary page content or its curated links change.
// Initial values come from the last meaningful content changes in Git history.
const pageUpdatedAt = {
  home: '2026-08-11T09:42:10Z',
  about: '2026-08-12T15:43:18Z',
  articles: '2026-08-06T09:02:59Z',
  projects: '2026-08-09T18:26:42Z',
  uses: '2026-07-26T19:02:43Z',
} satisfies Record<string, Instant>

function latestUpdate(updates: Instant[]): Instant {
  return updates.reduce(
    (latest, update) => (update > latest ? update : latest),
    '1970-01-01T00:00:00Z',
  )
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [articles, series] = await Promise.all([
    getAllArticles(),
    getAllArticleSeries(),
  ])

  const articleUpdates = articles.map((article) => article.lastUpdatedAt)
  const homeLastModified = latestUpdate([
    pageUpdatedAt.home,
    ...articleUpdates.slice(0, 4),
  ])
  const articleIndexLastModified = latestUpdate([
    pageUpdatedAt.articles,
    ...articleUpdates,
  ])

  const articleUrls: MetadataRoute.Sitemap = articles.map((article) => ({
    url: siteUrlFor(`/articles/${article.slug}`),
    lastModified: new Date(article.lastUpdatedAt),
    changeFrequency: 'monthly',
    priority: 0.8,
  }))

  const seriesUrls = await Promise.all(
    series.map(async (s) => {
      let seriesArticles = await getArticlesBySeries(s.slug)
      let lastUpdatedAt = latestUpdate([
        s.lastUpdatedAt,
        ...seriesArticles.map((article) => article.lastUpdatedAt),
      ])

      return {
        url: siteUrlFor(`/series/${s.slug}`),
        lastModified: new Date(lastUpdatedAt),
        changeFrequency: 'monthly' as const,
        priority: 0.7,
      }
    }),
  )

  return [
    {
      url: siteUrlFor('/'),
      lastModified: new Date(homeLastModified),
      changeFrequency: 'monthly',
      priority: 1,
    },
    {
      url: siteUrlFor('/about'),
      lastModified: new Date(pageUpdatedAt.about),
      changeFrequency: 'monthly',
      priority: 0.9,
    },
    {
      url: siteUrlFor('/articles'),
      lastModified: new Date(articleIndexLastModified),
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: siteUrlFor('/projects'),
      lastModified: new Date(pageUpdatedAt.projects),
      changeFrequency: 'monthly',
      priority: 0.7,
    },
    {
      url: siteUrlFor('/uses'),
      lastModified: new Date(pageUpdatedAt.uses),
      changeFrequency: 'monthly',
      priority: 0.5,
    },
    // Series urls: root series page + individual series pages
    ...(series.length > 0
      ? [
          {
            url: siteUrlFor('/series'),
            lastModified: new Date(
              Math.max(
                ...seriesUrls.map((item) => item.lastModified.getTime()),
              ),
            ),
            changeFrequency: 'monthly' as const,
            priority: 0.7,
          },
        ]
      : []),
    ...seriesUrls,
    // Article urls
    ...articleUrls,
  ]
}
