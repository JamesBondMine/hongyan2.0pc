import { forwardRef } from "react"

import { Grid } from "~/system"

import { NumericBadge } from "./NumericBadge"

/**
 * 卡片属性，可传入 Grid 的属性
 */
export type CardProps = {
  // 头像节点
  avatarNode?: React.ReactNode
  // 气泡数字
  badgeNumber?: number
  // 标题节点
  titleNode: React.ReactNode
  // 标题附加节点
  titleAddonNode?: React.ReactNode
  // 内容节点
  contentNode?: React.ReactNode
  // 内容附加节点
  contentAddonNode?: React.ReactNode
  // 卡片附加节点
  cardAddonNode?: React.ReactNode
  // 左侧 Grid 属性
  leftGridProps?: React.ComponentProps<typeof Grid>
  // 中间 Grid 属性
  centerGridProps?: React.ComponentProps<typeof Grid>
  // 右侧 Grid 属性
  rightGridProps?: React.ComponentProps<typeof Grid>
  doNotDisturbed?: boolean
} & React.ComponentProps<typeof Grid>

/**
 * 卡片
 *
 * @param props 卡片属性
 * @returns 卡片节点
 */
export const Card = forwardRef<HTMLDivElement, CardProps>((props, forwardedRef) => {
  const {
    avatarNode,
    badgeNumber,
    titleNode,
    titleAddonNode,
    contentNode,
    contentAddonNode,
    cardAddonNode,
    leftGridProps,
    centerGridProps,
    rightGridProps,
    doNotDisturbed,
    ...gridProps
  } = props

  return (
    <Grid
      ref={forwardedRef}
      className="zero-card"
      container
      flexWrap="nowrap"
      alignItems="center"
      gap={12}
      {...gridProps}
    >
      {avatarNode && (
        <Grid className="zero-card-avatar" container flexShrink={0} {...leftGridProps}>
          <NumericBadge number={badgeNumber ?? 0} doNotDisturbed={doNotDisturbed}>
            {avatarNode}
          </NumericBadge>
        </Grid>
      )}
      <Grid
        container
        flexGrow={1}
        flexWrap="nowrap"
        flexDirection="column"
        justifyContent="space-between"
        alignSelf="stretch"
        {...centerGridProps}
      >
        <Grid container flexWrap="nowrap" alignItems="center" justifyContent="space-between" gap={12}>
          <Grid className="zero-card-title" container flexWrap="nowrap">
            {titleNode}
          </Grid>
          {titleAddonNode && (
            <Grid className="zero-card-title-addon" container flexShrink={0} flexWrap="nowrap">
              {titleAddonNode}
            </Grid>
          )}
        </Grid>

        <Grid container flexWrap="nowrap" alignItems="center" justifyContent="space-between" gap={12}>
          {contentNode ? (
            <Grid className="zero-card-content" container flexWrap="nowrap">
              {contentNode}
            </Grid>
          ) : (
            <Grid flexGrow={1} />
          )}
          {contentAddonNode && (
            <Grid className="zero-card-content-addon" container flexShrink={0} flexWrap="nowrap">
              {contentAddonNode}
            </Grid>
          )}
        </Grid>
      </Grid>
      {cardAddonNode && (
        <Grid className="zero-card-card-addon" container flexShrink={0} flexWrap="nowrap" {...rightGridProps}>
          {cardAddonNode}
        </Grid>
      )}
    </Grid>
  )
})
