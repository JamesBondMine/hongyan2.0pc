import { Outlet, useLocation } from "react-router"

import { ContactsPanel } from "~/App/Panel/ContactsPanel"
import { ViewKey } from "~/entities"
import { useSetting } from "~/hooks"
import { useAppSelector } from "~/store"
import { Grid, styled } from "~/system"

const showBorderViewKeys = new Set<ViewKey | undefined>([
  "FRIEND_REQUESTS",
  "FRIENDS",
  "BLOCKLIST",
  "GROUPS",
  "SETTINGS",
])

export const ContactBookLayout = () => {
  const viewKey = useSetting("viewKey")
  const { isPlatformMobile } = useAppSelector((state) => state.app)
  const location = useLocation()
  const isContactsPanelPath = location.pathname === "/contactBook"
  const showBorder = showBorderViewKeys.has(viewKey)

  if (isPlatformMobile) {
    return (
      <>
        {isContactsPanelPath ? (
          <MobilePanel id="layout-panel">
            <ContactsPanel />
          </MobilePanel>
        ) : (
          <MobileView id="layout-view">
            <Outlet />
          </MobileView>
        )}
      </>
    )
  }

  return (
    <Grid container flexGrow={1} flexWrap="nowrap" overflow="hidden" sx={{ borderTopLeftRadius: 10 }}>
      <Grid
        id="layout-panel"
        container
        flexShrink={0}
        flexWrap="nowrap"
        flexDirection="column"
        width={250}
        sx={{ overflowY: "auto" }}
      >
        <ContactsPanel />
      </Grid>

      <Grid
        id="layout-view"
        container
        flexDirection="column"
        flexWrap="nowrap"
        flexGrow={1}
        borderLeft={showBorder ? 1 : undefined}
        borderColor="viewDivider.border"
        overflow="hidden"
        sx={{ overflowY: showBorder ? "auto" : "none" }}
      >
        <Outlet />
      </Grid>
    </Grid>
  )
}

const MobilePanel = styled(Grid)(() => ({
  width: "100%",
}))

const MobileView = styled(Grid)(() => ({
  width: "100%",
  height: "100%",
  display: "flex",
  flexDirection: "column",
}))
