import Grid from "@mui/system/Unstable_Grid/Grid"
import React, { useCallback, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { VirtuosoGrid } from "react-virtuoso"

import { useFlashToast } from "~/hooks"
import { FavoriteEmojiItem } from "~/services/java/biz-sdk/EmojiFavoriteService"
import { bizClient } from "~/services/java/clients"
import { session } from "~/session"
import { Image } from "~/system"
export const FeatureEmotions = () => {
  const [findNotUseList, setFindNotUseList] = useState<FavoriteEmojiItem[]>([]) //收藏列表的数据
  const [showBtnEmo, setShowBtnEmo] = useState<number>(0) //控制存表情按钮的显示隐藏
  const flashTost = useFlashToast()
  const { t } = useTranslation()
  //获取数据
  const fetchData = async (page = 1, accumulatedResults: FavoriteEmojiItem[] = []): Promise<void> => {
    try {
      const SearchEmojiList = await bizClient.stickers.getSearchEmojiRequest("", page)
      const { records, total } = SearchEmojiList

      const updatedResults = [...accumulatedResults, ...records]

      if (updatedResults.length < total) {
        return fetchData(page + 1, updatedResults)
      } else {
        setFindNotUseList(updatedResults)
      }
    } catch (error) {
      console.log(error)
    }
  }
  useMemo(() => {
    fetchData()
  }, [])
  //右键事件
  const handleRightbtn = useCallback(
    (id: number) => {
      return setShowBtnEmo(id)
    },
    [showBtnEmo],
  )
  // 添加事件
  const handleClickBtn = async (item: any) => {
    setShowBtnEmo((pre) => (pre = 0))
    try {
      await bizClient.stickersCollect.addEmojiList(
        session.userId,
        item.contentUrl,
        item.thumbUrl,
        0,
        0,
        0,
        item.id,
        item.id,
      )
      flashTost(t("收藏成功"))
    } catch (error) {
      flashTost((error as Error).message)
    }
  }
  const getItemContent: any = useCallback(
    (index: number) => {
      const isColLast = index % 5 === 4

      return (
        <Grid>
          {findNotUseList && findNotUseList[index] && (
            <div
              style={{ width: "80px", height: "100px", position: "relative" }}
              onContextMenu={() => handleRightbtn(findNotUseList[index].id)}
            >
              <Image
                width={"60px"}
                height={"60px"}
                sx={{ margin: "10px" }}
                src={findNotUseList[index].thumbUrl}
                style={{ objectFit: "contain" }}
              />

              <Grid textAlign={"center"} overflow="hidden" whiteSpace="nowrap" textOverflow="ellipsis">
                {findNotUseList[index].stickersKey}
              </Grid>
              {showBtnEmo === findNotUseList[index].id ? (
                <div
                  style={{
                    position: "absolute",
                    zIndex: 1000,
                    bottom: "10px",
                    left: isColLast ? "1px" : "60px",
                    borderRadius: "8px",
                    color: "#666666",
                    background: "#fff",
                    border: "1px solid #E8E8E8",
                    padding: "5px",
                  }}
                >
                  <div
                    style={{
                      width: "70px",
                      height: "24px",
                      textAlign: "center",
                      lineHeight: "24px",
                      background: "#E8E8E8",
                      cursor: "pointer",
                    }}
                    className="ellipsis"
                    title={t("存表情")}
                    onClick={(e) => {
                      e.stopPropagation()
                      handleClickBtn(findNotUseList[index])
                    }}
                  >
                    {t("存表情")}
                  </div>
                </div>
              ) : (
                ""
              )}
            </div>
          )}
        </Grid>
      )
    },
    [findNotUseList, showBtnEmo],
  )

  return (
    <Grid width={"100%"} height={"100%"} onClick={() => setShowBtnEmo(0)}>
      <Grid fontSize={"14px"} margin={"10px"}>
        {t("精选表情包")}
      </Grid>
      <Grid
        width={"100%"}
        height={"100%"}
        sx={{
          ".virtuoso-grid-list": {
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(20%, 1fr))",
          },
        }}
      >
        <VirtuosoGrid
          style={{ height: 280, width: "100%" }}
          totalCount={findNotUseList.length}
          data={findNotUseList}
          overscan={200}
          itemContent={getItemContent}
        />
      </Grid>
    </Grid>
  )
}
