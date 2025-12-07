import { t } from "i18next"
import md5 from "md5"
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import Storage from "store"

import { Dialog, SingleLineEllipsisGrid } from "~/components"
import { DecryptImage } from "~/components/DecryptImage"
import { useCurrentConversation, useFlashToast, useGetGroupById, useSendMessage } from "~/hooks"
import { CONVERSATION_TYPE, StickersMessageObject } from "~/proto"
import { ConversationContext } from "~/Provider"
import { FavoriteEmojiItem } from "~/services/java/biz-sdk/EmojiFavoriteService"
import { bizClient } from "~/services/java/clients"
import { session } from "~/session"
import { popupModule, setRemoveEmojiModal, usePopupModel } from "~/StateManager"
import { Grid } from "~/system"
import { convertHEICtoPNG, makeFileUrl, uploadMediaFile } from "~/utils"

import { ReactComponent as AddIcon } from "../assets/icon-add-emoji.svg"
import { ReactComponent as DiceIcon } from "../assets/icon-dice.svg"
import { ReactComponent as RockPaperScissorsIcon } from "../assets/icon-rockPaperScissors.svg"

type Props = {
  list: FavoriteEmojiItem[]
  showName?: boolean
  clickNotSendEmoji?: boolean
  isDeletedStickers?: boolean
  isShowGameStickers?: boolean
  isAddStickers?: boolean
  onCloseEmojiPicker: () => void
  onRefreshList?: () => void
  anchor: ReturnType<typeof useState<{ x: number; y: number } | undefined>>[0]
  setAnchor: ReturnType<typeof useState<{ x: number; y: number } | undefined>>[1]
}

export function StickersList(props: Props) {
  const { list, showName, clickNotSendEmoji, isDeletedStickers, onCloseEmojiPicker, anchor, setAnchor } = props
  const currentConversation = useCurrentConversation()
  const flashToast = useFlashToast()
  const sendMessage = useSendMessage()
  const removeEmojiModal = usePopupModel("removeEmojiModal")
  const [deleteStickers, setDeleteStickers] = useState<FavoriteEmojiItem | undefined>()
  // 记录已经删除的 ,组件切换会被重置
  const [recordsDeletedIds, setRecordsDeletedIds] = useState<number[]>([])
  const delecteDialogRef = useRef(null)
  const { dispatchGroupConversationsLastTime, groupConversationsLastTimes } = useContext(ConversationContext)
  const group = useGetGroupById(currentConversation?.targetId)
  const isMember = group?.currentUserRole === "MEMBER"

  const stickersList = useMemo(() => {
    return list.filter((item) => {
      return !recordsDeletedIds.includes(item.id)
    })
  }, [list, recordsDeletedIds])

  const onPickFavoriteEmoji = (emoji: number | FavoriteEmojiItem) => {
    if (!currentConversation || clickNotSendEmoji) return

    // 发送时间间隔判断
    if (isMember && currentConversation.type === CONVERSATION_TYPE.GROUP) {
      const preTime = groupConversationsLastTimes[currentConversation.id]

      if (preTime && preTime + Storage.get("groupMessageInterval") > new Date().getTime()) {
        flashToast(t("发送间隔提示"))
        onCloseEmojiPicker()

        return
      } else {
        dispatchGroupConversationsLastTime({ id: currentConversation.id, time: new Date().getTime() })
      }
    }

    if (typeof emoji !== "number") {
      const messageBody = {
        height: 50,
        width: 50,
        size: 50,
        name: emoji?.name,
        id: emoji.id,
        thumbImg: emoji.thumbUrl,
        img: emoji.contentUrl,
        is_stickers_set: emoji.isStickersSet,
        stickersKey: emoji?.stickersKey,
        ext: "",
      }
      const message = { type: "SRICKERS", body: messageBody }
      sendMessage(currentConversation.type, currentConversation.targetId, message as unknown as StickersMessageObject)
    } else {
      const message = {
        type: "GAME_STICKERS",
        body: {
          type: emoji,
          result: emoji === 1 ? Math.floor(Math.random() * 3) + 1 : Math.floor(Math.random() * 6) + 1,
        },
      }
      sendMessage(currentConversation.type, currentConversation.targetId, message as unknown as StickersMessageObject)
    }

    onCloseEmojiPicker()
  }

  useEffect(() => {
    if (removeEmojiModal && removeEmojiModal.isSuccessDelete) {
      popupModule.dispatch(setRemoveEmojiModal(undefined))

      if (deleteStickers) {
        setRecordsDeletedIds((prevState) => {
          return [...new Set([...prevState, deleteStickers.id])]
        })
        setDeleteStickers(undefined)
      }
    }
  }, [removeEmojiModal?.isSuccessDelete])

  const deleteFavoriteEmoji = (e: React.MouseEvent, emoji: FavoriteEmojiItem) => {
    e.preventDefault()

    // 获取父组件的位置信息
    if (isDeletedStickers) {
      // 设置位置信息
      setDeleteStickers(emoji)
      setAnchor({ x: e.pageX, y: e.pageY })
    }
  }

  function onDelete() {
    setAnchor(undefined)

    if (deleteStickers) {
      const params = {
        idList: [Number(deleteStickers.id)],
        userUid: session.userId,
      }
      popupModule.dispatch(setRemoveEmojiModal(params))
    }
  }

  const addCustomEmoji = () => {
    const input = document.createElement("input")
    input.type = "file"
    input.accept = "image/*"

    input.addEventListener("change", async (event) => {
      const files = (event.target as HTMLInputElement).files

      if (files && files.length > 0) {
        const file = files[0]
        const outputFile = await convertHEICtoPNG(file)
        try {
          // const encipherImageFile = await imageEncipher(outputFile)
          // const { CHAT_IMAGE } = generateFileName()
          // const name = uuidv4()
          // const uploadPicture = await uploadMediaFile(encipherImageFile, `${CHAT_IMAGE}/${name}`)
          const uploadPicture = await uploadMediaFile({ file: outputFile })
          // 根据图片路径或名称生成md5唯一值，避免重复上传
          const md5Name = `${md5((outputFile as File & { path: string }).path || outputFile.name)}`

          if (uploadPicture && md5Name) {
            const params = {
              stickersKey: md5Name,
              userUid: session.userId,
              thumbUrl: uploadPicture.thumbnailUri,
              contentUrl: uploadPicture.path,
            }
            try {
              const addEmojiRequest = await bizClient.stickersCollect.AddFavoiteEmojiRequest({ ...params })

              if (addEmojiRequest) {
                props.onRefreshList?.()

                return flashToast(t("添加成功"))
              }
            } catch (err: any) {
              if (err.message === "该资源已添加过") {
                return flashToast(t("请勿重复添加"))
              } else {
                return flashToast(t("添加失败"))
              }
            }
          }
        } catch (error) {
          console.error(error)
        }
      }
    })

    input.click()
  }

  return (
    <Grid sx={{ height: "100%", overflow: "auto" }}>
      <Grid container pl={20}>
        {props.isAddStickers && <AddIcon width={60} height={60} onClick={addCustomEmoji} style={{ marginRight: 20 }} />}
        {stickersList.map((item) => {
          return (
            <Grid
              key={item.id}
              container
              flexDirection="column"
              mr={18}
              mb={10}
              alignItems="center"
              onClick={() => onPickFavoriteEmoji(item)}
              onContextMenu={(e: any) => deleteFavoriteEmoji(e, item)}
            >
              <DecryptImage
                detailPath={makeFileUrl(item.thumbUrl || item.contentUrl)}
                sx={{ width: 60, height: 60, objectFit: "contain" }}
              />
              {/*<Image />*/}
              {showName && (
                <SingleLineEllipsisGrid mt={4} sx={{ width: 60, textAlign: "center" }}>
                  {item.name}
                </SingleLineEllipsisGrid>
              )}
            </Grid>
          )
        })}
        {props.isShowGameStickers && (
          <>
            <DiceIcon style={{ cursor: "pointer", marginRight: 20 }} onClick={() => onPickFavoriteEmoji(2)} />
            <RockPaperScissorsIcon
              style={{ cursor: "pointer", marginRight: 20 }}
              onClick={() => onPickFavoriteEmoji(1)}
            />
          </>
        )}
      </Grid>
      <Grid ref={delecteDialogRef}>
        {anchor && (
          <Dialog p={10} anchorX={anchor.x} anchorY={anchor.y}>
            <Grid
              bgcolor="#DDDDDD"
              sx={{ textAlign: "center", lineHeight: "28px" }}
              color={"#666"}
              borderRadius={4}
              width={56}
              height={28}
              onClick={onDelete}
            >
              {t("删除")}
            </Grid>
          </Dialog>
        )}
      </Grid>
    </Grid>
  )
}
