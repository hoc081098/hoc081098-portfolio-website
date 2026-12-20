import { profileData } from './profile-data'
import { siteUrl, siteUrlFor } from '@/lib/site-url'

const rssAlternates = {
  types: {
    'application/rss+xml': siteUrlFor('/feed.xml'),
  },
}

export function pageAlternates(path: string) {
  return {
    ...rssAlternates,
    canonical: siteUrlFor(path),
  }
}

export const seoMetadata = {
  metadataBase: new URL(siteUrl),
  title: {
    template: '%s - hoc081098',
    default: `${profileData.displayName}: ${profileData.brandHeadline}`,
  },
  description: profileData.seoDescription,
  alternates: rssAlternates,
}
