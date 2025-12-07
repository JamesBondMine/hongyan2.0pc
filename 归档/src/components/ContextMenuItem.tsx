import { Grid } from "~/system"

export type ContextMenuItemProps = React.ComponentProps<typeof Grid>

/**
 * 右键菜单项
 *
 * @param props 右键菜单项属性
 * @returns 右键菜单项节点
 */
export const ContextMenuItem: React.FC<ContextMenuItemProps> = ({ children, ...gridProps }) => {
  return (
    <Grid
      container
      alignItems="center"
      justifyContent="center"
      px={14}
      py={4}
      borderRadius={4}
      typography="contextMenu"
      whiteSpace="nowrap"
      sx={{ cursor: "pointer", ":hover": { bgcolor: "common.backgroundSelected" } }}
      {...gridProps}
    >
      {children}
    </Grid>
  )
}
