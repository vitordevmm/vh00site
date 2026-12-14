import * as ScrollAreaPrimitive from '@radix-ui/react-scroll-area'
import type { ReactNode } from 'react'

export function ScrollArea({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <ScrollAreaPrimitive.Root className={`ui-scroll-area ${className}`} type="hover">
    <ScrollAreaPrimitive.Viewport className="ui-scroll-viewport">{children}</ScrollAreaPrimitive.Viewport>
    <ScrollAreaPrimitive.Scrollbar className="ui-scrollbar" orientation="vertical">
      <ScrollAreaPrimitive.Thumb className="ui-scroll-thumb" />
    </ScrollAreaPrimitive.Scrollbar>
  </ScrollAreaPrimitive.Root>
}
