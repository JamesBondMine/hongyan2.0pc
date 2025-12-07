import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"

import { bizClient } from "~/services/java/clients"
import { popupModule, setEmojiModel } from "~/StateManager"
import { Grid, Input } from "~/system"

import { ReactComponent as SearchEmojiIcon } from "../assets/icon-search-emoji.svg"
import { ReactComponent as SearchBigIcon } from "../assets/icon-search-icon.svg"

import { StickersList } from "./StickersList"

type FavoriteEmojiItem = {
  contentUrl: string
  height: number
  id: number
  isStickersSet: boolean
  size: number
  sort: number
  stickersKey: string
  thumbUrl: string
  updateTime: number
  userUid: number
  width: number
  name: string
}

type Props = {
  onCloseEmojiPicker: () => void
}
export function SearchStickers(props: Props) {
  const { onCloseEmojiPicker } = props
  const { t } = useTranslation()
  const [searchValue, setSearchValue] = useState("")
  const [searchEmojiList, setSearchEmojiList] = useState<FavoriteEmojiItem[]>([])

  useEffect(() => {
    if (searchValue) {
      getSearchEmojiList()
    }
  }, [searchValue])

  const onSearchValue = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchValue(e.target.value)
  }
  const onupdate = () => {
    const res = {
      isMoreEmoji: true,
      onClick: true,
    }
    popupModule.dispatch(setEmojiModel({ ...res }))
  }

  const getSearchEmojiList = async (page = 1, accumulatedResults: FavoriteEmojiItem[] = []): Promise<void> => {
    try {
      const SearchEmojiList = await bizClient.stickers.getSearchEmojiRequest(searchValue, page)
      const { records, total } = SearchEmojiList

      const updatedResults = [...accumulatedResults, ...records]

      if (updatedResults.length < total) {
        return getSearchEmojiList(page + 1, updatedResults)
      } else {
        setSearchEmojiList(updatedResults)
      }
    } catch (error) {
      console.log(error)
    }
  }

  const [anchor, setAnchor] = useState<{ x: number; y: number } | undefined>()

  return (
    <Grid container flexDirection="column" flexWrap={"nowrap"} sx={{ height: "100%" }}>
      <Grid px={20} pt={14} pb={8} sx={{ color: "#666666", fontSize: 12 }}>
        {t("表情搜索")}
      </Grid>
      <Grid container mx={20} borderRadius={4} sx={{ background: "#F5F5F5" }}>
        <Grid ml={12} mr={6} my={7}>
          <SearchEmojiIcon />
        </Grid>
        <Grid py={10} px={3} flexGrow={1}>
          <Input
            type="text"
            placeholder={t("搜索占位符")}
            value={searchValue}
            onChange={onSearchValue}
            sx={{ paddingRight: "10px", "& input": { width: "100%" } }}
          />
        </Grid>
      </Grid>
      <Grid flexGrow={1} pt={10} overflow="auto">
        {searchEmojiList.length && searchValue ? (
          <StickersList
            list={searchEmojiList}
            showName
            onCloseEmojiPicker={onCloseEmojiPicker}
            anchor={anchor}
            setAnchor={setAnchor}
          />
        ) : (
          <Grid container flexDirection={"column"} alignItems="center" sx={{ height: "100%" }}>
            <Grid color="#4791FF" mt={4} onClick={onupdate} sx={{ cursor: "pointer" }}>
              {t("更多表情")} {">"}
            </Grid>
            <Grid py={20}>
              <SearchBigIcon />
            </Grid>
            <Grid color={"#666"}>{t("表情包搜索为空时提示内容")}</Grid>
          </Grid>
        )}
      </Grid>
    </Grid>
  )
}
