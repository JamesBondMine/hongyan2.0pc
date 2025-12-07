import { Box } from "~/system"

/**
 * 通用气泡属性，可传入 Box 的属性
 */
export type BadgeProps = {
  // 气泡的节点，为空时不显示
  badgeNode?: React.ReactNode
  // 标签所参照的节点
  children?: React.ReactNode
  // 是否为免打扰
  doNotDisturbed?: boolean
} & React.ComponentProps<typeof Box>

/**
 * 气泡
 *
 * @param props 气泡属性
 * @returns 气泡节点
 */
export const Badge: React.FC<BadgeProps> = ({ badgeNode, children, sx: boxSx, doNotDisturbed, ...boxProps }) => {
  return (
    <Box className="zero-badge" position="relative" display="inline-flex">
      {badgeNode &&
        (typeof badgeNode === "string" ? (
          <Box
            boxSizing="border-box"
            display="flex"
            alignItems="center"
            justifyContent="center"
            position="absolute"
            right={-5}
            top={-5}
            minWidth={32}
            height={32}
            bgcolor={`${doNotDisturbed ? "badge.doNotDisturbedBackground" : "badge.background"}`}
            color="badge.foreground"
            borderRadius={16}
            px={8}
            typography="badge"
            sx={{
              transform: children
                ? "scale(0.5) translateX(50%) translateY(-50%)"
                : "scale(0.5) translateX(-50%) translateY(-100%)",
              transformOrigin: "center center",
              zIndex: 2,
              ...boxSx,
            }}
            {...boxProps}
          >
            {badgeNode}
          </Box>
        ) : (
          <Box
            boxSizing="border-box"
            display="flex"
            alignItems="center"
            justifyContent="center"
            position="absolute"
            right={0}
            top={0}
            typography="badge"
            sx={{
              transform: children ? "translateX(50%) translateY(-50%)" : "translateX(-50%) translateY(-100%)",
              transformOrigin: "center center",
              ...boxSx,
            }}
            {...boxProps}
          >
            {badgeNode}
          </Box>
        ))}
      {children}
    </Box>
  )
}
