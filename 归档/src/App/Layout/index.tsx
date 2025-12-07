import { Outlet } from "react-router"

import { Grid } from "~/system"
import { useTheme } from "~/theme"
import { inElectron } from "~/utils"

import { SideBar } from "../SideBar"
import { TopBar } from "../TopBar"

const Layout = () => {
  const { theme } = useTheme()
  const background = theme.palette.appBackground

  return (
    <Grid
      container
      flexDirection="column"
      flexWrap="nowrap"
      width="100%"
      overflow="hidden"
      position="relative"
      sx={{
        background,
        "& #layout-panel": {
          bgcolor: "common.background",
        },
        "& #layout-view": {
          bgcolor: "common.background",
        },
        "& ::-webkit-scrollbar": {
          width: 10,
        },
        "& ::-webkit-scrollbar-thumb": {
          bgcolor: "scrollbar.backgroundThumb",
          borderRadius: 10,
        },
      }}
    >
      {/* 顶端栏 */}
      <Grid
        id="layout-top-bar"
        container
        height={44}
        p={8}
        data-webkit-app-region-drag={true}
        sx={
          inElectron
            ? {
                marginLeft:
                  "calc(var(--traffic-light-padding) * 2 + var(--traffic-light-gap) * 2 + var(--traffic-light-size) * 3)",
              }
            : undefined
        }
      >
        <TopBar />
      </Grid>
      <Grid container flexGrow={1} height="calc(100dvh - 44px)" flexWrap="nowrap">
        {/* 侧边栏 */}

        <SideBar />

        {/* 内容区域 */}
        <Outlet />
      </Grid>
    </Grid>
  )
}

export default Layout
