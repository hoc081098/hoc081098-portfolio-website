'use client'

import {
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type RefObject,
} from 'react'
import { CaretDownIcon } from '@phosphor-icons/react'
import clsx from 'clsx'

type Heading = {
  id: string
  text: string
  isSubheading: boolean
}

function HeadingLinks({
  headings,
  activeId,
  onClick,
}: {
  headings: Heading[]
  activeId: string | null
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void
}) {
  return (
    <ul className="border-s border-zinc-200 dark:border-zinc-700">
      {headings.map(({ id, text, isSubheading }) => (
        <li key={id}>
          <a
            href={`#${encodeURIComponent(id)}`}
            aria-current={id === activeId ? 'location' : undefined}
            onClick={onClick}
            className={clsx(
              '-ms-px block border-s py-1.5 pe-2 text-sm leading-5 wrap-break-word transition-colors',
              'focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-violet-500',
              isSubheading ? 'ps-7' : 'ps-3',
              id === activeId
                ? 'border-violet-500 bg-violet-500/5 text-violet-700 dark:border-violet-400 dark:bg-violet-400/10 dark:text-violet-300'
                : 'border-transparent text-zinc-600 hover:text-violet-700 dark:text-zinc-400 dark:hover:text-violet-300',
            )}
          >
            {text}
          </a>
        </li>
      ))}
    </ul>
  )
}

export function ArticleTableOfContents({
  contentRef,
  language,
}: {
  contentRef: RefObject<HTMLDivElement>
  language: string
}) {
  const [headings, setHeadings] = useState<Heading[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const disclosureRef = useRef<HTMLDetailsElement>(null)
  const desktopNavRef = useRef<HTMLElement>(null)
  const label = /^vi(?:-|$)/i.test(language) ? 'Trong bài này' : 'On this page'

  useEffect(() => {
    const content = contentRef.current
    if (!content) return

    const sections = Array.from(
      content.querySelectorAll<HTMLHeadingElement>('h2[id], h3[id]'),
    )
      .map((element) => ({
        element,
        id: element.id,
        text: element.textContent?.trim() ?? '',
        isSubheading: element.tagName === 'H3',
      }))
      .filter(({ id, text }) => id && text)

    setHeadings(sections)
    const firstHeading = sections[0]?.element
    if (!firstHeading) return

    let frame: number | null = null
    let scrollMargin = parseFloat(
      getComputedStyle(firstHeading).scrollMarginTop,
    )

    function updateActiveHeading() {
      frame = null
      let currentId: string | null = null
      for (const { element, id } of sections) {
        if (element.getBoundingClientRect().top > scrollMargin + 1) break
        currentId = id
      }

      // The last heading can be too close to the end to reach the reading line.
      const atBottom =
        window.scrollY > 0 &&
        window.scrollY + window.innerHeight >=
          document.documentElement.scrollHeight - 1
      setActiveId(atBottom ? sections[sections.length - 1].id : currentId)
    }

    function scheduleUpdate() {
      if (frame === null) frame = requestAnimationFrame(updateActiveHeading)
    }

    const resizeObserver = new ResizeObserver(() => {
      scrollMargin = parseFloat(getComputedStyle(firstHeading).scrollMarginTop)
      scheduleUpdate()
    })
    resizeObserver.observe(content)
    window.addEventListener('scroll', scheduleUpdate, { passive: true })
    window.addEventListener('resize', scheduleUpdate)
    window.addEventListener('hashchange', scheduleUpdate)
    scheduleUpdate()

    return () => {
      resizeObserver.disconnect()
      window.removeEventListener('scroll', scheduleUpdate)
      window.removeEventListener('resize', scheduleUpdate)
      window.removeEventListener('hashchange', scheduleUpdate)
      if (frame !== null) cancelAnimationFrame(frame)
    }
  }, [contentRef])

  useEffect(() => {
    const nav = desktopNavRef.current
    const current = nav?.querySelector('[aria-current="location"]')
    if (!nav || !current || nav.clientHeight === 0) return

    const link = current.getBoundingClientRect()
    const bounds = nav.getBoundingClientRect()
    if (link.top < bounds.top) nav.scrollTop += link.top - bounds.top
    if (link.bottom > bounds.bottom)
      nav.scrollTop += link.bottom - bounds.bottom
  }, [activeId])

  function closeDisclosure(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (disclosureRef.current) disclosureRef.current.open = false
  }

  if (headings.length === 0) return null

  return (
    <>
      <details
        ref={disclosureRef}
        className="group mt-8 rounded-xl border border-zinc-200 bg-white xl:hidden dark:border-zinc-700/70 dark:bg-zinc-800/50"
      >
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-zinc-800 focus-visible:outline-2 focus-visible:outline-violet-500 dark:text-zinc-100 [&::-webkit-details-marker]:hidden">
          {label}
          <CaretDownIcon
            aria-hidden="true"
            className="size-4 shrink-0 text-zinc-500 group-open:rotate-180 dark:text-zinc-400"
          />
        </summary>
        <nav aria-label={label} className="px-4 pb-3">
          <HeadingLinks
            headings={headings}
            activeId={activeId}
            onClick={closeDisclosure}
          />
        </nav>
      </details>

      <aside className="hidden pt-1 xl:col-start-2 xl:row-span-3 xl:row-start-1 xl:block">
        <nav
          ref={desktopNavRef}
          aria-label={label}
          className="sticky top-24 max-h-[calc(100dvh-7rem)] overflow-y-auto"
        >
          <p className="mb-3 text-sm font-semibold text-zinc-800 dark:text-zinc-100">
            {label}
          </p>
          <HeadingLinks headings={headings} activeId={activeId} />
        </nav>
      </aside>
    </>
  )
}
