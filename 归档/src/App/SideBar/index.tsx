import { useToggle } from "ahooks"
import React, { memo, useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { useSelector } from "react-redux"
import { useLocation, useNavigate } from "react-router"
import Storage from "store"

import { AddQuickApplicationConfirmationModal } from "~/App/Popup/QuickApplication/AddQuickApplicationConfirmationModal"
import { QuickApplicationList } from "~/App/Popup/QuickApplication/QuickApplicationList"
import { ContextMenu, ContextMenuItem, NumericBadge } from "~/components"
import { SystemConfigEnum } from "~/constant"
import { PanelKey } from "~/entities"
import { useGroupNotificationsCount } from "~/hooks"
import { bizClient } from "~/services/java/clients"
import { readAllMessage } from "~/services/java/messages"
import {
  ApplyUpdate,
  conversationModule,
  doubleClickMessageAction,
  getConversationUnread,
  getCurrentConversationId,
  setDiscoverPageList,
  useConversationModel,
  useUserModel,
} from "~/StateManager"
import { hideQuickApplication } from "~/StateManager/Popup/processor"
import type { RootState } from "~/store"
import { Box, Grid, PopupAnchor } from "~/system"
import { getFullAppVersion, matchConversationId } from "~/utils/common"

import { ReactComponent as ContactsSelectedIcon } from "./assets/icon-contacts-selected.svg"
import { ReactComponent as ContactsIcon } from "./assets/icon-contacts.svg"
import { ReactComponent as ConversationsSelectedIcon } from "./assets/icon-conversations-selected.svg"
import { ReactComponent as ConversationsIcon } from "./assets/icon-conversations.svg"
import { ReactComponent as DiscoverSelectedIcon } from "./assets/icon-discover-selected.svg"
import { ReactComponent as DiscoverIcon } from "./assets/icon-discover.svg"
import { ReactComponent as GroupingSelectedIcon } from "./assets/icon-grouping-selected1.svg"
import { ReactComponent as GroupingIcon } from "./assets/icon-grouping1.svg"
import { ReactComponent as QuickAppAddIcon } from "./assets/icon-quickApp-add.svg"
import { ReactComponent as SettingsSelectedIcon } from "./assets/icon-settings-selected.svg"
import { ReactComponent as SettingsIcon } from "./assets/icon-settings.svg"
import { CurrentUserAvatar } from "./CurrentUserAvatar"
import { PanelControlButton } from "./PanelControlButton"

// 移动端底部footer显示白名单
export const mobileFooterWhitelist = ["/conversation", "/contactBook", "/settings", "/grouping"]

export const SideBar: React.FC = () => {
  const { isPlatformMobile } = useSelector((state: RootState) => state.app)
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  // 锚定点
  const [contextMenuAnchor, setContextMenuAnchor] = useState<PopupAnchor>()
  const [isDiscoverpage, setIsDiscoverpage] = useState(false)

  const isConversationPath = /\/conversation.*/.test(location.pathname)
  const isGroupingPath = /\/grouping.*/.test(location.pathname)
  const isContactBookPath = /\/contactBook.*/.test(location.pathname)
  const isDiscoverPath = /\/discover.*/.test(location.pathname)
  const isSettingsPath = /\/settings.*/.test(location.pathname)

  const applyUpdate: ApplyUpdate | undefined = Storage.get("ApplyUpdate")

  const incomingInvitationsCount = useUserModel("userInvitationsNum")
  const groupNotificationsCount = useGroupNotificationsCount()

  const conversationsUnread = useConversationModel("conversationsUnread")

  const invitationsCount = useMemo(
    () => incomingInvitationsCount + Number(groupNotificationsCount && 1),
    [incomingInvitationsCount, groupNotificationsCount],
  )

  useEffect(() => {
    getConversationUnread()
    isShowDiscoverPage()
  }, [])

  const [showAddQuickAppModal, { toggle: toggleAddQuickAppModal }] = useToggle(false)

  const onClickBack = (type: PanelKey) => {
    hideQuickApplication()

    if (type === "SETTINGS") {
      navigate("/settings")
    } else if (type === "CONTACTS") {
      navigate("/contactBook")
    } else if (type === "DISCOVER") {
      navigate("/discoverPage")
    } else if (type === "GROUPING") {
      navigate("/grouping")
    } else if (type === "CONVERSATIONS") {
      const currentConversationId = getCurrentConversationId()

      if (isPlatformMobile) {
        navigate("/conversation")
      } else if (currentConversationId) {
        const { type, id } = matchConversationId(currentConversationId as string)
        navigate(`/conversation/${type}/${id}`)
      } else {
        navigate("/conversation")
      }
    }
  }

  const handleDoubleClick = () => {
    conversationModule.dispatch(doubleClickMessageAction())
  }

  const getNumber = (type: PanelKey) => {
    switch (type) {
      case "CONVERSATIONS":
        return conversationsUnread || 0
      case "CONTACTS":
        return invitationsCount
      default:
        return 0
    }
  }

  // 触发右键菜单
  const handleContextMenuClick = (event: React.MouseEvent) => {
    requestAnimationFrame(() => {
      const { pageX: anchorX, pageY: anchorY } = event
      const anchor = { anchorX, anchorY }
      setContextMenuAnchor(anchor)
    })
  }

  // 清除所有未读数
  const handleClearAllUnRead = async () => {
    try {
      await readAllMessage()
    } catch (e) {
      console.log(e)
    }
  }

  // 检查是否显示发现页按钮
  const isShowDiscoverPage = async () => {
    const isIndependent = Storage.get(SystemConfigEnum.ENV_TYPE) === "independent"

    if (!isIndependent) return

    try {
      const result = await bizClient.friend.getDiscoveryList()

      if (result.length) {
        setIsDiscoverpage(true)
        conversationModule.dispatch(setDiscoverPageList(result))

        return
      }
    } catch (e) {
      console.log(e)
    }
    setIsDiscoverpage(false)
  }

  // 右键菜单 DOM
  const contextMenuDom = useMemo(() => {
    return (
      <ContextMenu anchor={contextMenuAnchor} setAnchor={(value) => setContextMenuAnchor(value)}>
        <Grid container flexDirection="column" p={6} gap={6}>
          <ContextMenuItem onClick={handleClearAllUnRead}>{t("标记已读")}</ContextMenuItem>
        </Grid>
      </ContextMenu>
    )
  }, [contextMenuAnchor])

  // 是否为公共打包的应用

  if (isPlatformMobile) {
    if (mobileFooterWhitelist.includes(location.pathname)) {
      const bottomMenu = [
        {
          icon: <ConversationsIcon />,
          iconSelected: <ConversationsSelectedIcon />,
          name: t("菜单_消息"),
          path: "/conversation",
          type: "CONVERSATIONS",
        },
        {
          icon: <GroupingIcon />,
          iconSelected: <GroupingSelectedIcon />,
          name: t("菜单_分组"),
          path: "/grouping",
          type: "GROUPING",
        },
        {
          icon: <ContactsIcon />,
          iconSelected: <ContactsSelectedIcon />,
          name: t("菜单_分组"),
          path: "/contactBook",
          type: "CONTACTS",
        },
        {
          icon: <SettingsIcon />,
          iconSelected: <SettingsSelectedIcon />,
          name: t("菜单_设置"),
          path: "/settings",
          type: "SETTINGS",
        },
      ]

      return (
        <Grid
          id="layout-side-bar"
          container
          justifyContent="space-around"
          alignItems="center"
          display="flex"
          position="fixed"
          bottom={0}
          width="100%"
          height="50px"
          borderTop="1px solid #E6E6E6"
          zIndex={10}
          sx={{ background: "common.background" }}
        >
          {bottomMenu.map((menu) => {
            const { icon, name, type, path, iconSelected } = menu
            const isSelected = location.pathname === path
            const number = getNumber(type as PanelKey)

            return (
              <Grid
                key={type}
                className="panel-control-button"
                container
                flexDirection="column"
                alignItems="center"
                justifyContent="center"
                onClick={() => onClickBack(type as PanelKey)}
                onDoubleClick={type === "CONVERSATIONS" ? handleDoubleClick : undefined}
                onContextMenu={type === "CONVERSATIONS" ? handleContextMenuClick : undefined}
                sx={{ cursor: "pointer" }}
              >
                <NumericBadge
                  number={number}
                  sx={{
                    transform: "scale(0.5) translateX(100%) translateX(-22px) translateY(-50%) translateY(11px)",
                    transformOrigin: "top right",
                  }}
                >
                  {type === "SETTINGS" ? (
                    <SettingsIconDot
                      selected={isSelected}
                      isShowDot={applyUpdate?.versionNumber !== getFullAppVersion()}
                    />
                  ) : isSelected ? (
                    iconSelected
                  ) : (
                    icon
                  )}
                </NumericBadge>
                {name && (
                  <Box typography="entityCardContent" color="entityCard.foregroundContent" fontSize={10} mt={2}>
                    {name}
                  </Box>
                )}
              </Grid>
            )
          })}
          {/* 右键菜单 */}
          {contextMenuDom}
        </Grid>
      )
    }

    return null
  }

  return (
    <Grid id="layout-side-bar" container flexShrink={0} flexWrap="nowrap" flexDirection="column" width={64}>
      <CurrentUserAvatar />
      <Grid container flexDirection="column" flexWrap={"nowrap"} flexGrow={1} overflow={"hidden"}>
        <PanelControlButton
          onDoubleClick={handleDoubleClick}
          selected={isConversationPath}
          numericBadge={conversationsUnread || 0}
          onClick={() => onClickBack("CONVERSATIONS")}
          icon={<ConversationsIcon />}
          iconSelected={<ConversationsSelectedIcon />}
          name={t("菜单_消息")}
          bgcolored={true}
          onContextMenu={handleContextMenuClick}
        />
        <PanelControlButton
          selected={isGroupingPath}
          numericBadge={0}
          onClick={() => onClickBack("GROUPING")}
          icon={<GroupingIcon />}
          iconSelected={<GroupingSelectedIcon />}
          name={t("菜单_分组")}
          bgcolored={true}
        />
        <PanelControlButton
          selected={isContactBookPath}
          numericBadge={invitationsCount}
          onClick={() => onClickBack("CONTACTS")}
          icon={<ContactsIcon />}
          iconSelected={<ContactsSelectedIcon />}
          name={t("菜单_通讯录")}
          bgcolored={true}
        />

        {isDiscoverpage && (
          <PanelControlButton
            selected={isDiscoverPath}
            numericBadge={0}
            onClick={() => onClickBack("DISCOVER")}
            icon={<DiscoverIcon />}
            iconSelected={<DiscoverSelectedIcon />}
            name={t("菜单_发现")}
            bgcolored={true}
          />
        )}
        <PanelControlButton
          selected={false}
          numericBadge={0}
          onClick={toggleAddQuickAppModal}
          icon={<QuickAppAddIcon />}
          iconSelected={<QuickAppAddIcon />}
        />
        <QuickApplicationList />
        {/* <PanelControlButton
         selected={panelKey === "ACCOUNT"}
         numericBadge={0}
         colorMode="stroke"
         onClick={activatePanelItem("ACCOUNT")}
         icon={"账号安全"}
         iconSelected={"账号安全"}
         bgcolored={true}
         />
         <PanelControlButton
         selected={panelKey === "TRANSITION"}
         numericBadge={0}
         colorMode="stroke"
         onClick={activatePanelItem("TRANSITION")}
         icon={"翻译"}
         iconSelected={"翻译"}
         bgcolored={true}
         /> */}
      </Grid>
      {/* 右键菜单 */}
      {contextMenuDom}
      {/* 隐藏快应用 */}
      {/*  <PanelControlButton
       ref={quickApplicationButtonRef}
       selected={!!quickApplicationAnchor}
       numericBadge={0}
       onClick={onQuickApplicationClick}
       icon={<QuickApplicationIcon />}
       iconSelected={<QuickApplicationIcon />}
       colorMode="fill"
       />
       <QuickApplicationDialog anchor={quickApplicationAnchor} setAnchor={setQuickApplicationAnchor} />*/}
      {showAddQuickAppModal && <AddQuickApplicationConfirmationModal onCancel={toggleAddQuickAppModal} />}
      <PanelControlButton
        selected={isSettingsPath}
        numericBadge={0}
        onClick={() => onClickBack("SETTINGS")}
        icon={
          <SettingsIconDot
            selected={false}
            isShowDot={!!applyUpdate && applyUpdate.versionNumber !== getFullAppVersion()}
          />
        }
        iconSelected={
          <SettingsIconDot
            selected={true}
            isShowDot={!!applyUpdate && applyUpdate.versionNumber !== getFullAppVersion()}
          />
        }
        bgcolored={true}
      />
    </Grid>
  )
}

const SettingsIconDot = memo((props: { isShowDot: boolean; selected: boolean }) => {
  const { isShowDot, selected } = props

  return (
    <div style={{ position: "relative", display: "inline-flex" }}>
      {isShowDot && (
        <div
          style={{
            position: "absolute",
            height: 8,
            width: 8,
            background: "#FF3B30",
            borderRadius: "50%",
            right: 0,
            outline: "2px solid #fff",
          }}
        />
      )}
      {selected ? <SettingsSelectedIcon /> : <SettingsIcon />}
    </div>
  )
})
