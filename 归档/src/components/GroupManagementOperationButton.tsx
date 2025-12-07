import { IconButton, IconButtonColor } from "./IconButton"

export type GroupManagementOperationButtonProps = {
  // 图标颜色
  iconColor?: IconButtonColor
  // 图标节点
  iconNode: React.ReactNode
  // svg 图标填充色
  iconFill?: string
} & React.ComponentProps<typeof IconButton>

export const GroupManagementOperationButton: React.FC<GroupManagementOperationButtonProps> = ({
  iconFill,
  iconNode,
  iconColor,
  ...iconButtonProps
}) => {
  return (
    <IconButton
      iconNode={iconNode}
      iconColor={iconColor}
      sx={{
        borderRadius: "100%",
        boxSizing: "border-box",
        height: 20,
        width: 20,
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        padding: 3,
        "& svg path": {
          fill: iconFill,
        },
        ":hover": {
          bgcolor: "groupMemberActionBtn.hoveredBgColor",
        },
      }}
      {...iconButtonProps}
    />
  )
}
