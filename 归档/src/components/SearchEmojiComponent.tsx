import { Grid, Image } from "~/system"
import { makeFileUrl } from "~/utils"

/**
 * Emoji 尺寸
 */
const SEARCH_EMOJI_SIZE = 60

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
export const SearchEmojiComponent: React.FC<EmojiProps> = ({ value, ...gridProps }) => {
  return (
    <Grid
      container
      justifyContent="center"
      alignItems="center"
      width={SEARCH_EMOJI_SIZE}
      height={SEARCH_EMOJI_SIZE}
      fontFamily='"Noto Color Emoji", sans-serif;'
      fontSize={SEARCH_EMOJI_SIZE - 4}
      lineHeight={`${SEARCH_EMOJI_SIZE}px`}
      {...gridProps}
    >
      <Image src={makeFileUrl(value)} sx={{ width: SEARCH_EMOJI_SIZE, height: SEARCH_EMOJI_SIZE }} />
    </Grid>
  )
}
