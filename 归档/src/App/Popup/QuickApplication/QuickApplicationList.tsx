import { t } from "i18next"
import React, { useCallback, useEffect, useRef, useState } from "react"

import DefaultIcon from "~/App/Popup/assets/icon-default.svg"
import { ContextMenu, ContextMenuItem } from "~/components"
import { RawQuickApplication } from "~/entities"
import { useFetchQuickApplications, useFlashToast, useQuickApplications } from "~/hooks"
import { openQuickApplication } from "~/StateManager/Popup/processor"
import { quickApplicationsSlice, useAppDispatch } from "~/store"
import { Box, Grid, Image, PopupAnchor } from "~/system"
import { deletedQuickApplication } from "~/thunks"
import { getCacheImgByUrl } from "~/utils/fileCache"

export function QuickApplicationList() {
  const quickApplications = useQuickApplications()
  const fetchQuickApplications = useFetchQuickApplications()

  useEffect(() => {
    fetchQuickApplications()
  }, [])

  return (
    <Grid
      container
      direction="column"
      flexWrap={"nowrap"}
      flexGrow={1}
      sx={{
        width: "100%",
        alignItems: "center",
        overflowY: "auto",
        borderTop: "1px solid #E6E6E6",
        borderBottom: "1px solid #E6E6E6",
        "&::-webkit-scrollbar": { width: 4 },
        "&::-webkit-scrollbar-thumb": { background: "rgba(0, 0, 0, 0)", boxShadow: "none" },
        "&:hover": {
          "::-webkit-scrollbar-thumb": { background: "rgba(0, 0, 0, 0.35)" },
        },
      }}
    >
      {quickApplications?.map((item) => {
        return <ApplicationItem key={item.id} appItem={item} />
      })}
    </Grid>
  )
}

type IAppItemProps = {
  appItem: RawQuickApplication
}

function ApplicationItem(props: IAppItemProps) {
  const { appItem } = props
  const { url, avatar, name, id, isOpenPassword } = appItem
  const dispatch = useAppDispatch()
  const flashToast = useFlashToast()

  const [actionAppItemAnchor, setActionAppItemAnchor] = useState<PopupAnchor>()

  const [imageError, setImageError] = useState<boolean>(false)

  const [avatarUrl, setAvatarUrl] = useState<string>()
  const loadingRef = useRef(false)

  useEffect(() => {
    if (avatar) {
      fetchAppAvatar(avatar)
    }
  }, [avatar])

  const onImageError = useCallback(() => setImageError(true), [])

  // 打开菜单
  function onContextMenu(event: React.MouseEvent) {
    const { pageX: anchorX, pageY: anchorY } = event
    const anchor = { anchorX, anchorY }
    requestAnimationFrame(() => {
      setActionAppItemAnchor(anchor)
    })
  }

  // 打开
  function onClick(event: React.MouseEvent) {
    event.stopPropagation()
    setActionAppItemAnchor(undefined)

    if (appItem.isOpenPassword) {
      dispatch(quickApplicationsSlice.actions.setAccessPasswordConfirmationModal({ id }))
    } else {
      openQuickApplication({
        url: url.startsWith("http://") || url.startsWith("https://") ? url : `http://${url}`,
        isShow: true,
        sourceType: "SideBar",
      })
    }
  }

  // 删除
  async function deleteApplication(event: React.MouseEvent) {
    // event.stopPropagation()
    const result: any = await dispatch(deletedQuickApplication(id))

    if (result.payload.isDeletedSuccess) {
      flashToast(t("删除成功"))

      return
    }

    flashToast(t("删除失败"))
  }

  // 编辑
  async function editApplication(event: React.MouseEvent) {
    // event.stopPropagation()

    isOpenPassword
      ? dispatch(quickApplicationsSlice.actions.setAccessPasswordConfirmationModal({ id, isManagerial: true }))
      : dispatch(quickApplicationsSlice.actions.setEditQuickApplicationConfirmationModal({ id }))
  }

  // 查询 app 头像
  async function fetchAppAvatar(_url: string) {
    if (loadingRef.current) {
      return
    }

    // 标记开始加载并记录当前消息
    loadingRef.current = true
    try {
      const url = await getCacheImgByUrl(_url)

      if (url) {
        setAvatarUrl(url)
      }
    } catch (e) {
      console.log("解析头像失败", _url)
    }
  }

  return (
    <>
      <Box
        title={name}
        key={appItem.id}
        component={"div"}
        onContextMenu={onContextMenu}
        onClick={onClick}
        sx={{
          my: 6,
          width: 28,
          height: 28,
          flexShrink: 0,
          cursor: "pointer",
        }}
      >
        <Image
          width="100%"
          height="100%"
          onError={onImageError}
          src={appItem.avatar && !imageError ? avatarUrl : DefaultIcon}
          sx={{
            borderRadius: "50%",
          }}
        />
      </Box>
      <ContextMenu setAnchor={setActionAppItemAnchor} anchor={actionAppItemAnchor}>
        <Grid container flexDirection="column" p={10} gap={6}>
          <ContextMenuItem onClick={editApplication}>{t("编辑")}</ContextMenuItem>
          <ContextMenuItem onClick={deleteApplication}>{t("删除")}</ContextMenuItem>
        </Grid>
      </ContextMenu>
    </>
  )
}
