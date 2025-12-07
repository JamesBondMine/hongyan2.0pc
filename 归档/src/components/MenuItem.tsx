import { Divider } from "~/components"
import { Grid } from "~/system"

/**
 * 菜单项目属性
 */
export type MenuItemProps = {
  // 标题
  captionNode?: React.ReactNode
  // 右侧附加节点
  captionAddonNode?: React.ReactNode
} & React.ComponentProps<typeof Grid>

/**
 * 菜单项目
 *
 * @param props 菜单项目属性
 * @returns 菜单项目节点
 */
export const MenuItem: React.FC<MenuItemProps> = ({ captionNode, captionAddonNode, children, ...gridProps }) => (
  <Grid container flexDirection="column" gap={8} color="text.foreground" typography="menuItem" {...gridProps}>
    {captionNode && (
      <Grid
        container
        flexWrap="nowrap"
        justifyContent="space-between"
        color="common.foreground"
        typography="common"
        sx={{ userSelect: "none", cursor: "default" }}
      >
        {captionNode}
        {captionAddonNode}
      </Grid>
    )}
    {children}
    <Divider mt={0} />
  </Grid>
)
