import { forwardRef } from 'react'
import clsx from 'clsx'

export const Prose = forwardRef<
  HTMLDivElement,
  React.ComponentPropsWithoutRef<'div'>
>(function Prose({ className, ...props }, ref) {
  return (
    <div
      ref={ref}
      className={clsx(className, 'prose dark:prose-invert')}
      {...props}
    />
  )
})
