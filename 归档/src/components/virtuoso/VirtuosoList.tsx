import { type ReactNode, type ComponentProps, type CSSProperties, forwardRef } from "react"
import { Virtuoso, VirtuosoHandle } from "react-virtuoso"

import { ScrollSeekPlaceholder } from "./ScrollSeekPlaceholder"

type VirtuosoListProps = {
  showScrollSeekPlaceholder?: boolean
  scrollSeekPlaceholderHeight?: number
  scrollSeekPlaceholderColor?: string
  scrollSeekPlaceholderStyle?: CSSProperties
  scrollSeekEnter?: number
  scrollSeekExit?: number
  defaultItemHeight?: number
  itemContent?: (index: number, item: any, context: any) => ReactNode
} & Omit<ComponentProps<typeof Virtuoso>, "itemContent">

export const VirtuosoList = forwardRef<VirtuosoHandle, VirtuosoListProps>(
  (
    {
      showScrollSeekPlaceholder = false,
      scrollSeekPlaceholderHeight = 50,
      scrollSeekPlaceholderColor,
      scrollSeekEnter = 1500,
      scrollSeekExit = 10,
      scrollSeekPlaceholderStyle,
      scrollSeekConfiguration,
      defaultItemHeight,
      components,
      ...props
    },
    ref,
  ) => {
    return (
      <Virtuoso
        ref={ref}
        defaultItemHeight={defaultItemHeight}
        components={{
          ScrollSeekPlaceholder: showScrollSeekPlaceholder
            ? () => (
                <ScrollSeekPlaceholder
                  color={scrollSeekPlaceholderColor}
                  height={defaultItemHeight || scrollSeekPlaceholderHeight}
                  style={scrollSeekPlaceholderStyle}
                />
              )
            : undefined,
          ...components,
        }}
        scrollSeekConfiguration={
          showScrollSeekPlaceholder
            ? {
                enter: (velocity) => Math.abs(velocity) > scrollSeekEnter,
                exit: (velocity) => Math.abs(velocity) < scrollSeekExit,
                ...scrollSeekConfiguration,
              }
            : undefined
        }
        {...props}
      />
    )
  },
)
