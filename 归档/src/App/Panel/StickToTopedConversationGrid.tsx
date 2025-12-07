import { Avatar } from "~/components"
import { Grid } from "~/system"

export type StickToTopedConversationGridProps = {
  title: string
  avatar?: string
  avatarNode?: React.ReactNode
  selected?: boolean
} & React.ComponentProps<typeof Grid>

/**
 * 置顶的对话框网格组件
 *
 * @component
 * @param {StickToTopedConversationGridProps} props - 组件的属性
 * @returns {JSX.Element} 置顶的对话框网格组件
 */
export const StickToTopedConversationGrid: React.FC<StickToTopedConversationGridProps> = ({
  title,
  avatar,
  avatarNode,
  selected,
  ...gridProps
}) => (
  <Grid
    container
    flexDirection="column"
    alignItems="center"
    rowGap={6}
    maxWidth={36}
    sx={{ cursor: "pointer" }}
    {...gridProps}
  >
    {avatar ? (
      <Avatar
        src={avatar}
        size={36}
        sx={{
          boxSizing: "border-box",
          ...(selected && {
            border: 1,
            borderColor: "#4791FF",
          }),
        }}
      />
    ) : (
      avatarNode
    )}

    <Grid
      width="100%"
      overflow="hidden"
      whiteSpace="nowrap"
      textOverflow="ellipsis"
      textAlign="center"
      typography="smaller"
      color={selected ? "#4791FF" : "common.foreground"}
    >
      {title}
    </Grid>
  </Grid>
)
