import { useState } from "react"
import { useTranslation } from "react-i18next"

import { StickersList } from "~/components/StickersEmojiContainer/StickersList"
import { useFavorStickerList } from "~/hooks/useFavorStickers"
import { Grid } from "~/system"

type Props = {
  onCloseEmojiPicker: () => void
}

export function FavoriteStickers(props: Props) {
  const { onCloseEmojiPicker } = props
  const { t } = useTranslation()
  const { data, refresh } = useFavorStickerList()

  const [anchor, setAnchor] = useState<{ x: number; y: number } | undefined>()

  return (
    <Grid
      container
      flexDirection="column"
      flexWrap={"nowrap"}
      sx={{ height: "100%" }}
      onClick={() => setAnchor(undefined)}
    >
      <Grid px={20} pt={14} pb={8} sx={{ color: "#666666", fontSize: 12 }}>
        {t("添加的单个表情")}
      </Grid>
      <Grid flexGrow={1} pt={10} sx={{ overflow: "hidden" }}>
        <StickersList
          list={data}
          isDeletedStickers
          isAddStickers
          isShowGameStickers
          onCloseEmojiPicker={onCloseEmojiPicker}
          onRefreshList={refresh}
          anchor={anchor}
          setAnchor={setAnchor}
        />
      </Grid>
    </Grid>
  )
}
