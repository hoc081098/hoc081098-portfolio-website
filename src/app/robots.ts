import { type MetadataRoute } from 'next'
import { siteUrlFor } from '@/lib/site-url'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
      },
      {
        userAgent: 'facebookexternalhit',
        allow: '/',
      },
    ],
    sitemap: siteUrlFor('/sitemap.xml'),
  }
}

