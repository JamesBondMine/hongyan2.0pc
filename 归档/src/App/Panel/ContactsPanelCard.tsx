import { Card, NumericBadge } from "~/components"
import { Grid, Box } from "~/system"

/**
 * 联系人面板卡片属性，可传入 Card 属性
 */
export type ContactsPanelCardProps = {
  // 显示的数字
  number: number
  // 是否被选中
  selected: boolean
  // 图标节点
  iconNode: React.ReactNode
  // 标题节点
  titleNode: React.ReactNode
  // 显示红色圆点
  showRedDot?: boolean
} & React.ComponentProps<typeof Card>

/**
 * 联系人面板卡片
 *
 * @param props 联系人面板卡片属性
 * @returns 联系人面板卡片节点
 */
export const ContactsPanelCard: React.FC<ContactsPanelCardProps> = ({
  number,
  showRedDot,
  selected,
  iconNode,
  titleNode,
  ...cardProps
}) => (
  <Card
    pl={16}
    py={8}
    avatarNode={iconNode}
    titleNode={
      <Grid color="common.foreground" typography="common">
        {titleNode}
      </Grid>
    }
    cardAddonNode={
      showRedDot ? (
        <Box sx={{ position: "relative" }}>
          <Grid
            width={8}
            height={8}
            bgcolor="linkContainer.settings.deleteColor"
            border={1}
            borderRadius="50%"
            borderColor="onlineStatus.borderColor"
            position="absolute"
            right={13}
            top={-6}
            zIndex={2}
          />
        </Box>
      ) : (
        <NumericBadge number={number} />
      )
    }
    leftGridProps={{ width: 36, height: 36 }}
    centerGridProps={{ justifyContent: "center" }}
    bgcolor={selected ? "card.backgroundSelected" : undefined}
    sx={{ cursor: "pointer" }}
    {...cardProps}
  />
)
