import { useSelector } from "react-redux"
import { useLocation } from "react-router"
import { Outlet } from "react-router-dom"

import type { RootState } from "~/store"
import { Box } from "~/system"

import { ConversationsPanel } from "../Panel/ConversationsPanel"

export default () => {
  const { isPlatformMobile } = useSelector((state: RootState) => state.app)
  const location = useLocation()

  // 会话聊天根路径为聊天空页面
  const isEmptyConversation = location.pathname === "/conversation"

  return (
    <>
      <Box
        width={isPlatformMobile && isEmptyConversation ? "100%" : 250}
        height="100%"
        display={!isPlatformMobile || isEmptyConversation ? "block" : "none"}
        sx={{ backgroundColor: "common.background", flexShrink: 0, borderTopLeftRadius: isPlatformMobile ? 0 : 10 }}
      >
        <ConversationsPanel />
      </Box>
      {(!isPlatformMobile || !isEmptyConversation) && (
        <Box
          id="layout-view"
          overflow={"hidden"}
          width="100%"
          height="100%"
          sx={{ backgroundColor: "common.background" }}
        >
          <Outlet />
        </Box>
      )}
    </>
  )
}
