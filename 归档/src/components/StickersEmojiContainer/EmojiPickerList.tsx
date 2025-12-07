import { useCallback } from "react"
import { useTranslation } from "react-i18next"

import { Emoji } from "~/components"
import { emojis } from "~/data"
import { Grid } from "~/system"

// Emoji 选择器列表
type Props = {
  // 选择 Emoji 回调
  onPickEmoji: (emoji: string) => void
  onCloseEmojiPicker: () => void
}
export function EmojiPickerList(props: Props) {
  const { onPickEmoji, onCloseEmojiPicker } = props
  const { t } = useTranslation()

  const onPickEmojiProxy = useCallback(
    (emoji: string) => {
      onPickEmoji(emoji)
      onCloseEmojiPicker()
    },
    [onPickEmoji],
  )

  return (
    <Grid container flexDirection="column" flexWrap={"nowrap"} sx={{ height: "100%" }}>
      <Grid px={20} pt={14} pb={8} sx={{ color: "#666666", fontSize: 12 }}>
        {t("全部表情")}
      </Grid>
      <Grid flexGrow={1} pt={10} sx={{ height: "100%", overflow: "auto" }}>
        <Grid
          container
          gap={16}
          mr={6 - 1} // 留给卷滚条，border-box 边框宽度为 1px
          py={8}
          pl={10}
          flexGrow={1}
        >
          {emojis.map((emoji) => (
            <Emoji key={emoji} value={emoji} onClick={() => onPickEmojiProxy(emoji)} sx={{ cursor: "pointer" }} />
          ))}
        </Grid>
      </Grid>
    </Grid>
  )
}
