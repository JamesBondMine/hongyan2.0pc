import { useRequest } from "ahooks"
import { useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { Button } from "~/components"
import { useFlashToast, useIsMobileSize, useSettingState } from "~/hooks"
import { useRequestWithCache } from "~/hooks/useRequestWithCache"
import { DefaultTranslateConfig } from "~/services/java/biz-sdk/TranslateService"
import { bizClient } from "~/services/java/clients"
import { session } from "~/session"
import { loadDefaultTranslateConfig } from "~/StateManager"
import { Grid } from "~/system"
import { isShowErrorMessage } from "~/utils/service"

import {
  ChannelAndLanguageRef,
  TranslationChannelAndLanguage,
} from "../View/TranslationConfigWrap/TranslationChannelANDLanguage"

import { StyleSection, TopBack } from "./components"

const defaultData = { translateSwitch: false, dialogId: "12", level: 1 }

export const TrantionManage: React.FC = () => {
  const { t } = useTranslation()
  const [translateKey] = useSettingState("languageKey")
  const flashToast = useFlashToast()
  const isMobile = useIsMobileSize()
  const { data: channelAndLanguageList = [] } = useRequestWithCache(getChannelAndLanguage)
  const { data: translateConfig } = useRequest(getTranslateConfigInfo)
  const translateRef = useRef<ChannelAndLanguageRef>(null)
  const sendTranslateRef = useRef<ChannelAndLanguageRef>(null)
  const [loading, setLoading] = useState(false)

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

  async function getTranslateConfigInfo() {
    try {
      const res = await bizClient.translate.getDefaultTranslateConfig()

      return res
    } catch (e) {
      console.log(e)

      return undefined
    }
  }

  async function onConfirm() {
    if (loading) return

    setLoading(true)
    const pragmas: DefaultTranslateConfig = { userUid: session.userId }

    if (translateRef.current) {
      const { selectChannel, selectedLanguage } = translateRef.current

      // 坑点
      pragmas.receiveChannel = String(selectChannel?.value)
      pragmas.receiveChannelName = String(selectChannel?.label)

      pragmas.receiveTargetLang = String(selectedLanguage?.value)
      pragmas.receiveTargetLangName = String(selectedLanguage?.label)
    }

    if (sendTranslateRef.current) {
      const { selectedLanguage, selectChannel } = sendTranslateRef.current

      pragmas.sendChannel = String(selectChannel?.value)
      pragmas.sendChannelName = String(selectChannel?.label)

      pragmas.sendTargetLang = String(selectedLanguage?.value)
      pragmas.sendTargetLangName = String(selectedLanguage?.label)
    }

    try {
      await bizClient.translate.setDefaultTranslateConfig(pragmas)
      flashToast(t("设置成功"))
      await loadDefaultTranslateConfig()
    } catch (e) {
      console.log(e)
    } finally {
      setLoading(false)
    }
  }

  return (
    <StyleSection>
      <TopBack
        title={t("翻译管理")}
        btnNode={
          <Button color="PRIMARY" onClick={onConfirm}>
            {t("确定")}
          </Button>
        }
      />
      <Grid color="accountSecurity.foreground" px={20}>
        <Grid container gap={10} alignItems="center" flexDirection="column" columns={6}>
          <Grid xs={6}>{t("接收翻译默认值")}</Grid>
          <Grid xs={6}>
            <TranslationChannelAndLanguage
              direction={isMobile ? "vertical" : "horizontal"}
              ref={translateRef}
              channelAndLanguageList={channelAndLanguageList || []}
              defaultTranslateConfig={{
                ...defaultData,
                channel: translateConfig?.receiveChannel,
                targetLang: translateConfig?.receiveTargetLang,
              }}
            />
          </Grid>
        </Grid>

        <Grid container gap={10} alignItems="center" flexDirection="column" columns={6} pt={14}>
          <Grid xs={6}>{t("发送翻译默认值")}</Grid>
          <Grid xs={6}>
            <TranslationChannelAndLanguage
              direction={isMobile ? "vertical" : "horizontal"}
              ref={sendTranslateRef}
              channelAndLanguageList={channelAndLanguageList || []}
              defaultTranslateConfig={{
                ...defaultData,
                channel: translateConfig?.sendChannel,
                targetLang: translateConfig?.sendTargetLang,
              }}
            />
          </Grid>
        </Grid>
      </Grid>
    </StyleSection>
  )
}
