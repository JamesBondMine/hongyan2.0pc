import { useMount } from "ahooks"
import { addDays, differenceInMilliseconds, format } from "date-fns"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import Storage from "store"

import { DEFAULT_SETTING_IDS, DEFAULT_SETTINGS } from "~/entities"
import { useFetchInvitations, useLanguage, useLoadSetting, useSetting, useSettingState } from "~/hooks"
import { useGroupActivityLevelRoles } from "~/hooks/useGroupActivityLevelRoles"
import { LANG } from "~/i18n"
import { bizClient } from "~/services/java/clients"
import { fetchBlockListFriends, updateAllOnlineFriendStatus } from "~/services/java/users"
import { session } from "~/session"
import {
  ApplyUpdate,
  loadDefaultTranslateConfig,
  loadFriends,
  loadGroupings,
  loadUser,
  loadUserTranslate,
  messagesModule,
  popupModule,
  setApplyUpdateModal,
  updateTranslateMessageAll,
} from "~/StateManager"
import { useTheme } from "~/theme"
import { getTranslateMessagesDatabase } from "~/thunks"
import { decrypt, updateManyUserFields } from "~/utils"
import weakPasswordManager from "~/utils/checkWeakPassword"
import { getFullAppVersion } from "~/utils/common"
import { getSystemLanguageMatchSync } from "~/utils/language"
import { getCurrentUserConfigDB } from "~/utils/login"
import { fetchSensitiveList } from "~/utils/sensitive"

import { OssStorage } from "../constant"

// 版本号，规则为：版本号 构建日期
const packageVersion = getFullAppVersion()

/**
 * 根据语言键设置应用语言的 hook 函数
 */
export const useUpdateLanguageEffect = () => {
  // const languageKey = (useSetting("languageKey") ?? DEFAULT_SETTINGS.languageKey) as string
  const [sysLanguage] = useLanguage()
  const languageKey = (Storage.get("language") || "system" || DEFAULT_SETTINGS.languageKey) as string

  const { i18n } = useTranslation()
  const [_, setLanguageKey] = useSettingState("languageKey", true)

  useEffect(() => {
    session.userId && setLanguageKey(languageKey)

    session.userId && i18n.changeLanguage(getSystemLanguageMatchSync(languageKey))
  }, [i18n, languageKey, setLanguageKey, session.userId])
}

/**
 * 加载好友邀请列表的 hook
 */
export const useLoadInvitationsEffect = () => {
  // const loadInvitations = useLoadInvitations()
  const fetchInvitations = useFetchInvitations()

  useEffect(() => {
    if (!session.userId) {
      return
    }

    void fetchInvitations()
    // void loadInvitations()
  }, [fetchInvitations])
}

/**
 * 根据主题模式设置应用主题的 hook 函数
 */
export const useUpdateThemeEffect = () => {
  const themeMode = useSetting("themeMode") ?? DEFAULT_SETTINGS.themeMode
  const { setTheme } = useTheme()
  useEffect(() => {
    session.userId && setTheme(themeMode)
  }, [themeMode, setTheme])
}

//初始程序,系统配置
export const initSystemConfig = async () => {
  try {
    const results = await getCurrentUserConfigDB(session.userId)

    if (results) {
      const { winShowHideHotkey, systemNotification } = results

      if (window.__ELECTRON_CONTEXT_BRIDGE__ && winShowHideHotkey) {
        window.__ELECTRON_CONTEXT_BRIDGE__.hideHotkey({
          shortcut: winShowHideHotkey,
          action: "hide",
          preValue: winShowHideHotkey,
        })
        Storage.set("HIDE_HOTKEY", winShowHideHotkey)
      }

      Storage.set("ENABLE_NOTIFICATIONS", systemNotification)
    }
  } catch (e) {
    console.log(e)
  }
}

//定时 设置 群发消息间隔
export const useSetGroupMessageInterval = () => {
  const setIntervalHandle = useRef<number>()

  useEffect(() => {
    const getGroupMessageInterval = async (http: string) => {
      const res = await bizClient.system.getHttpSystemConfigV2(http)
      // @ts-ignore
      Storage.set("groupMessageInterval", Number(res?.groupMessageInterval) || 1000)
      const initAppData = Storage.get(OssStorage.HTTP_NETWORK)
      Storage.set(OssStorage.HTTP_NETWORK, { ...initAppData, data: res })
    }

    const http = Storage.get(OssStorage.HTTP_NETWORK) ? Storage.get(OssStorage.HTTP_NETWORK).http : null

    if (!http) {
      Storage.set("groupMessageInterval", 1000)

      return
    }

    getGroupMessageInterval(http) // 执行一次请求
    setIntervalHandle.current = window.setInterval(() => {
      getGroupMessageInterval(http)
    }, 300000)

    return () => window.clearInterval(setIntervalHandle.current)
  }, [])
}

/**
 *用于读取本地message文件
 */
export const useInitMessage = () => {
  useEffect(() => {
    if (!window.__ELECTRON_CONTEXT_BRIDGE__) return

    window.__ELECTRON_CONTEXT_BRIDGE__.fileContent(async (_event: unknown, val: { content: string }) => {
      // 解码出来的数据放入
      const translationMessages = JSON.parse(decrypt(val.content))
      await getTranslateMessagesDatabase()?.setAll(Object.values(translationMessages))
      messagesModule.dispatch(updateTranslateMessageAll(translationMessages))
    })
  }, [])
}

/**
 *用于检测软件是否强制更新
 */
type UpdateType = {
  chip?: number
  versionNumber: string
  storeUrl: string
  forceUpdate: boolean
  reminderType: number
}
export const useGetLatestVersion = () => {
  const [sysLanguage] = useLanguage()
  const settingLanguageKey = useSetting("languageKey")
  // const languageKey = (useSetting("languageKey") || sysLanguage || DEFAULT_SETTINGS.languageKey) as string

  /**
   * 选择跟随系统语言，不为中文，返回英文，是中文，返回中文
   * 选择某个语言，不为中文，返回英文，是中文，返回中文
   */
  const languageKey = useMemo(() => {
    if (settingLanguageKey === "system") {
      if (sysLanguage !== LANG.zhCN) return LANG.enUS

      return LANG.zhCN
    }

    if (settingLanguageKey !== LANG.zhCN) return LANG.enUS

    return LANG.zhCN
  }, [settingLanguageKey, sysLanguage])

  return useCallback(async () => {
    return new Promise((resolve) => {
      if (window.__ELECTRON_CONTEXT_BRIDGE__) {
        window.__ELECTRON_CONTEXT_BRIDGE__.getPlatform()

        if (!session.userId) return // 通过session.userId判断当前是否已经登录

        // 当verifyAppVersion 为false时，不请求getLatestVersion 拉取最新版本接口
        if (Storage.get(OssStorage.HTTP_NETWORK)?.data?.verifyAppVersion === "false") return

        window.__ELECTRON_CONTEXT_BRIDGE__.sendPlatform(
          async (_event: unknown, val: { systemPlatform: number; chip?: number }) => {
            try {
              const res = await bizClient.system.getLatestVersionV2({
                language: languageKey,
                platform: val.systemPlatform,
                version: packageVersion,
                chip: val?.chip,
              })
              // 由于每次关闭应用，local存储的值都会消失，所以只要请求成功就要存储版本信息

              Storage.set("ApplyUpdate", res)
            } catch (e) {
              Storage.remove("ApplyUpdate")
            }
            resolve(true)
          },
        )
      }
    })
  }, [languageKey, packageVersion])
}

export const useInitUpdateSoftware = () => {
  const [sysLanguage] = useLanguage()
  const settingLanguageKey = useSetting("languageKey")
  // const languageKey = (useSetting("languageKey") || sysLanguage || DEFAULT_SETTINGS.languageKey) as string

  const timerRef = useRef<NodeJS.Timeout>()

  /**
   * 选择跟随系统语言，不为中文，返回英文，是中文，返回中文
   * 选择某个语言，不为中文，返回英文，是中文，返回中文
   */
  const languageKey = useMemo(() => {
    if (settingLanguageKey === "system") {
      if (sysLanguage !== LANG.zhCN) return LANG.enUS

      return LANG.zhCN
    }

    if (settingLanguageKey !== LANG.zhCN) return LANG.enUS

    return LANG.zhCN
  }, [settingLanguageKey, sysLanguage])

  useEffect(() => {
    let isFirstSettimeout = true

    // 计算当前时间与下一个2点相隔的毫秒差
    const onCalcDiffTime = () => {
      const newDate = new Date()
      const today = format(newDate, "yyyy-MM-dd")
      const tomorrowTime = format(addDays(newDate, 1), "yyyy-MM-dd") + " 02:00:00"
      let diffMs = differenceInMilliseconds(new Date(today + " 02:00:00"), newDate)

      if (diffMs < 0) {
        diffMs = differenceInMilliseconds(new Date(tomorrowTime), newDate)
      }

      return diffMs
    }

    // 每天早上两点会提醒用户更新，这里设置定时器
    const timerFun = (delay: number) => {
      timerRef.current = setTimeout(() => {
        // 清除掉之前的计时器
        clearTimeout(timerRef.current)
        timerRef.current = undefined
        popupModule.dispatch(setApplyUpdateModal(Storage.get("ApplyUpdate")))

        if (isFirstSettimeout) {
          isFirstSettimeout = false
          // 计算新的delay
          const newDelay = 24 * 60 * 60 * 1000
          timerFun(newDelay)
        }
      }, delay)
    }

    const getLatestVersion = async () => {
      // platform 传入当前系统标识
      if (window.__ELECTRON_CONTEXT_BRIDGE__) {
        window.__ELECTRON_CONTEXT_BRIDGE__.getPlatform()

        if (!session.userId) return // 通过session.userId判断当前是否已经登录

        // 当verifyAppVersion为"false"时，不请求getLatestVersion拉取最新版本接口
        if (Storage.get(OssStorage.HTTP_NETWORK).data.verifyAppVersion === "false") return

        window.__ELECTRON_CONTEXT_BRIDGE__.sendPlatform(
          async (_event: unknown, val: { systemPlatform: number; chip?: number }) => {
            try {
              const res = await bizClient.system.getLatestVersionV2({
                language: languageKey,
                platform: val.systemPlatform,
                version: packageVersion,
                chip: val?.chip,
              })
              // 由于每次关闭应用，local存储的值都会消失，所以只要请求成功就要存储版本信息
              Storage.set("ApplyUpdate", res)

              // versionNumber 最新版本
              const { versionNumber, reminderType, forceUpdate } = res as UpdateType

              if (versionNumber === packageVersion || (!forceUpdate && reminderType === 1)) {
                weakPasswordManager.openWeakPasswordModal()

                return
              }

              popupModule.dispatch(setApplyUpdateModal({ ...(res as unknown as ApplyUpdate) }))
              timerFun(onCalcDiffTime())
            } catch (e) {
              Storage.remove("ApplyUpdate")
            }
          },
        )
      }
    }

    getLatestVersion()

    return () => {
      timerRef.current && clearTimeout(timerRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
}

// 更新好友在线状态
const useUpdateFriendOnlineStatus = () => {
  useEffect(() => {
    // 更新本地数据库在线数据
    updateManyUserFields({ onlineStatus: false }, { onlineStatus: true }).then(() => {
      updateAllOnlineFriendStatus()
    })
  }, [])
}

/**
 * 用于初始化应用的 hook 函数
 *
 * @returns 应用是否完成初始化
 */
export const useInitApp = () => {
  const [initialized, setInitialized] = useState<boolean>(false)
  // 获取群活跃等级规则
  const { getGroupActivityLevelRoles } = useGroupActivityLevelRoles()

  useMount(() => {
    if (session.userId) {
      // 初始化时将本地全部好友在线状态设置为 false
      updateManyUserFields({ onlineStatus: false }, { status: 1 }).then(() => {
        console.log("已将所有好友在线状态设置为 false")
      })

      loadUserTranslate()
      loadDefaultTranslateConfig()
      // console.log("initApp")
      // 加载特定用户
      loadUser({ id: session.userId, isForce: true })
      // 初始化敏感词
      fetchSensitiveList()
      // 初始化群列表，已经在鉴权成功后调用，此处注销
      // loadGroupList({})
      // 初始化分组列表
      loadGroupings()
      // 初始化好友列表
      loadFriends()
      // 初始化黑名单
      fetchBlockListFriends()
      initSystemConfig()
      // 获取群活跃等级规则
      getGroupActivityLevelRoles()
    }
  })

  // 调用应用的 hooks
  useUpdateLanguageEffect()
  useUpdateThemeEffect()
  // useLoadDataFromDb()
  useInitMessage()
  useLoadInvitationsEffect()
  useInitUpdateSoftware()
  // useLoadFriendsEffect()
  // useLoadGroupsEffect()
  // 初始化不再加载STSToken
  // useInitOssConfig()
  useSetGroupMessageInterval()
  // 从数据库加载配置
  // const loadConversationLatestMessages = useLoadConversationLatestMessages()
  const loadSetting = useLoadSetting()
  useMount(() => {
    if (!session.userId) {
      return setInitialized(true)
    }

    void (async () => {
      // void loadConversationLatestMessages()
      await Promise.all(DEFAULT_SETTING_IDS.map(loadSetting))
      setInitialized(true)
    })()
  })
  // 更新好友在线状态
  useUpdateFriendOnlineStatus()

  return initialized
}
