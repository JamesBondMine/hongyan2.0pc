import Grid from "@mui/system/Unstable_Grid/Grid"
import { useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { useDispatch } from "react-redux"
import { Virtuoso } from "react-virtuoso"

import { useFlashToast } from "~/hooks"
import { FindNotUseData, FindNotUseItem } from "~/services/java/biz-sdk/SensitiveService"
import { bizClient } from "~/services/java/clients"
import { session } from "~/session"
import { setFindYetUseList } from "~/store/EmojiSlice"
import { Image, Button } from "~/system"
export const EmojiShop = (props: any) => {
  const { data, handleRightbtnFn } = props
  const dispatch = useDispatch()

  const [findNotUseList, setFindNotUseList] = useState<FindNotUseItem[]>([])
  const [addList, setAddedList] = useState<number[]>([])
  const flashTost = useFlashToast()
  const { t } = useTranslation()
  //获取数据
  useEffect(() => {
    bizClient.stickersSet
      .getfindNotUseList(session.userId)
      .then((res: FindNotUseData) => {
        setFindNotUseList(res.rows || [])
      })
      .catch((error) => {
        flashTost((error as Error).message)
      })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])

  const addEmoji = async (id: number) => {
    setAddedList((pre: number[]) => [...pre, id])
    try {
      const data = await bizClient.stickersSet.addEmoji(session.userId, id)

      if (data) {
        //code === 10000 操作成功
        const findYetUseList = await bizClient.stickersSet.getfindYetUseList(session.userId)
        dispatch(setFindYetUseList([...findYetUseList]))
        flashTost(t("添加成功"))
      }
    } catch (error) {
      flashTost((error as Error).message)
    }
  }
  const renAddBtn = (itemId: number) => {
    const isAdded = addList.includes(itemId)

    return (
      <Button
        sx={{
          width: "72px",
          height: "30px",
          color: isAdded ? "#999999" : "#fff",
          bgcolor: isAdded ? "none" : "#4791FF",
          cursor: isAdded ? "not-allowed" : "auto",
          borderRadius: "4px",
        }}
        onClick={(e) => {
          e.stopPropagation()

          if (!isAdded) {
            addEmoji(itemId)
          }
        }}
      >
        {isAdded ? t("已添加") : t("添加")}
      </Button>
    )
  }
  const getItemContent = (index: number, item: FindNotUseItem) => {
    return (
      <Grid container flexDirection="column" pl={10} pr={10}>
        {findNotUseList.length > 0 && (
          <Grid
            sx={{ display: "flex" }}
            borderBottom={"solid 1px #ccc"}
            alignItems={"center"}
            justifyContent={"space-between"}
            onClick={() => handleRightbtnFn(item.id)}
            px={10}
            py={10}
          >
            <Grid sx={{ display: "flex" }} justifyContent="center">
              <Image width={60} height={60} src={item.thumbUrl} style={{ objectFit: "contain" }} />
              <Grid style={{ display: "flex" }} height={60} alignItems="center" marginLeft={"15px"}>
                {item.name}
              </Grid>
            </Grid>

            {renAddBtn(item.id)}
          </Grid>
        )}
      </Grid>
    )
  }

  return (
    <Grid width="424px" height="330PX">
      <Grid fontSize={"14px"} margin={"10px"}>
        {t("精选表情包")}
      </Grid>
      <Grid height={"330PX"} overflow={"hidden"}>
        <Virtuoso
          style={{ height: "280px" }}
          overscan={200}
          data={findNotUseList}
          totalCount={findNotUseList.length}
          itemContent={getItemContent}
          defaultItemHeight={90}
          scrollSeekConfiguration={{
            enter: (velocity) => Math.abs(velocity) > 200,
            exit: (velocity) => Math.abs(velocity) < 30,
            change: (_, range) => console.log({ range }),
          }}
        />
      </Grid>
    </Grid>
  )
}
