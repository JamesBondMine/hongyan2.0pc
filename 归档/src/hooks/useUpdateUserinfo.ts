import { useCallback } from "react"
import { useTranslation } from "react-i18next"

import { users } from "~/services"
import { session } from "~/session"
import { fetchUser, loadUser } from "~/StateManager"
// import { fetchUser } from "~/thunks"
import { isShowErrorMessage } from "~/utils/service"

import { useFlashToast } from "./toasts"

/**
 * 返回用于更新用户昵称的函数
 *
 * @returns 用于更新用户昵称的函数
 */
export const useUpdateNickname = () => {
  const { t } = useTranslation()
  const flashToast = useFlashToast()
  // const currentConversation = useCurrentConversation()
  // const fetchGroup = useFetchGroup()

  return useCallback(
    async (nickname: string) => {
      try {
        await users.updateNickname(nickname)
        // 更新用户信息
        await fetchUser(session.userId)

        // 更新群成员信息
        // if (conversation && conversation.type === CONVERSATION_TYPE.GROUP) {
        //   groupModule.dispatch(setMembers(conversation.targetId, {}, true))
        //   fetchGroup(conversation.targetId)
        // }

        flashToast(t("更新用户名成功"))

        return true
      } catch (error: any) {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }

        return false
      }
    },
    [t, flashToast, loadUser],
  )
}

/**
 * 返回用于更新用户头像的函数
 *
 * @returns 用于更新用户头像的函数
 */
export const useUpdateAvatar = () => {
  const { t } = useTranslation()
  const flashToast = useFlashToast()
  // const currentConversation = useCurrentConversation()
  // const fetchGroup = useFetchGroup()

  return useCallback(
    async (avatar: File) => {
      try {
        await users.updateAvatar(avatar)
        // 更新用户信息
        await fetchUser(session.userId)

        // 更新群成员信息
        // if (conversation && conversation.type === CONVERSATION_TYPE.GROUP) {
        //   groupModule.dispatch(setMembers(conversation.targetId, {}, true))
        //   fetchGroup(conversation.targetId)
        // }

        flashToast(t("更新用户头像成功"))

        return true
      } catch (error: any) {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }

        return false
      }
    },
    [t, flashToast, loadUser],
  )
}
