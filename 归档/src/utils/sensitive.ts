import { format } from "date-fns"
import Storage from "store"

import { SensitiveStatus, UpdateSensitiveParams } from "~/services/java/biz-sdk/SensitiveService"
import { bizClient } from "~/services/java/clients"
import { ossDecryptAES } from "~/utils/encrypt"
import { logError } from "~/utils/logger"

export const SENSITIVE_MAP = "SENSITIVE_MAP"
export const SENSITIVE_LIST = "SENSITIVE_LIST"
export const SENSITIVE_SECRET_KEY = "lzf@2023"

type TempOriginMap = {
  wordMap: Record<
    string,
    {
      status: SensitiveStatus
      wordText: string
      id: number
    }
  >
  delWordIds: number[]
  updateTime: string
}

const fetchData = async ({
  pageNumber,
  updateTime = "",
  tempOriginMapCont,
}: Omit<UpdateSensitiveParams, "pageSize"> & { tempOriginMapCont: TempOriginMap }): Promise<TempOriginMap> => {
  try {
    const res = await bizClient.sensitive.updateSensitiveV2({
      pageNumber,
      pageSize: 400,
      updateTime,
    })
    const {
      page: { records, pages },
      updateTime: newUpdateTime,
    } = res

    if (!records.length) return tempOriginMapCont

    tempOriginMapCont.updateTime = newUpdateTime
    records.forEach((item) => {
      // AES 解密
      // @ts-ignore
      item["wordText"] = String(ossDecryptAES(item.wordText, SENSITIVE_SECRET_KEY))

      const { wordText, status } = item
      switch (status) {
        case SensitiveStatus.NORMAL:
          tempOriginMapCont.wordMap[wordText] = item
          break
        case SensitiveStatus.DISABLED:
        case SensitiveStatus.SHOW_BE_DELETED:
          tempOriginMapCont.delWordIds.push(item.id)
          break
      }
    })

    if (pageNumber < pages) {
      return await fetchData({ pageNumber: pageNumber + 1, updateTime, tempOriginMapCont })
    } else {
      return tempOriginMapCont
    }
  } catch (e) {
    logError("updateSensitiveV2", JSON.stringify(e))

    return tempOriginMapCont
  }
}
export const fetchSensitiveList = async () => {
  const time = await getSensitiveLatestUpdateTime()

  const sensitiveData = await fetchData({
    pageNumber: 1,
    updateTime: time ? format(new Date(time), "yyyy-MM-dd HH:mm:ss") : "",
    tempOriginMapCont: {
      wordMap: {},
      delWordIds: [],
      updateTime: "",
    },
  })

  if (sensitiveData.wordMap) {
    const wordContents = Object.keys(sensitiveData.wordMap)

    if (wordContents.length) {
      if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
        const sensitive: { wordText: string; status: number }[] = Object.values(sensitiveData.wordMap)

        if (sensitive.length) {
          try {
            await window.__ELECTRON_CONTEXT_DB_BRIDGE__.updateSensitiveMany(sensitive)
          } catch (e) {
            console.log(e)
          }
        }
      } else {
        // 防止本地数据库打不开存不进去，所以直接放在本地
        Storage.set(SENSITIVE_MAP, sensitiveData)
        Storage.set(SENSITIVE_LIST, wordContents)
      }
    }
  }

  if (sensitiveData.delWordIds.length) {
    await delSensitiveMany(sensitiveData.delWordIds)
  }

  // 将数据库中的，获取出来放入localStorage
  await getSensitiveAll()

  return sensitiveData
}

async function getSensitiveLatestUpdateTime() {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      return await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getSensitiveLatestUpdateTime()
    } catch (e) {
      console.log(e)
    }
  }
}

async function delSensitiveMany(ids: number[]) {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      await window.__ELECTRON_CONTEXT_DB_BRIDGE__.deleteSensitiveMany(ids)
    } catch (e) {
      console.log(e)
    }
  }
}

async function getSensitiveAll() {
  if (window.__ELECTRON_CONTEXT_DB_BRIDGE__) {
    try {
      const result = await window.__ELECTRON_CONTEXT_DB_BRIDGE__.getSensitiveAll()

      if (result && result.length) {
        Storage.set(SENSITIVE_MAP, result)
        Storage.set(
          SENSITIVE_LIST,
          result.map((item) => item.wordText),
        )
      }
    } catch (e) {
      console.log(e)
    }
  }
}
