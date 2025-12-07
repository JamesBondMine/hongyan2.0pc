import { useClickAway } from "ahooks"
import { forwardRef, RefObject, useMemo, useRef } from "react"

import { Grid } from "~/system"
import { useTheme } from "~/theme"

import { Divider } from "./Divider"

/**
 * 侧边栏属性
 */
export type SideBarProps = {
  // 显示侧边栏
  show?: boolean
  // 头部节点
  headerNode?: React.ReactNode
  // 点击到外部的回调
  onClickAway?(): void
  sideBarType?: boolean
  footer?: React.ReactNode
  gridPadding?: number
  childrenStyle?: React.CSSProperties
  hiddenRight?: string | number
} & React.ComponentProps<typeof Grid>

/**
 * 侧边栏
 *
 * @param props 侧边栏属性
 * @returns 侧边栏节点
 */
export const SideBar = forwardRef<HTMLDivElement, SideBarProps>(
  (
    {
      sideBarType = false,
      show,
      headerNode,
      onClickAway = () => {},
      children,
      footer,
      sx: gridSx,
      gridPadding = 16,
      childrenStyle,
      hiddenRight,
      ...gridProps
    },
    externalRef,
  ) => {
    const { theme } = useTheme()
    const internalRef = useRef<HTMLDivElement>(null)
    const ref = useMemo(() => externalRef || internalRef, [externalRef])
    useClickAway(onClickAway, ref as RefObject<HTMLDivElement>, ["click", "contextmenu"])

    return (
      <Grid
        container
        height="100%"
        flexDirection="column"
        flexWrap="nowrap"
        className="side-bar-container"
        position={sideBarType ? "absolute" : "unset"}
        top={0}
        right={show ? 0 : hiddenRight || -280}
        bottom={0}
        zIndex={2}
        ref={ref}
        bgcolor="common.background"
        boxShadow={`dialog.${theme.palette.mode}`}
        typography="common"
        sx={{
          transition: "right 0.2s ease-in-out",
          ...gridSx,
        }}
        {...gridProps}
      >
        {headerNode && (
          <Grid flexShrink={0} container flexDirection="column" width="100%" className="side-bar-header">
            <Grid px={20}>{headerNode}</Grid>
            <Divider my={0} mt={10} />
          </Grid>
        )}

        <Grid
          className="side-bar-content"
          container
          flexGrow={1}
          flexDirection="column"
          flexWrap="nowrap"
          p={gridPadding}
          sx={{
            overflowY: "auto",
            ...childrenStyle,
          }}
        >
          {children}
        </Grid>
        {footer && <Grid className="side-bar-footer">{footer}</Grid>}
      </Grid>
    )
  },
)
