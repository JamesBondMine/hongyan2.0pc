import { styled } from "@mui/system"
import { useToggle } from "ahooks"
import { useCallback, useContext } from "react"
import { useTranslation } from "react-i18next"
import { useSelector } from "react-redux"
import { useNavigate } from "react-router"
import Storage from "store"

import { ConfirmationModal, UserInfoCard } from "~/components"
import { User } from "~/entities"
import { useCurrentUser, useIsMobileSize, useSwitchConversation, useUpdateAvatar, useUpdateNickname } from "~/hooks"
import { ConversationContext } from "~/Provider"
import { session } from "~/session"
import { RootState } from "~/store"
import { Grid } from "~/system"
import { useTheme } from "~/theme"
import { getConversationsDatabase, getSettingsDatabase, getUsersDatabase } from "~/thunks"
import { resizeElectronMinWindow } from "~/utils"

import SettingRoutes from "./SettingRoutes"
import { ReactComponent as SignOutIcon } from "./SettingRoutes/assets/icon-signout.svg"
// import { SettingsView } from "./SettingsView"

const Setting = () => {
  const { t } = useTranslation()
  const { isPlatformMobile } = useSelector((state: RootState) => state.app)
  const { theme } = useTheme()
  const navigate = useNavigate()
  const user = useCurrentUser()
  const [showModal, { setLeft: closeModal, setRight: openModal }] = useToggle(false)
  const updateNickname = useUpdateNickname()
  const updateAvatar = useUpdateAvatar()
  const switchConversation = useSwitchConversation()
  const { clearConversations } = useContext(ConversationContext)
  const onUpdateNickname = async (nickname: string) => nickname !== user?.nickname && updateNickname(nickname)
  const onUpdateAvatar = async (avatar: File) => updateAvatar(avatar)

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

  const signOut = useCallback(() => {
    session.signOut()
    resizeElectronMinWindow()
    navigate("/login")
  }, [])
  const handleConfirmSignout = () => {
    switchConversation(undefined)
    clearConversations?.()
    // 因为数据量过多目前会话和好友，超过3000以上，登陆后，直接从indexedDB 加载数据过慢，
    // 所以需要在退出登录时，再次登陆，时进行全量更新数据
    getSettingsDatabase()?.removeOne("conversationListUpdateTime")
    getConversationsDatabase()?.removeAll()
    getUsersDatabase()?.removeAll()
    signOut()
    unregisterHotkey()
  }

  return (
    <SettingWrap sx={{ borderRadius: isPlatformMobile ? 0 : "10px 0 0 0" }}>
      <Grid
        container
        justifyContent="space-between"
        alignItems="center"
        flexWrap="nowrap"
        px={20}
        py={15}
        gap={20}
        mb={10}
        sx={{
          color: `${theme.palette.mode === "dark" ? "#C7D0DD" : "#333333"}`,
          background: `${theme.palette.mode === "dark" ? "#1C2025" : "#fff"}`,
        }}
      >
        <UserInfoCard
          user={user as User}
          onUpdateNickname={onUpdateNickname}
          onUpdateAvatar={onUpdateAvatar}
          isShowAvatarModal={true}
        />
        <Grid
          display="flex"
          width={30}
          height={30}
          borderRadius={"50%"}
          alignItems="center"
          justifyContent="center"
          bgcolor="#EAEEF9"
          flexShrink={0}
        >
          <SignOutIcon onClick={openModal} cursor="pointer" />
        </Grid>
      </Grid>
      {showModal && (
        <ConfirmationModal onCancel={closeModal} onConfirm={handleConfirmSignout} title={t("退出登录")}>
          {t("确定退出登录？")}
        </ConfirmationModal>
      )}
      {/* <SettingsView /> */}
      <SettingRoutes />
    </SettingWrap>
  )
}
const SettingWrap = styled("div")<{ marginBottom?: string }>(({ theme, marginBottom }) => ({
  marginBottom,
  overflowY: "auto",
  width: "100%",
  color: `${theme.palette.mode === "dark" ? "#C7D0DD" : "#333333"}`,
}))
const SettingHead = styled("div")(({ theme }) => ({
  height: "60px",
  padding: "20px",
  boxSizing: "border-box",
  fontSize: "16px",
  fontWeight: "500",
  borderRadius: "10px 0 0 0",
  borderBottom: "1px solid #E6E6E6",
  color: `${theme.palette.mode === "dark" ? "#C7D0DD" : "#333333"}`,
  background: `${theme.palette.mode === "dark" ? "#1C2025" : "#fff"}`,
}))
export default Setting
