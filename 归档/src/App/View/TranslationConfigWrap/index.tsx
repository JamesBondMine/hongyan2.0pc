import { useEffect } from "react"

import { Conversation } from "~/entities"
import { popupModule, setToggleTranslationConfigModal, usePopupModule } from "~/StateManager"

import { TranslationConfig } from "./TranslationConfig"

type Props = {
  conversation: Conversation
  // 其他侧边栏
  showAwaySideBar: boolean
}
export interface AccountInfoType {
  username: string
  term: string
  term_used: string
  grade: number
}

export function TranslationConfigWrap(props: Props) {
  const { conversation, showAwaySideBar } = props
  const translationConfigModalState = usePopupModule("translationConfigModal")

  useEffect(() => {
    // 当打开其他侧边栏时，再打开翻译的侧边栏，手动关闭掉翻译的侧边栏
    if (translationConfigModalState && showAwaySideBar) {
      popupModule.dispatch(setToggleTranslationConfigModal())
    }
  }, [showAwaySideBar, translationConfigModalState])

  if (!translationConfigModalState || showAwaySideBar) {
    return null
  }

  return <TranslationConfig conversation={conversation} />
}
