import { useEffect } from "react"

import { useCurrentConversation, useSetSetting, useSetting } from "~/hooks"

/**
 * 为联系人面板更新视图键的 hook 函数
 */
export const useContactsViewEffect = () => {
  const contactsViewKey = useSetting("contactsViewKey")
  const currentConversation = useCurrentConversation()
  const setViewKey = useSetSetting("viewKey")

  useEffect(() => {
    contactsViewKey && setViewKey(contactsViewKey)

    return
  }, [contactsViewKey, currentConversation, setViewKey])
}
