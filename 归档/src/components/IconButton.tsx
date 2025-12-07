import { Button as MUIButton } from "~/system"
import { useTheme } from "~/theme"

/**
 * 图标颜色
 */
export type IconButtonColor =
  | "PRIMARY" // 主色调
  | "SECONDARY" // 副色调

/**
 * 图标按钮属性，可传入 MUIButton 的属性
 */
export type IconButtonProps = {
  // 图标颜色
  iconColor?: IconButtonColor
  // 图标节点
  iconNode: React.ReactNode
  // 反转布局
  reverse?: boolean
} & React.ComponentProps<typeof MUIButton>

/**
 * 图标按钮
 *
 * @param props 图标按钮属性
 * @returns 图标按钮节点
 */
export const IconButton: React.FC<IconButtonProps> = ({
  iconColor,
  iconNode,
  reverse,
  children,
  sx: buttonBaseSx,
  ...buttonBaseProps
}) => {
  const { theme } = useTheme()

  return (
    <MUIButton
      className="zero-icon-button"
      sx={{
        display: "flex",
        flexDirection: reverse ? "row-reverse" : "row",
        alignItems: "center",
        gap: 4,
        color: "common.foreground",
        typography: "button",
        cursor: "pointer",
        "& svg path": {
          fill: iconColor ? theme.palette[iconColor.toLowerCase()].buttonIcon : undefined,
        },
        ...buttonBaseSx,
      }}
      {...buttonBaseProps}
    >
      {iconNode}
      {children}
    </MUIButton>
  )
}
