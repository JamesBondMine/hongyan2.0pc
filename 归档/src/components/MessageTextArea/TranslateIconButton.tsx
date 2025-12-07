import { EntityId } from "@reduxjs/toolkit"
import React, { useMemo } from "react"

import { IconButton } from "~/components"
import { useConversationTranslateConfig } from "~/hooks"
import { useTheme } from "~/theme"

import { ReactComponent as SendMessageTranslateIcon } from "../assets/icon-message-translate.svg"

type Props = {
  conversationId: EntityId
  translateIconButtonCallback: () => void
}

export function TranslateIconButton(props: Props) {
  const { conversationId, translateIconButtonCallback } = props
  const { theme } = useTheme()

  const conversationTranslateConfig = useConversationTranslateConfig(conversationId)

  // const translateSwitch = useMemo(() => {
  //   if (conversationTranslateConfig && conversationTranslateConfig.sendMessageTranslateConfig) {
  //     return conversationTranslateConfig.sendMessageTranslateConfig.translateSwitch
  //   }

  //   return false
  // }, [conversationTranslateConfig])

  const iconBackgroundActivated = useMemo(() => theme.palette.sendMessageTextArea.iconBackgroundActivated, [theme])

  function toggleTranslationConfig(event: any) {
    event.stopPropagation()
    translateIconButtonCallback()
  }

  return (
    <IconButton
      iconNode={<SendMessageTranslateIcon />}
      onClick={toggleTranslationConfig}
      sx={{
        p: 2,
        "& svg path": { fill: conversationTranslateConfig?.translateSwitch ? iconBackgroundActivated : undefined },
      }}
    />
  )
}
