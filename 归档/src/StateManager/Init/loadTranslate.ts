import { bizClient } from "~/services/java/clients"
import { session } from "~/session"
import {
  conversationModule,
  MessageTranslateConfig,
  saveDefaultTranslateConfig,
  setSendMessageTranslateConfig,
} from "~/StateManager"

export const loadUserTranslate = async () => {
  try {
    const res = await bizClient.rawTranslate.getUserTranslate(session.userId)

    if (!res) return null

    // level:级别 0：用户全局配置；1：会话级别
    const sendMessageTranslationConfigs = res.filter((item) => item.level === 1)

    if (sendMessageTranslationConfigs.length) {
      conversationModule.dispatch(setSendMessageTranslateConfig(sendMessageTranslationConfigs))
    }
  } catch (error) {
    console.error(error)
  }
}

// 获取全局翻译的默认配置
export const loadDefaultTranslateConfig = async () => {
  try {
    const res = await bizClient.translate.getDefaultTranslateConfig()

    if (!res) return null

    // 将默认翻译配置转为 MessageTranslateConfig 的类型
    const defaultTranslateConfig: MessageTranslateConfig = {
      channel: res.sendChannel,
      channelName: res.sendChannelName,
      targetLang: res.sendTargetLang,
      targetLangName: res.sendTargetLangName,
      level: 0,
      dialogId: "",
      translateSwitch: 0,
      receiveTranslateSwitch: 0,
      userUid: session.userId,
      receiveChannel: res.receiveChannel,
      receiveChannelName: res.receiveChannelName,
      receiveTargetLang: res.receiveTargetLang,
      receiveTargetLangName: res.receiveTargetLangName,
    }
    saveDefaultTranslateConfig(defaultTranslateConfig)

    return defaultTranslateConfig
  } catch (error) {
    console.error(error)
  }
}
