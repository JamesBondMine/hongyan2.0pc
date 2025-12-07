import { Box, Grid } from "~/system"

/**
 * 在线状态组件 Props
 */
export type TOnlineStatus = {
  // 子节点
  children: React.ReactNode
  // 是否显示
  whetherDisplay?: boolean
  // 在线状态
  onlineStatus?: boolean
  // 是否居中
  isCenteredY?: boolean
} & React.ComponentProps<typeof Grid>

/**
 * 在线状态组件
 */
export const OnlineStatus: React.FC<TOnlineStatus> = ({
  children,
  whetherDisplay = true,
  onlineStatus,
  isCenteredY,
  ...gridProps
}) => {
  /**
   * 在线状态的圆形图标
   * @type {JSX.Element}
   */

  return (
    <Box position="relative" zIndex={0}>
      {onlineStatus && whetherDisplay && (
        <Grid
          width={8}
          height={8}
          bgcolor="onlineStatus.background"
          border={1}
          borderRadius="50%"
          borderColor="onlineStatus.borderColor"
          position="absolute"
          right={5}
          zIndex={2}
          sx={{
            transform: isCenteredY ? "translateY(-50%)" : "",
            top: isCenteredY ? "50%" : "",
          }}
          {...gridProps}
        />
      )}
      {children}
    </Box>
  )
}
