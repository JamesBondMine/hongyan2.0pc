import { useToggle } from "ahooks"
import { useCallback, useEffect } from "react"
import { useTranslation } from "react-i18next"
import { VirtuosoGrid } from "react-virtuoso"

import { IPhoneUserAgent } from "~/constant"
import { useFetchQuickApplications, useQuickApplications } from "~/hooks"
import { session } from "~/session"
import { Grid, Popup, PopupAnchor, Strong } from "~/system"
import { useTheme } from "~/theme"
import { generateOverflow } from "~/utils"
import { isElectronEnvironment } from "~/utils/electron"

import { ReactComponent as AddIcon } from "../assets/icon-add.svg"

import { AddQuickApplicationConfirmationModal } from "./AddQuickApplicationConfirmationModal"
import MemoedQuickApplicationCard from "./MemoedQuickApplicationCard"

export const quickApplicationCreateChildWindow = (url: string) =>
  isElectronEnvironment &&
  window.__ELECTRON_CONTEXT_BRIDGE__ &&
  window.__ELECTRON_CONTEXT_BRIDGE__.createChildWindow({
    url: url,
    width: 375,
    height: 812,
    userAgent: IPhoneUserAgent,
  })

export type QuickApplicationDialogProps = {
  // 锚定点
  anchor?: PopupAnchor
  // 设置锚定点的函数（仅取消设置）
  setAnchor(value: undefined): void
} & Omit<React.ComponentProps<typeof Popup>, keyof PopupAnchor | "children">

export const QuickApplicationDialog: React.FC<QuickApplicationDialogProps> = ({ anchor, setAnchor, ...popupProps }) => {
  const { t } = useTranslation()
  const { theme } = useTheme()

  const onClickAway = useCallback(() => setAnchor(undefined), [setAnchor])

  const [
    showAddQuickApplicationConfirmationModal,
    { setLeft: closeAddQuickApplicationConfirmationModal, setRight: openAddQuickApplicationConfirmationModal },
  ] = useToggle(false)

  const [isManagerial, { toggle: checkedManagerial }] = useToggle(false)

  const quickApplications = useQuickApplications()
  const quickApplicationItem = useCallback(
    (index: number) => {
      if (quickApplications[index].id === session.userId) {
        return (
          <Grid
            container
            flexDirection="column"
            alignItems="center"
            gap={6}
            sx={{
              cursor: "pointer",
            }}
            onClick={openAddQuickApplicationConfirmationModal}
          >
            <Grid
              container
              justifyContent="center"
              alignItems="center"
              width={40}
              height={40}
              borderRadius="50%"
              bgcolor="quickApplicationDialog.addBackground"
            >
              <AddIcon />
            </Grid>
            <Grid
              typography="quickApplicationDialog.addText"
              textAlign="center"
              color="quickApplicationDialog.foregroundItemText"
            >
              <Strong>{t("添加")}</Strong>
            </Grid>
          </Grid>
        )
      }

      return (
        <MemoedQuickApplicationCard
          key={quickApplications[index].id}
          isManagerial={isManagerial}
          data={quickApplications[index]}
        />
      )
    },
    [isManagerial, openAddQuickApplicationConfirmationModal, quickApplications, t],
  )

  const fetchQuickApplications = useFetchQuickApplications()
  useEffect(() => {
    anchor && fetchQuickApplications()
  }, [anchor, fetchQuickApplications])

  if (!anchor) {
    return null
  }

  return (
    <>
      <Popup
        display="flex"
        flexDirection="column"
        flexWrap="nowrap"
        width={370}
        height={460}
        p={20}
        boxSizing="border-box"
        borderRadius={10}
        bgcolor="quickApplicationDialog.background"
        anchorX={anchor.anchorX || 0}
        anchorY={anchor.anchorY || 0}
        offsetY={50}
        placementX="RIGHT"
        placementY="TOP"
        style={{ display: anchor ? undefined : "none" }} // 仅隐藏以防止 unmount 导致的重新渲染影响性能
        onClickAway={onClickAway}
        gap={20}
        sx={{
          boxShadow: theme.palette.quickApplicationDialog.boxShadow,
          ".virtuoso-grid-list": {
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(40px, 1fr))",
            gap: 24,
          },
        }}
        {...popupProps}
      >
        <Grid container width="100%" justifyContent="space-between">
          <Grid typography="quickApplicationDialog.title" color="quickApplicationDialog.foregroundTitle">
            <Strong>{t("我的应用")}</Strong>
          </Grid>
          <Grid
            typography="quickApplicationDialog.subtitle"
            color="quickApplicationDialog.foregroundSubTitle"
            sx={{
              cursor: "pointer",
            }}
            onClick={checkedManagerial}
          >
            {t("管理")}
          </Grid>
        </Grid>

        <VirtuosoGrid
          style={(generateOverflow(anchor), { display: "flex" })}
          data={quickApplications}
          itemContent={quickApplicationItem}
        />
      </Popup>
      {showAddQuickApplicationConfirmationModal && (
        <AddQuickApplicationConfirmationModal onCancel={closeAddQuickApplicationConfirmationModal} />
      )}
    </>
  )
}
