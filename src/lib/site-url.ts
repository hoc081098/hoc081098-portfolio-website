export const siteUrl = new URL(
  process.env.NEXT_PUBLIC_SITE_URL ?? 'https://portfolio.hoc081098.dev',
).origin

export function siteUrlFor(path: string) {
  return new URL(path, siteUrl).href
}
