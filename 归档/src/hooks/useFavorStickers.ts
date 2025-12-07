import { filter, flowRight, noop, reverse, sortBy } from "lodash/fp"
import { useCallback, useEffect, useState } from "react"

import { FavoriteEmojiItem } from "~/services/java/biz-sdk/EmojiFavoriteService"
import { bizClient } from "~/services/java/clients"
import { session } from "~/session"

async function getFavorStickerList(pageNumber = 1, pageSize = 50): Promise<FavoriteEmojiItem[]> {
  try {
    const { rows, pages } = await bizClient.stickersCollect.getFavoiteEmojiRequest({
      pageNumber,
      pageSize,
    })

    if (rows.length > 0 && pageNumber && pageNumber < pages) {
      const nextPageList = await getFavorStickerList(pageNumber + 1)
      rows.push(...nextPageList)
    }

    return rows
  } catch (error) {
    throw new Error("更新收藏表情包出错了")
  }
}

const getLocalFavorListKey = () => {
  return `${session.userId}-FAVOR_LIST_KEY`
}
const safeGetFavorListCache = (): FavoriteEmojiItem[] => {
  try {
    const cacheValue = localStorage.getItem(getLocalFavorListKey())

    if (!cacheValue) {
      return []
    }

    return JSON.parse(cacheValue)
  } catch (error) {
    // console.error("获取表情包cache直接炸了，我估计是JSON转换这里炸了,error: ", error)
    return []
  }
}
const safeSetFavorListCache = (data: FavoriteEmojiItem[]) => {
  if (!data) {
    return data
  }

  try {
    const cacheValue = JSON.stringify(data)
    localStorage.setItem(getLocalFavorListKey(), cacheValue)

    return data
  } catch (error) {
    // console.error("保存表情包cache直接炸了，我估计是JSON转换这里炸了,error: ", error)
    return data
  }
}
export const safeGetFavorStickerListAndSave = async (callback: (data: FavoriteEmojiItem[]) => void = noop) => {
  try {
    const favorListData = await getFavorStickerList()

    // 多了一步reverse时间可以忽略不计，执行1000个元素reverse才0.003ms，实际业务几乎不可能涉及上千
    flowRight(
      callback,
      safeSetFavorListCache,
      reverse,
      sortBy("updateTime"),
      filter((it: FavoriteEmojiItem) => !!it.contentUrl),
    )(favorListData)
  } catch (error) {
    console.error("更新表情包出错了", error)
  }
}
export const useFavorStickerList = () => {
  const [data, setData] = useState<FavoriteEmojiItem[]>(safeGetFavorListCache)
  // 需要做loading效果的话，自己拿loading
  const [loading, setLoading] = useState(false)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      await safeGetFavorStickerListAndSave(setData)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    refresh()
  }, [])

  return {
    data,
    refresh,
    loading,
  }
}
