import { useToggle } from "ahooks"
import React from "react"
import { useTranslation } from "react-i18next"

import { ReactComponent as ExpandIcon } from "~/App/View/assets/icon-expand.svg"
import { IconButton, MenuItem, Switch } from "~/components"
import { Conversation } from "~/entities"
import { Grid } from "~/system"
import { useCurrentRoleConfigById } from "~/websocket/hooks/useCurrentUserRoleConfig"

import { ChatHistorySideBar } from "./ChatHistorySideBar"

export const MessageOperationsGroup: React.FC<{
  doNotDisturbed: boolean
  doNotDisturbRunLoading: boolean
  stickToToped: boolean
  stickToTopRunLoading: boolean
  currentConversation: Conversation
  isShowFilterUser?: boolean
  onDoNotDisturbChange: React.ChangeEventHandler
  onStickToTopChange: React.ChangeEventHandler
  onClearMessage: () => void
}> = ({
  doNotDisturbRunLoading,
  doNotDisturbed,
  stickToTopRunLoading,
  stickToToped,
  currentConversation,
  isShowFilterUser = true,
  onDoNotDisturbChange,
  onStickToTopChange,
  onClearMessage,
}) => {
  const { t } = useTranslation()
  const { roleConfig: deleteMessage } = useCurrentRoleConfigById("deleteMessage")
  const deleteMessageShow = Boolean(deleteMessage?.configValue)
  // 聊天记录搜索展示
  const [showSearchChatHistory, { setLeft: closeSearchChatHistory, setRight: openSearchChatHistory }] = useToggle(false)

  return (
    <>
      <MenuItem>
        <IconButton
          iconNode={<ExpandIcon />}
          onClick={openSearchChatHistory}
          reverse={true}
          sx={{ cursor: "pointer", justifyContent: "space-between", padding: 0 }}
        >
          {t("查看聊天记录")}
        </IconButton>
      </MenuItem>
      <MenuItem>
        <Grid container justifyContent="space-between" alignItems="center">
          <Grid fontSize={14} color="common.foreground">
            {t("消息免打扰")}
          </Grid>
          <Switch onChange={onDoNotDisturbChange} checked={doNotDisturbed} disabled={doNotDisturbRunLoading} />
        </Grid>
      </MenuItem>
      <MenuItem>
        <Grid container justifyContent="space-between" alignItems="center">
          <Grid fontSize={14} color="common.foreground">
            {t("消息置顶")}
          </Grid>
          <Switch onChange={onStickToTopChange} checked={stickToToped} disabled={stickToTopRunLoading} />
        </Grid>
      </MenuItem>
      {deleteMessageShow && (
        <MenuItem>
          <Grid container justifyContent="space-between" alignItems="center">
            <Grid fontSize={14} color="common.foreground" onClick={onClearMessage}>
              {t("清空聊天记录")}
            </Grid>
          </Grid>
        </MenuItem>
      )}
      {/* 搜索聊天记录 */}
      {showSearchChatHistory && currentConversation && (
        <ChatHistorySideBar
          currentConversation={currentConversation}
          onClickBack={(event) => {
            event?.stopPropagation()
            closeSearchChatHistory()
          }}
          isShowFilterUser={isShowFilterUser}
        />
      )}
    </>
  )
}
