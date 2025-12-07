import { emojiToIcon } from "~/data"
import { Grid } from "~/system"

/**
 * Emoji 尺寸
 */
const EMOJI_SIZE = 33

/**
 * Emoji 属性，可传入 Grid 的属性
 */
export type EmojiProps = {
  // Emoji 的值
  value: string
} & React.ComponentProps<typeof Grid>

/**
 * Emoji
 *
 * @param props Emoji 属性
 * @returns Emoji 节点
 */
export const Emoji: React.FC<EmojiProps> = ({ value, ...gridProps }) => (
  <Grid
    container
    justifyContent="center"
    alignItems="center"
    width={EMOJI_SIZE}
    height={EMOJI_SIZE}
    lineHeight={`${EMOJI_SIZE}px`}
    {...gridProps}
  >
    <img style={{ width: "100%" }} src={emojiToIcon(value)} alt={value} />
  </Grid>
)
