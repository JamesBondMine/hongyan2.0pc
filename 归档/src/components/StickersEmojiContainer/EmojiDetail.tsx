import Grid from "@mui/system/Unstable_Grid/Grid"
import { useCallback, useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { useDispatch } from "react-redux"
import { VirtuosoGrid } from "react-virtuoso"

import { useCurrentConversation, useFlashToast, useSendMessage } from "~/hooks"
import { StickersMessageObject } from "~/proto"
import { FavoriteEmojiItem } from "~/services/java/biz-sdk/EmojiFavoriteService"
import { bizClient } from "~/services/java/clients"
import { session } from "~/session"
import { popupModule, setEmojiModel } from "~/StateManager"
import { setFindYetUseList } from "~/store/EmojiSlice"
import { Image } from "~/system"

import { Button } from "../Button"

export const EmojiDetailComponent = (props: any) => {
  const currentConversation = useCurrentConversation()
  const sendMessage = useSendMessage()
  const flashTost = useFlashToast()
  const dispatch = useDispatch()
  const { updeteModel, emojiDetail, mesDetail, onUnUpdate } = props
  const [stickersList, setstickersList] = useState<any>()
  const { t } = useTranslation()
  useEffect(() => {
    if (emojiDetail && emojiDetail?.stickersList) {
      setstickersList(emojiDetail?.stickersList)
    } else {
      console.log("数据没有出来")
    }
  }, [emojiDetail])
  const handleAddEmoji = useCallback(async () => {
    if (!emojiDetail) return

    try {
      const data = await bizClient.stickersSet.addEmoji(session.userId, emojiDetail.id)

      if (data) {
        const findYetUseList = await bizClient.stickersSet.getfindYetUseList(session.userId)
        dispatch(setFindYetUseList([...findYetUseList]))
        flashTost(t("添加成功"))
        popupModule.dispatch(setEmojiModel(undefined))
      }
    } catch (error) {
      flashTost((error as Error).message)
    }
  }, [emojiDetail])
  const sendMessEmo = useCallback(
    (item: FavoriteEmojiItem) => {
      const messageBody = {
        height: 50,
        width: 50,
        size: 50,
        name: item.name,
        id: item.id,
        thumb_img: item.thumbUrl,
        img: item.contentUrl,
        is_stickers_set: item.isStickersSet,
        stickersKey: item.stickersKey,
        ext: "",
      }
      const message = { type: "SRICKERS", body: messageBody }

      if (!currentConversation) return

      sendMessage(currentConversation.type, currentConversation.targetId, message as unknown as StickersMessageObject)
      popupModule.dispatch(setEmojiModel(undefined))
    },
    [currentConversation, stickersList],
  )
  const getItemContent: any = useCallback(
    (index: number) => {
      return (
        <Grid>
          {stickersList && stickersList[index] && (
            <div style={{ width: "80px", height: "100px", cursor: "pointer" }}>
              <Image
                width={"60px"}
                height={"60px"}
                src={stickersList[index].thumbUrl}
                style={{ objectFit: "contain" }}
              />
              <Grid overflow="hidden" whiteSpace="nowrap" textOverflow="ellipsis">
                {stickersList[index].name}
              </Grid>
            </div>
          )}
        </Grid>
      )
    },
    [stickersList],
  )

  return (
    <Grid
      sx={{
        width: "424px",
        height: "420px",
        borderRadius: "8px",
        textAlign: "center",
      }}
    >
      {emojiDetail ? (
        <Grid width="100%" height="106px">
          <Grid sx={{ display: "flex" }}>
            <Image
              sx={{
                width: "184px",
                height: "106px",
                marginLeft: "17px",
                objectFit: "cover",
              }}
              src={emojiDetail.thumbUrl}
            />
            <Grid sx={{ marginLeft: "17px" }}>
              <Grid fontSize="14px" color="#333333">
                {emojiDetail.name}
              </Grid>
              <Grid width="180px" height="36px" fontSize="12px" marginTop="15px">
                {emojiDetail.description}
              </Grid>
              {!emojiDetail.isDownLoad ? (
                <Button
                  sx={{
                    width: "72px",
                    height: "30px",
                    bgcolor: "#4791FF",
                    color: "#fff",
                    borderRadius: "4px",
                    marginTop: "5px",
                    zIndex: "111",
                  }}
                  onClick={handleAddEmoji}
                >
                  {t("添加")}
                </Button>
              ) : (
                <Button
                  sx={{
                    width: "72px",
                    height: "30px",
                    color: "#999999",
                    borderRadius: "4px",
                    marginTop: "5px",
                    border: "solid 1px #999999",
                  }}
                >
                  {t("已添加")}
                </Button>
              )}
            </Grid>
          </Grid>
        </Grid>
      ) : (
        ""
      )}
      <Grid width={"424px"} height={250} marginTop={10}>
        <Grid
          width={"100%"}
          height={"100%"}
          sx={{
            ".virtuoso-grid-list": {
              display: "grid",
              gridTemplateColumns: "repeat(auto-fill, minmax(20%, 1fr))",
              gap: 5,
            },
          }}
        >
          {stickersList && (
            <VirtuosoGrid
              style={{ height: 280, width: "100%" }}
              totalCount={stickersList.length}
              data={stickersList}
              overscan={200}
              itemContent={getItemContent}
              scrollSeekConfiguration={{
                enter: (velocity) => Math.abs(velocity) > 200,
                exit: (velocity) => Math.abs(velocity) < 30,
                change: (_, range) => console.log({ range }),
              }}
            />
          )}
        </Grid>
      </Grid>
    </Grid>
  )
}
