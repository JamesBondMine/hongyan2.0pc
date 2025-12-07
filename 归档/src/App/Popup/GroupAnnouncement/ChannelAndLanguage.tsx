import { forwardRef, Ref, SyntheticEvent, useEffect, useImperativeHandle, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"

import { useFlashToast, useSettingState } from "~/hooks"
import { useRequestWithCache } from "~/hooks/useRequestWithCache"
import { ChannelListResponse } from "~/services/java/biz-sdk/TranslateService"
import { bizClient } from "~/services/java/clients"
import { session } from "~/session"
import { Grid } from "~/system"
import { isShowErrorMessage } from "~/utils/service"

import AutocompleteMultiple, { IOptionItemType } from "./AutocompleteMultiple"

type Props = {
  onChange: (config: IChannelAndLanguageRef) => void
  defaultLang: IOptionItemType
  defaultTranslationConfig: {
    channelId: string
  } & { [key: string]: string }
}

export type IChannelAndLanguageRef = {
  selectedChannel: IOptionItemType[]
  selectedLanguage: IOptionItemType[]
}

const ChannelAndLanguage = forwardRef((props: Props, ref: Ref<IChannelAndLanguageRef>) => {
  const { onChange, defaultLang, defaultTranslationConfig } = props
  const { t } = useTranslation()
  const flashToast = useFlashToast()
  const [translateKey] = useSettingState("languageKey")
  // 选中通道
  const [selectedChannel, setSelectedChannel] = useState<IOptionItemType[]>([])
  // 选中语种
  const [selectedLanguage, setSelectedLanguage] = useState<IOptionItemType[]>([defaultLang])

  const { data: channelAndLanguageList = [] } = useRequestWithCache(getChannelAndLanguage)

  const [langTableList, setLangTableList] = useState<ChannelListResponse[0]["lang_table"]>([])

  // 见局部内容输出
  useImperativeHandle(
    ref,
    () => ({
      selectedChannel,
      selectedLanguage,
    }),
    [selectedChannel, selectedLanguage],
  )

  useEffect(() => {
    if (channelAndLanguageList.length) {
      const defaultChannel = defaultTranslationConfig?.channelId

      if (!defaultChannel) return

      const channel = channelAndLanguageList.find((item) => item.id === defaultChannel)

      if (!channel) return

      setSelectedChannel([{ label: channel.name, value: channel.id }])
      const langAllList = channel.lang_table

      setLangTableList(langAllList)
      const defaultLangList = Object.keys(defaultTranslationConfig).filter((key) => key !== "channelId")
      const langList = langAllList.filter((item) => defaultLangList.indexOf(item.slug) !== -1)

      if (!langList.length) return

      setSelectedLanguage(langList.map((x) => ({ label: x.name, value: x.slug })))
    }
  }, [defaultTranslationConfig, channelAndLanguageList])

  // 通道语种变更时触发
  useEffect(() => {
    onChange({ selectedChannel: selectedChannel, selectedLanguage: selectedLanguage })
  }, [selectedChannel, selectedLanguage])

  //  切换通道
  const handleChangeChannel = (event: SyntheticEvent, value: IOptionItemType[] | null) => {
    event.stopPropagation()

    if (!value) return

    const newVal = value.filter((i) => !selectedChannel.some((s) => s.value === i.value))

    setSelectedChannel(newVal)
    setSelectedLanguage([defaultLang])

    if (!value.length) {
      setLangTableList([])

      return
    }

    const channel = channelAndLanguageList.find((x) => x.id === value[0].value)
    setLangTableList(channel?.lang_table ?? [])
  }

  //  切换语种
  const handleChangeLanguage = (event: SyntheticEvent, value: IOptionItemType[] | null) => {
    event.stopPropagation()

    if (!value) return

    if (value.length > 15) return flashToast(t("最多可选15个语种"))

    setSelectedLanguage([defaultLang, ...value.filter((option) => option.value !== defaultLang.value)])
  }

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

  const channelList = useMemo(
    () => channelAndLanguageList.map((x) => ({ label: x.name, value: x.id })),
    [channelAndLanguageList],
  )
  const languageList = useMemo(() => langTableList.map((x) => ({ label: x.name, value: x.slug })), [langTableList])

  return (
    <>
      <Grid
        container
        px={20}
        justifyContent={"space-between"}
        alignItems={"center"}
        flexWrap={"nowrap"}
        sx={{ marginBottom: 20 }}
      >
        <Grid alignItems={"center"} flexShrink={0} fontSize={14}>
          {t("通道")}
        </Grid>
        <AutocompleteMultiple
          placeholder={t("请选择")}
          onChange={handleChangeChannel}
          value={selectedChannel}
          options={channelList}
          isMultiple={false}
        />
      </Grid>
      <Grid
        container
        px={20}
        justifyContent={"space-between"}
        alignItems={"center"}
        flexWrap={"nowrap"}
        sx={{ marginBottom: 20 }}
        onClick={() => {
          !selectedChannel.length && flashToast(t("请先选择翻译通道"))
        }}
      >
        <Grid alignItems={"center"} flexShrink={0} fontSize={14}>
          {t("语种")}
        </Grid>
        <AutocompleteMultiple
          placeholder={t("请选择")}
          onChange={handleChangeLanguage}
          value={selectedLanguage}
          options={languageList}
          disabled={!selectedChannel.length}
        />
      </Grid>
    </>
  )
})

export default ChannelAndLanguage
