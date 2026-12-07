function* elements(node) {
  if (
    node.type === 'element' ||
    node.type === 'mdxJsxFlowElement' ||
    node.type === 'mdxJsxTextElement'
  ) {
    yield node
  }

  for (const child of node.children ?? []) {
    yield* elements(child)
  }
}

function headingText(node) {
  if (node.type === 'text') return node.value
  if (node.tagName === 'img') return node.properties.alt ?? ''
  if (node.tagName === 'br' || node.name === 'br') return ' '

  return (node.children ?? []).map(headingText).join('')
}

function slugifyHeading(text) {
  return (
    text
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      .replaceAll('đ', 'd')
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '') || 'section'
  )
}

export default function rehypeArticleHeadings() {
  return (tree, file) => {
    if (
      !/(?:^|[/\\])src[/\\]app[/\\]articles[/\\][^/\\]+[/\\]page\.mdx$/.test(
        file.path,
      )
    )
      return

    const usedIds = new Set()
    const headings = []

    // Reserve authored IDs before generating any IDs for headings earlier in the article.
    for (const element of elements(tree)) {
      const idAttribute = element.attributes?.find(
        (attribute) => attribute.name === 'id',
      )
      const idExpression = idAttribute?.value?.data?.estree?.body[0]?.expression
      const id =
        element.properties?.id ??
        (idExpression?.type === 'Literal'
          ? idExpression.value
          : idAttribute?.value)

      if (typeof id === 'string' || typeof id === 'number') {
        usedIds.add(String(id))
      }

      const tag = element.tagName ?? element.name
      if ((tag === 'h2' || tag === 'h3') && id == null && !idAttribute) {
        headings.push(element)
      }
    }

    for (const heading of headings) {
      const baseId = slugifyHeading(headingText(heading))
      let id = baseId
      for (let suffix = 2; usedIds.has(id); suffix++) {
        id = `${baseId}-${suffix}`
      }
      usedIds.add(id)

      if (heading.type === 'element') {
        heading.properties.id = id
      } else {
        heading.attributes.unshift({
          type: 'mdxJsxAttribute',
          name: 'id',
          value: id,
        })
      }
    }
  }
}
