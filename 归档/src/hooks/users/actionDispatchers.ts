import { useCallback } from "react"

import type { EntityIdPopup, FriendProfileDialogEntityIdPopup, Message } from "~/entities"
import { useFriends, useGroups } from "~/hooks"
import {
  popupModule,
  setAllPopup,
  setFriendProfileDialog,
  setSearchUsersByKeyword,
  setSendInvitationDialog,
  userModule,
} from "~/StateManager"
import { useAppDispatch, usersSlice } from "~/store"
import { formatSearchMessages, getMessagesByKeyword, searchFriends, searchGroups } from "~/utils"
import { useCurrentRoleConfigById } from "~/websocket/hooks/useCurrentUserRoleConfig"

const {
  unsetGlobalSearchResults,
  setGlobalSearchResults,
  setAcceptInvitationDialog,
  // setFriendProfileDialog,
} = usersSlice.actions

/**
 * 返回用于取消设置用户设置搜索结果的函数
 *
 * @returns 用于取消设置用户设置搜索结果的函数
 */
export const useUnsetUsersSearchResultIds = () => {
  return useCallback(() => {
    userModule.dispatch(setSearchUsersByKeyword(""))
  }, [])
}

/**
 * 返回用于设置全局搜索结果的函数
 *
 * @returns 用于全局搜索结果的函数
 */
export const useSetGlobalSearchResults = () => {
  const { roleConfig: isShowFileAssistant } = useCurrentRoleConfigById("isShowFileAssistant")
  const dispatch = useAppDispatch()
  const friends = useFriends()
  const groups = useGroups()
  // const allMessage = useAllMessage()

  return useCallback(
    async (keyword: string) => {
      const lowercaseKeyword = keyword.toLowerCase()
      const searchMessages = (await getMessagesByKeyword(lowercaseKeyword)) || ([] as Message[])
      const searchResults = {
        friends: searchFriends(lowercaseKeyword, friends, isShowFileAssistant?.configValue),
        groups: searchGroups(lowercaseKeyword, groups),
        chatRecords: formatSearchMessages(searchMessages, groups, friends),
        keyword,
      }
      const nonEmptyResults = Object.fromEntries(
        Object.entries(searchResults).filter(([_, results]) => results.length !== 0),
      )
      dispatch(setGlobalSearchResults(nonEmptyResults))
    },
    [friends, groups, isShowFileAssistant?.configValue],
  )
}

/**
 * 返回用于取消设置全局搜索结果的函数
 *
 * @returns 用于取消设置全局搜索结果的函数
 */
export const useUnsetGlobalSearchResults = () => {
  const dispatch = useAppDispatch()

  return useCallback(() => dispatch(unsetGlobalSearchResults()), [dispatch])
}

/**
 * 返回用于设置发送好友邀请对话框的函数
 *
 * @returns 用于设置发送好友邀请对话框的函数
 */
export const useSetSendInvitationDialog = () => {
  return useCallback((dialog?: EntityIdPopup) => {
    popupModule.dispatch(setSendInvitationDialog(dialog))
  }, [])
}

/**
 * 返回用于取消设置发送好友邀请对话框的函数
 *
 * @returns 用于取消设置发送好友邀请对话框的函数
 */
export const useUnsetSendInvitationDialog = () =>
  useCallback(() => popupModule.dispatch(setSendInvitationDialog(undefined)), [])

/**
 * 返回用于设置接受好友邀请对话框的函数
 *
 * @returns 用于设置接受好友邀请对话框的函数
 */
export const useSetAcceptInvitationDialog = () => {
  const dispatch = useAppDispatch()

  return useCallback((dialog?: EntityIdPopup) => dispatch(setAcceptInvitationDialog(dialog)), [dispatch])
}

/**
 * 返回用于取消设置接受好友邀请对话框的函数
 *
 * @returns 用于取消设置接受好友邀请对话框的函数
 */
export const useUnsetAcceptInvitationDialog = () => {
  const dispatch = useAppDispatch()

  return useCallback(() => dispatch(setAcceptInvitationDialog(undefined)), [dispatch])
}

/**
 * 返回用于设置好友资料对话框的函数
 *
 * @returns 用于设置好友资料对话框的函数
 */
export const useSetFriendProfileDialog = () => {
  return useCallback(
    (dialog: FriendProfileDialogEntityIdPopup) => popupModule.dispatch(setFriendProfileDialog(dialog)),
    [],
  )
}

/**
 * 返回用于取消设置好友资料对话框的函数
 *
 * @returns 用于取消设置好友资料对话框的函数
 */
export const useUnsetFriendProfileDialog = () => {
  return useCallback(() => popupModule.dispatch(setFriendProfileDialog(undefined)), [])
}

/**
 * 返回用于取消设置所有对话框的函数
 *
 * @returns 用于取消设置所有对话框的函数
 */
// TODO:未来作为一个普通方法调用，不作为 hooks 使用
export const useUnsetAllDialogs = () => {
  return useCallback(() => {
    popupModule.dispatch(setAllPopup())
  }, [])
}
