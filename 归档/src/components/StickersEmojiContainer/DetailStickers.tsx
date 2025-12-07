import { useState } from "react"
import { useTranslation } from "react-i18next"

import { StickersList } from "~/components/StickersEmojiContainer/StickersList"
import { EmojiItem } from "~/services/java/biz-sdk/EmojiService"
import { bizClient } from "~/services/java/clients"
import { Grid } from "~/system"

type Props = {
  stickersDetail: EmojiItem // 表情包详情
  onCloseEmojiPicker: () => void
}

export function DetailStickers(props: Props) {
  const { stickersDetail, onCloseEmojiPicker } = props
  const { t } = useTranslation()

  async function removeStickers() {
    try {
      await bizClient.stickersSet.removeStickers(stickersDetail.id)
      onCloseEmojiPicker()
    } catch (e) {
      console.log(e)
    }
  }

  const [anchor, setAnchor] = useState<{ x: number; y: number } | undefined>()

  return (
    <Grid container flexDirection="column" flexWrap={"nowrap"} sx={{ height: "100%" }}>
      <Grid container justifyContent="space-between" px={20} pt={14} pb={8} sx={{ color: "#666666", fontSize: 12 }}>
        <Grid> {stickersDetail.name}</Grid>
        <Grid sx={{ cursor: "pointer" }} onClick={removeStickers}>
          {t("删除")}
        </Grid>
      </Grid>
      <Grid flexGrow={1} pt={10} sx={{ overflow: "hidden" }}>
        <StickersList
          list={stickersDetail.stickersList}
          onCloseEmojiPicker={onCloseEmojiPicker}
          anchor={anchor}
          setAnchor={setAnchor}
        />
      </Grid>
    </Grid>
  )
}
