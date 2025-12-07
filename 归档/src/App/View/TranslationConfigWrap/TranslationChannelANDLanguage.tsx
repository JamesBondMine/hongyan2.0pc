import { t } from "i18next"
import { useEffect, useState, forwardRef, useImperativeHandle, Ref, useMemo } from "react"
import { useTranslation } from "react-i18next"

import { CustomSelect, StyledOption } from "~/components"
import { IOptionItemType } from "~/components/Autocomplete"
import { ChannelListResponse } from "~/services/java/biz-sdk/TranslateService"
import { Grid } from "~/system"

type Props = {
  channelAndLanguageList: ChannelListResponse
  defaultTranslateConfig?: {
    channel?: string // 通道
    targetLang?: string // 语种
  }
  onChange?: (config: ChannelAndLanguageRef) => void
  direction?: "vertical" | "horizontal"
}

type SelectedItem = IOptionItemType | null

export type ChannelAndLanguageRef = {
  selectChannel: SelectedItem
  selectedLanguage: SelectedItem
}

export function Translation(props: Props, ref: Ref<ChannelAndLanguageRef>) {
  const { channelAndLanguageList, defaultTranslateConfig, onChange, direction = "vertical" } = props
  const { t } = useTranslation()
  const [selectChannel, setSelectChannel] = useState<SelectedItem>(null)
  const [selectedLanguage, setSelectedLanguage] = useState<SelectedItem>(null)
  const [langTableList, setLangTableList] = useState<ChannelListResponse[0]["lang_table"]>([])

  // 见局部内容输出
  useImperativeHandle(
    ref,
    () => ({
      selectChannel,
      selectedLanguage,
    }),
    [selectedLanguage, selectChannel],
  )

  // 初始化赋值selectChannel和selectedLanguage
  useEffect(() => {
    if (channelAndLanguageList.length) {
      const defaultChannel = defaultTranslateConfig?.channel

      if (!defaultChannel) return

      const channel = channelAndLanguageList.find((item) => item.id === defaultChannel)

      if (!channel) return

      setSelectChannel({ label: channel.name, value: channel.id })
      setLangTableList(channel.lang_table)
      const defaultLang = defaultTranslateConfig?.targetLang

      if (!defaultLang) return

      const lang = channel.lang_table.find((item) => item.slug === defaultLang)

      if (!lang) return

      setSelectedLanguage({ label: lang.name, value: lang.slug })
    }
  }, [defaultTranslateConfig?.channel, defaultTranslateConfig?.targetLang, channelAndLanguageList])

  //  切换通道
  function onSelectedChange(value: SelectedItem) {
    setSelectChannel(value)
    setSelectedLanguage(null)
    onChange && onChange({ selectChannel: value, selectedLanguage: null })

    if (!value) return

    const channel = channelAndLanguageList.find((item) => item.id === value.value)
    setLangTableList(channel?.lang_table ?? [])
  }

  //  切换语种
  function onSelectedLanguageChange(value: SelectedItem) {
    setSelectedLanguage(value)
    onChange && onChange({ selectChannel: selectChannel, selectedLanguage: value })
  }

  const channelList = useMemo(
    () => channelAndLanguageList.map((x) => ({ label: x.name, value: x.id })),
    [channelAndLanguageList],
  )

  const languageList = useMemo(() => langTableList.map((x) => ({ label: x.name, value: x.slug })), [langTableList])

  if (direction === "horizontal") {
    return (
      <Grid container gap={10}>
        <Grid flex={1}>
          <Grid container gap={6} alignItems="center">
            <Grid color="common.foreground" sx={{ fontSize: 14, fontWeight: 400 }}>
              {t("通道")}
            </Grid>
            <ChannelSelect
              selectChannel={selectChannel}
              channelList={channelList}
              onSelectedChange={onSelectedChange}
            />
          </Grid>
        </Grid>
        <Grid flex={1}>
          <Grid container gap={6} alignItems="center">
            <Grid color="common.foreground" sx={{ fontSize: 14, fontWeight: 400 }}>
              {t("语种")}
            </Grid>
            <LanguageSelect
              selectChannel={selectChannel}
              selectedLanguage={selectedLanguage}
              languageList={languageList}
              onSelectedLanguageChange={onSelectedLanguageChange}
            />
          </Grid>
        </Grid>
      </Grid>
    )
  }

  return (
    <>
      <Grid container justifyContent={"space-between"} sx={{ marginBottom: 16 }}>
        <Grid
          container
          alignItems={"center"}
          color="common.foreground"
          sx={{ marginRight: 12, fontSize: 14, fontWeight: 400 }}
        >
          {t("通道")}
        </Grid>
        <ChannelSelect selectChannel={selectChannel} channelList={channelList} onSelectedChange={onSelectedChange} />
      </Grid>
      <Grid container justifyContent={"space-between"} sx={{ marginBottom: 16 }}>
        <Grid
          container
          alignItems={"center"}
          color="common.foreground"
          sx={{ marginRight: 12, fontSize: 14, fontWeight: 400 }}
        >
          {t("语种")}
        </Grid>
        <LanguageSelect
          selectChannel={selectChannel}
          selectedLanguage={selectedLanguage}
          languageList={languageList}
          onSelectedLanguageChange={onSelectedLanguageChange}
        />
      </Grid>
    </>
  )
}

export const TranslationChannelAndLanguage = forwardRef(Translation)

const ChannelSelect = (props: {
  selectChannel: SelectedItem
  channelList: IOptionItemType[]
  onSelectedChange: (value: SelectedItem) => void
}) => {
  const { selectChannel, channelList, onSelectedChange } = props

  return (
    <CustomSelect
      style={{ flex: 1, borderRadius: 1, height: 38, color: selectChannel?.value ? "" : "#999" }}
      onChange={(e) => {
        e?.stopPropagation()
      }}
      value={selectChannel?.value ?? "UN_SELECT"}
    >
      <StyledOption disabled={true} value="UN_SELECT" style={{ display: "none" }}>
        {t("请选择")}
      </StyledOption>
      {channelList.map((item) => (
        <StyledOption
          key={item.value}
          value={item.value}
          onClick={(e) => {
            e.stopPropagation()

            if (item.value === selectChannel?.value) return

            onSelectedChange(item)
          }}
        >
          {item.label}
        </StyledOption>
      ))}
    </CustomSelect>
  )
}

const LanguageSelect = (props: {
  selectChannel: SelectedItem
  selectedLanguage: SelectedItem
  languageList: { label: string; value: string }[]
  onSelectedLanguageChange: (value: SelectedItem) => void
}) => {
  const { selectChannel, selectedLanguage, languageList, onSelectedLanguageChange } = props

  return (
    <CustomSelect
      style={{ flex: 1, borderRadius: 1, height: 38, color: selectedLanguage?.value ? "" : "#999" }}
      onChange={(e) => {
        e?.stopPropagation()
      }}
      disabled={!selectChannel}
      value={selectedLanguage?.value ?? "UN_SELECT"}
    >
      <StyledOption disabled={true} value="UN_SELECT" style={{ display: "none" }}>
        {t("请选择")}
      </StyledOption>
      {languageList.map((item) => (
        <StyledOption
          key={item.value}
          value={item.value}
          onClick={(e) => {
            e.stopPropagation()

            if (item.value === selectedLanguage?.value) return

            onSelectedLanguageChange(item)
          }}
        >
          {item.label}
        </StyledOption>
      ))}
    </CustomSelect>
  )
}
