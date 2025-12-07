import { useSize } from "ahooks"
import { useCallback, useEffect, useMemo, useState } from "react"
import { useDispatch, useSelector } from "react-redux"

import { ReactComponent as EmojiIcon } from "~/components/assets/icon-emoji.svg"
import { ReactComponent as FavoriteIcon } from "~/components/assets/icon-favorite.svg"
import { bizClient } from "~/services/java/clients"
import { session } from "~/session"
import { useAppSelector } from "~/store"
import { getFindYetUseList, setFindYetUseList } from "~/store/EmojiSlice"
import { Grid, Image, Popup, PopupAnchor } from "~/system"

import { ReactComponent as SearchIcon } from "../assets/icon-search.svg"

import { DetailStickers } from "./DetailStickers"
import { EmojiPickerList } from "./EmojiPickerList"
import { FavoriteStickers } from "./FavoriteStickers"
import { SearchStickers } from "./SearchStickers"

/**
 * Emoji 选择器属性，可传入除 PopupAnchor 所包含的属性和 children 外的 Popup 的属性
 */
export type EmojiPickerProps = {
  // 锚定点
  anchor?: PopupAnchor
  // 设置锚定点的函数（仅取消设置）
  setAnchor(value: undefined): void
  // 选择 Emoji 回调
  onPickEmoji: (emoji: string) => void
} & Omit<React.ComponentProps<typeof Popup>, keyof PopupAnchor | "children">

/**
 *  添加单个表情包
 *
 * @param params Emoji 选择器属性
 * @returns Emoji 选择器节点
 */

/**
 * Emoji 选择器
 *
 * @param params Emoji 选择器属性
 * @returns Emoji 选择器节点
 */
export const EmojiPicker: React.FC<EmojiPickerProps> = ({ anchor, setAnchor, onPickEmoji, ...popupProps }) => {
  const dispatch = useDispatch()
  const emoYetUseDatas = useSelector(getFindYetUseList)

  const [key, setKey] = useState("emoji")

  const emojiSelectorItems = useMemo(() => {
    const baseSelectorItems = [
      {
        key: "search",
        defaultIcon: <SearchIcon color={"#E3E5E8"} />,
        selectedIcon: <SearchIcon color={"#F5F6F9"} />,
        onClick: () => {
          switchKey("search")
        },
      },

      {
        key: "emoji",
        defaultIcon: <EmojiIcon color={"#E3E5E8"} />,
        selectedIcon: <EmojiIcon color={"#F5F6F9"} />,
        onClick: () => {
          switchKey("emoji")
        },
      },
      {
        key: "favorite",
        defaultIcon: <FavoriteIcon color={"#E3E5E8"} />,
        selectedIcon: <FavoriteIcon color={"#F5F6F9"} />,
        onClick: () => {
          switchKey("favorite")
        },
      },
    ]

    return baseSelectorItems.concat(
      emoYetUseDatas.map((item) => {
        return {
          key: String(item.id),
          defaultIcon: (
            <Image width={18} height={18} sx={{ borderRadius: 6, p: 4, background: "#E3E5E8" }} src={item?.thumbUrl} />
          ),
          selectedIcon: (
            <Image width={18} height={18} sx={{ borderRadius: 6, p: 4, background: "#F5F6F9" }} src={item?.thumbUrl} />
          ),
          onClick: () => {
            switchKey(String(item.id))
          },
        }
      }),
    )
  }, [emoYetUseDatas])

  const emojiContentContainer = useMemo(() => {
    if (key === "search") {
      return <SearchStickers onCloseEmojiPicker={onCloseEmojiPicker} />
    }

    if (key === "favorite") {
      return <FavoriteStickers onCloseEmojiPicker={onCloseEmojiPicker} />
    }

    if (key === "emoji") {
      return <EmojiPickerList onPickEmoji={onPickEmoji} onCloseEmojiPicker={onCloseEmojiPicker} />
    }

    const stickersDetail = emoYetUseDatas.find((item) => item.id === Number(key))

    if (!stickersDetail) return "暂无法获取此表情包数据"

    return <DetailStickers stickersDetail={stickersDetail} onCloseEmojiPicker={onCloseEmojiPicker} />
  }, [key, emoYetUseDatas])

  useEffect(() => {
    if (anchor) {
      initFindYetUseList()
    } else {
      // 重置 key
      switchKey("emoji")
    }
  }, [anchor])

  const onClickAway = useCallback(() => setAnchor(undefined), [setAnchor])

  const switchKey = useCallback(
    (val: string) => {
      setKey(val)
    },
    [key],
  )

  async function initFindYetUseList() {
    try {
      const findYetUseList = await bizClient.stickersSet.getfindYetUseList(session.userId)
      dispatch(setFindYetUseList(findYetUseList))

      // TODO: 暂时不做表情包的增量数据，
      // const currentTime = new Date().getTime() + Number(localStorage.getItem("DifferenceTime") || "0")

      // getSettingsDatabase()?.setOne({ id: "stickersList", value: currentTime })
    } catch (e) {
      console.log(e)
    }
  }

  function onCloseEmojiPicker() {
    setAnchor(undefined)
  }

  const { width } = useSize(document.getElementById("layout-view"))!

  if (!anchor) return null

  return (
    <Popup
      pt={12} // border-box 边框宽度为 1px
      // pl={10 - 1} // border-box 边框宽度为 1px
      width={width - 37}
      maxWidth={400}
      height={306}
      borderRadius={10}
      typography="emojiPickerTitle"
      bgcolor="emojiPicker.background"
      // anchorX={isPlatformMobile ? -140 : -240}
      // anchorY={-340}
      // offsetY={-8}
      placementX="RIGHT"
      placementY="BOTTOM"
      style={{
        display: anchor ? undefined : "none",
        right: "-20px",
        bottom: "50px",
        left: "auto",
        top: "auto",
      }} // 仅隐藏以防止 unmount 导致的重新渲染影响性能
      onClickAway={onClickAway}
      sx={{
        boxShadow: "0px 3px 6px 0px rgba(0, 0, 0, 0.08)",
        display: "unset",
        position: "absolute",
        zIndex: 3,
      }}
      {...popupProps}
    >
      <Grid container flexDirection="column" flexWrap={"nowrap"} sx={{ height: 306 }}>
        <Grid flexGrow={1} sx={{ overflow: "hidden" }}>
          {emojiContentContainer}
        </Grid>

        <Grid
          container
          alignItems="center"
          flexWrap={"nowrap"}
          flexShrink={0}
          bgcolor="#E3E5E8"
          px={10}
          py={5}
          sx={{ width: "100%", overflowX: "auto" }}
        >
          {emojiSelectorItems.map((item) => (
            <Grid
              key={item.key}
              flex={"none"}
              mr={5}
              sx={{ cursor: "pointer" }}
              width={26}
              height={26}
              onClick={item.onClick}
            >
              {key === item.key ? item.selectedIcon : item.defaultIcon}
            </Grid>
          ))}
        </Grid>
      </Grid>
    </Popup>
  )
}
