import { useCallback, useContext, useState, useMemo, useEffect } from "react"
import React from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router"
import Storage from "store"

import { ConfirmationModal, Dialog, Divider, IconButton, UserInfoCard } from "~/components"
import { User } from "~/entities"
import { useCurrentUser, useSettingState, useSwitchConversation, useUpdateAvatar, useUpdateNickname } from "~/hooks"
import { ConversationContext } from "~/Provider/ConversationProvider"
import { session } from "~/session"
import { popupModule, setAllPopup } from "~/StateManager"
import { Grid, Popup, PopupAnchor } from "~/system"
import { getConversationsDatabase, getSettingsDatabase, getUsersDatabase } from "~/thunks"
import { customEvents, resizeElectronMinWindow } from "~/utils"

import { ReactComponent as SignOutIcon } from "./assets/icon-sign-out.svg"
import { ReactComponent as UserSettingsIcon } from "./assets/icon-user-settings.svg"

/**
 * 用户菜单属性
 */
export type UserMenuProps = {
  // 锚定点
  anchor?: PopupAnchor
  // 设置锚定点的函数（仅取消设置）
  setAnchor(vale: undefined): void
} & Omit<React.ComponentProps<typeof Popup>, keyof PopupAnchor | "children">

/**
 * 用户菜单
 *
 * @param props 用户菜单属性
 * @returns 用户菜单节点
 */
const UserMenuRc: React.FC<UserMenuProps> = ({ anchor, setAnchor }) => {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const user = useCurrentUser()
  const switchConversation = useSwitchConversation()
  const { clearConversations } = useContext(ConversationContext)

  const onClickAway = useCallback(() => setAnchor(undefined), [setAnchor])
  const [showModal, setShowModal] = useState(false)
  //控制退出登录弹框的显示隐藏
  const openModal = useCallback(() => {
    popupModule.dispatch(setAllPopup())

    setShowModal(true)
  }, [showModal])

  const closeModal = useCallback(() => {
    setShowModal(false)
  }, [showModal])

  //退出登录时注销隐藏快捷键
  const unregisterHotkey = useCallback(() => {
    if (window.__ELECTRON_CONTEXT_BRIDGE__) {
      window.__ELECTRON_CONTEXT_BRIDGE__.hideHotkey({
        shortcut: "",
        action: "hide",
        preValue: Storage.get("HIDE_HOTKEY"),
      })
    }
  }, [Storage.get("HIDE_HOTKEY")])

  const onConfirm = useCallback(() => {
    switchConversation(undefined)
    clearConversations?.()
    // 因为数据量过多目前会话和好友，超过3000以上，登陆后，直接从indexedDB 加载数据过慢，
    // 所以需要在退出登录时，再次登陆，时进行全量更新数据
    getSettingsDatabase()?.removeOne("conversationListUpdateTime")
    getConversationsDatabase()?.removeAll()
    getUsersDatabase()?.removeAll()
    signOut()
    unregisterHotkey()
  }, [clearConversations, navigate, switchConversation])

  const [, setPanelKey] = useSettingState("panelKey")
  const openSettingsView = useCallback(() => {
    // setPanelKey("SETTINGS")
    // setSettingsViewKey("SETTINGS")

    navigate("/settings")
    setAnchor(undefined)
  }, [setPanelKey, setAnchor])

  const updateNickname = useUpdateNickname()
  const onUpdateNickname = useCallback(
    async (nickname: string) => nickname !== user?.nickname && updateNickname(nickname),
    [user, updateNickname],
  )

  const updateAvatar = useUpdateAvatar()
  const onUpdateAvatar = useCallback(async (avatar: File) => updateAvatar(avatar), [updateAvatar])

  // 退出登陆， 跳转到登录页，因其他地方到组件在Router 组件到上层，所以无法直接使用 useNavigate，所以作为自定义事件进行绑定，
  const signOut = useCallback(() => {
    session.signOut()
    resizeElectronMinWindow()
    navigate("/login")
  }, [])
  useEffect(() => {
    window.addEventListener(customEvents.SIGN_OUT, signOut)

    return () => {
      window.removeEventListener(customEvents.SIGN_OUT, signOut)
    }
  }, [])

  if (!anchor) {
    return null
  }

  return (
    <Dialog
      width={300}
      anchorX={anchor.anchorX}
      anchorY={anchor.anchorY}
      offsetX={8}
      onClickAway={onClickAway}
      stopPropagation={false}
    >
      <Grid container flexDirection="column" px={30} py={20} gap={20}>
        <UserInfoCard
          user={user as User}
          onUpdateNickname={onUpdateNickname}
          onUpdateAvatar={onUpdateAvatar}
          isUserMenu={true}
          isShowAvatarModal={true}
        />
        <Divider my={0} />
        <Grid container flexDirection="column" gap={22}>
          <IconButton iconColor="PRIMARY" iconNode={<UserSettingsIcon />} onClick={openSettingsView}>
            {t("设置")}
          </IconButton>
          <IconButton iconColor="PRIMARY" iconNode={<SignOutIcon />} onClick={openModal}>
            {t("退出登录")}
          </IconButton>
        </Grid>
      </Grid>
      {showModal && (
        <ConfirmationModal onCancel={closeModal} onConfirm={onConfirm} title={t("退出登录")}>
          {t("确定退出登录？")}
        </ConfirmationModal>
      )}
    </Dialog>
  )
}

export const UserMenu = React.memo(UserMenuRc)
