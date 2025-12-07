import { useSelector } from "react-redux"
import { useLocation } from "react-router"
import { Outlet } from "react-router-dom"

import { FriendGroups } from "~/App/Panel/friendGroups"
import type { RootState } from "~/store"
import { Box } from "~/system"

export default () => {
  const { isPlatformMobile } = useSelector((state: RootState) => state.app)
  const location = useLocation()

  // 会话聊天根路径为聊天空页面
  const isEmptyGrouping = location.pathname === "/grouping"

  // id=layout-view  toast 显示区域
  return (
    <>
      <Box
        id={isPlatformMobile && isEmptyGrouping ? "layout-view" : "layout-panel"}
        width={isPlatformMobile && isEmptyGrouping ? "100%" : 250}
        height="100%"
        display={!isPlatformMobile || isEmptyGrouping ? "block" : "none"}
        sx={{ backgroundColor: "common.background", flexShrink: 0, borderTopLeftRadius: isPlatformMobile ? 0 : 10 }}
      >
        <FriendGroups />
      </Box>
      {(!isPlatformMobile || !isEmptyGrouping) && (
        <Box id="layout-view" width="100%" height="100%" sx={{ backgroundColor: "common.background" }}>
          <Outlet />
        </Box>
      )}
    </>
  )
}
