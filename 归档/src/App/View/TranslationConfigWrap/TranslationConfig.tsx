import { useClickAway } from "ahooks"
import React, { useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { Switch } from "~/components"
import { ReactComponent as SendMessageTranslateIcon } from "~/components/assets/icon-message-translate.svg"
import SideModal from "~/components/SideModal"
import { Conversation } from "~/entities"
import { useFlashToast, useSettingState } from "~/hooks"
import { useRequestWithCache } from "~/hooks/useRequestWithCache"
import { useUploadTranslateConfig } from "~/hooks/useUploadTranslateConfig"
import { bizClient } from "~/services/java/clients"
import { session } from "~/session"
import {
  getTranslateConfigByConversationId,
  loadDefaultTranslateConfig,
  MessageTranslateConfig,
  popupModule,
  setToggleTranslationConfigModal,
} from "~/StateManager"
import { Grid } from "~/system"
import { isShowErrorMessage } from "~/utils/service"

import { ChannelAndLanguageRef, TranslationChannelAndLanguage } from "./TranslationChannelANDLanguage"

interface IProps {
  conversation: Conversation
}

export function TranslationConfig(props: IProps) {
  const { conversation } = props
  const { t } = useTranslation()
  const [translateKey] = useSettingState("languageKey")
  const flashToast = useFlashToast()

  const uploadTranslateConfig = useUploadTranslateConfig()
  const sideBarRef = useRef<HTMLDivElement>(null)
  const receiveTranslateRef = useRef<ChannelAndLanguageRef>(null)
  const sendTranslateRef = useRef<ChannelAndLanguageRef>(null)

  const initTranslateValue: MessageTranslateConfig = {
    translateSwitch: 0,
    receiveTranslateSwitch: 0,
    userUid: session.userId,
    level: 1,
    dialogId: conversation.targetId,
    channel: "",
    channelName: "",
    targetLang: "",
    receiveChannel: "",
    receiveChannelName: "",
    receiveTargetLang: "",
    receiveTargetLangName: "",
  }
  const [sendChecked, setSendChecked] = useState<0 | 1>(0)
  const [receiveChecked, setReceiveChecked] = useState<0 | 1>(0)
  const [defaultTranslateConfig, setDefaultTranslateConfig] = useState<MessageTranslateConfig>(initTranslateValue)

  const { data: channelAndLanguageList = [] } = useRequestWithCache(getChannelAndLanguage)

  useClickAway(() => {
    // 关闭侧边栏
    popupModule.dispatch(setToggleTranslationConfigModal())
  }, sideBarRef)

  useEffect(() => {
    getDefaultTranslateConfig()
  }, [])

  // 获取所有通道和语种
  async function getChannelAndLanguage() {
    try {
      const result = await bizClient.translate.getChannelLanguageRequest(session.userId, translateKey as string)

      return { success: true, data: result }
    } catch (error: any) {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }

      return { success: false, data: [] }
    }
  }

  // 获取翻译默认值
  async function getDefaultTranslateConfig() {
    const conversationTranslateConfig = getTranslateConfigByConversationId(conversation.targetId)
    let defaultConfig: MessageTranslateConfig

    if (conversationTranslateConfig) {
      if (conversationTranslateConfig.level === 0) {
        const { level, dialogId, userUid } = initTranslateValue
        defaultConfig = { ...conversationTranslateConfig, level, dialogId, userUid }
      } else {
        defaultConfig = conversationTranslateConfig
      }
    } else {
      const translateConfigDefault = await loadDefaultTranslateConfig()

      if (translateConfigDefault) {
        const { level, dialogId, userUid } = initTranslateValue
        defaultConfig = { ...translateConfigDefault, level, dialogId, userUid }
      } else {
        defaultConfig = initTranslateValue
      }
    }

    setDefaultTranslateConfig(defaultConfig)
    setSendChecked(defaultConfig.translateSwitch)
    setReceiveChecked(defaultConfig.receiveTranslateSwitch)
  }

  const validateAndSetChecked = (type: "send" | "receive") => {
    const selectChannel =
      type === "send" ? sendTranslateRef?.current?.selectChannel : receiveTranslateRef?.current?.selectChannel
    const selectedLanguage =
      type === "send" ? sendTranslateRef?.current?.selectedLanguage : receiveTranslateRef?.current?.selectedLanguage
    const floatMessage = type === "send" ? t("请选择发送翻译的通道和语种") : t("请先选择消息翻译的通道和语种")
    const setState = type === "send" ? setSendChecked : setReceiveChecked

    if (selectChannel && selectedLanguage) {
      setState(1)
    } else {
      flashToast(floatMessage)

      return false
    }

    return true
  }

  // change_switch方法
  const onChangeSwitch = (event: React.ChangeEvent<HTMLInputElement>, type: "send" | "receive") => {
    const checked = event.target.checked

    if (checked) {
      const bool = validateAndSetChecked(type)

      if (!bool) return
    } else {
      const setState = type === "send" ? setSendChecked : setReceiveChecked
      setState(0)
    }

    const onChangeTranslateConfig = type === "send" ? onChangeSendTranslateConfig : onChangeReceiveTranslateConfig
    const refCurrent = type === "send" ? sendTranslateRef.current : receiveTranslateRef.current

    if (refCurrent) {
      onChangeTranslateConfig(refCurrent, checked ? 1 : 0)
    }
  }

  // 接收翻译onChange
  function onChangeReceiveTranslateConfig(config: ChannelAndLanguageRef, switchChecked?: 0 | 1) {
    const { selectedLanguage, selectChannel } = config
    const { selectedLanguage: sendSelectedLanguage, selectChannel: sendSelectChannel } = sendTranslateRef.current || {}

    let translateSwitch = switchChecked ?? receiveChecked

    // 语种或通道只要存在一个空值，直接关闭自动翻译
    if (!selectChannel || !selectedLanguage) {
      translateSwitch = 0
    }

    uploadTranslateConfig({
      ...defaultTranslateConfig,
      channel: sendSelectChannel ? String(sendSelectChannel.value) : "",
      channelName: sendSelectChannel ? String(sendSelectChannel.label) : "",
      targetLang: sendSelectedLanguage ? String(sendSelectedLanguage.value) : "",
      targetLangName: sendSelectedLanguage ? String(sendSelectedLanguage.label) : "",
      translateSwitch: sendChecked,
      receiveChannel: selectChannel ? String(selectChannel.value) : "",
      receiveChannelName: selectChannel ? String(selectChannel.label) : "",
      receiveTargetLang: selectedLanguage ? String(selectedLanguage.value) : "",
      receiveTargetLangName: selectedLanguage ? String(selectedLanguage.label) : "",
      receiveTranslateSwitch: translateSwitch,
    })
    setReceiveChecked(translateSwitch)
  }

  // 发送翻译onChange
  function onChangeSendTranslateConfig(config: ChannelAndLanguageRef, switchChecked?: 0 | 1) {
    const { selectedLanguage, selectChannel } = config
    const { selectedLanguage: receiveSelectedLanguage, selectChannel: receiveSelectChannel } =
      receiveTranslateRef.current || {}
    let translateSwitch = switchChecked ?? sendChecked

    // 语种或通道只要存在一个空值，直接关闭自动翻译
    if (!selectChannel || !selectedLanguage) {
      translateSwitch = 0
    }

    uploadTranslateConfig({
      ...defaultTranslateConfig,
      receiveChannel: receiveSelectChannel ? String(receiveSelectChannel.value) : "",
      receiveChannelName: receiveSelectChannel ? String(receiveSelectChannel.label) : "",
      receiveTargetLang: receiveSelectedLanguage ? String(receiveSelectedLanguage.value) : "",
      receiveTargetLangName: receiveSelectedLanguage ? String(receiveSelectedLanguage.label) : "",
      receiveTranslateSwitch: receiveChecked,
      channel: selectChannel ? String(selectChannel.value) : "",
      channelName: selectChannel ? String(selectChannel.label) : "",
      targetLang: selectedLanguage ? String(selectedLanguage.value) : "",
      targetLangName: selectedLanguage ? String(selectedLanguage.label) : "",
      translateSwitch,
    })
    setSendChecked(translateSwitch)
  }

  const onClickClose = () => {
    popupModule.dispatch(setToggleTranslationConfigModal())
  }

  return (
    <SideModal title={t("翻译设置")} onClose={onClickClose}>
      <Grid px={10} container flexDirection="column" sx={{ height: "100%" }}>
        <Grid flex={1} sx={{ margin: "20px 4px" }}>
          <div>
            <Grid container gap={6} sx={{ marginBottom: 20 }}>
              <SendMessageTranslateIcon />
              <Grid container alignItems={"center"} color="common.foreground">
                {t("接收翻译")}
              </Grid>
            </Grid>
            <Grid container justifyContent="space-between" alignItems="center" sx={{ marginBottom: 20 }}>
              <Grid fontSize={14} color="common.foreground" fontWeight={400}>
                {t("自动翻译接收信息")}
              </Grid>
              <Switch onChange={(e) => onChangeSwitch(e, "receive")} checked={!!receiveChecked} />
            </Grid>
            <TranslationChannelAndLanguage
              ref={receiveTranslateRef}
              channelAndLanguageList={channelAndLanguageList}
              defaultTranslateConfig={{
                channel: defaultTranslateConfig?.receiveChannel,
                targetLang: defaultTranslateConfig?.receiveTargetLang,
              }}
              onChange={onChangeReceiveTranslateConfig}
            />
          </div>
          <div>
            <Grid container gap={6} sx={{ marginBottom: 20 }}>
              <SendMessageTranslateIcon />
              <Grid container alignItems={"center"} color="common.foreground" sx={{ fontSize: 14, fontWeight: 400 }}>
                {t("发送翻译")}
              </Grid>
            </Grid>
            <Grid container justifyContent="space-between" alignItems="center" sx={{ marginBottom: 20 }}>
              <Grid fontSize={14} color="common.foreground" fontWeight={400}>
                {t("发送消息实时翻译")}
              </Grid>
              <Switch onChange={(e) => onChangeSwitch(e, "send")} checked={!!sendChecked} />
            </Grid>
            <TranslationChannelAndLanguage
              ref={sendTranslateRef}
              channelAndLanguageList={channelAndLanguageList}
              defaultTranslateConfig={{
                channel: defaultTranslateConfig?.channel,
                targetLang: defaultTranslateConfig?.targetLang,
              }}
              onChange={onChangeSendTranslateConfig}
            />
          </div>
        </Grid>
      </Grid>
    </SideModal>
  )
}
