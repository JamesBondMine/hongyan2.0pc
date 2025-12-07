import React, { useCallback, useState } from "react"
import { useTranslation } from "react-i18next"

import { RawQuickApplication } from "~/entities"
import { useFlashToast } from "~/hooks"
import { quickApplicationsSlice, useAppDispatch } from "~/store"
import { Grid, Image } from "~/system"
import { deletedQuickApplication } from "~/thunks"
import { isHttp } from "~/utils"

import DefaultIcon from "../assets/icon-default.svg"
import { ReactComponent as DeletedQuickApplicationIcon } from "../assets/icon-deleted-quick-application.svg"

import { quickApplicationCreateChildWindow } from "./QuickApplicationDialog"

export type MemoedQuickApplicationCardProps = {
  data: RawQuickApplication
  isManagerial: boolean
}
const MemoedQuickApplicationCard: React.FC<MemoedQuickApplicationCardProps> = ({ isManagerial, data }) => {
  const { url, avatar, name, id, isOpenPassword } = data
  const dispatch = useAppDispatch()
  const { t } = useTranslation()

  const onClick = useCallback(
    (event: React.MouseEvent<HTMLDivElement>) => {
      event.stopPropagation()

      if (isManagerial) {
        isOpenPassword
          ? dispatch(quickApplicationsSlice.actions.setAccessPasswordConfirmationModal({ id, isManagerial }))
          : dispatch(quickApplicationsSlice.actions.setEditQuickApplicationConfirmationModal({ id }))

        return
      }

      if (isOpenPassword) {
        dispatch(quickApplicationsSlice.actions.setAccessPasswordConfirmationModal({ id }))

        return
      }

      quickApplicationCreateChildWindow(url.startsWith("http://") || url.startsWith("https://") ? url : `http://${url}`)
    },
    [dispatch, id, isManagerial, isOpenPassword, url],
  )

  const flashToast = useFlashToast()
  const onDeleted = useCallback(
    async (event: React.MouseEvent<HTMLDivElement>) => {
      event.stopPropagation()

      const result: any = await dispatch(deletedQuickApplication(id))

      if (result.payload.isDeletedSuccess) {
        flashToast(t("删除成功"))

        return
      }

      flashToast(t("删除失败"))
    },
    [id],
  )

  const [imageError, setImageError] = useState<boolean>(false)

  const onImageError = useCallback(() => setImageError(true), [])

  return (
    <>
      <Grid
        container
        flexDirection="column"
        alignItems="center"
        gap={6}
        onClick={onClick}
        sx={{
          cursor: "pointer",
        }}
      >
        <Grid width={40} height={40} position="relative">
          <Image
            width="100%"
            height="100%"
            onError={onImageError}
            src={avatar ? isHttp(avatar) : DefaultIcon}
            sx={{
              borderRadius: "50%",
            }}
          />
          {isManagerial && (
            <Grid
              width={14}
              height={14}
              position="absolute"
              borderRadius="50%"
              top={-2}
              left={-4}
              zIndex={10}
              onClick={onDeleted}
              sx={{
                cursor: "pointer",
              }}
            >
              <DeletedQuickApplicationIcon />
            </Grid>
          )}
        </Grid>
        <Grid color="quickApplicationDialog.foregroundItemText" typography="quickApplicationDialog.addText">
          {name}
        </Grid>
      </Grid>
    </>
  )
}

export default React.memo(MemoedQuickApplicationCard)
