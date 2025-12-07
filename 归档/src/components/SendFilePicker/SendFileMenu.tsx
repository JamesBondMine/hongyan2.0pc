import React, { useCallback } from "react"
import { useTranslation } from "react-i18next"

import { SendFileType } from "~/entities"
import { popupModule, updateSendFileTypePopup } from "~/StateManager"
import { Grid } from "~/system"
import { useCurrentRoleConfigById } from "~/websocket/hooks/useCurrentUserRoleConfig"

type SendFileMenuProps = {
  onMediaClick: () => void
}
/**
 * 发送文件|发送媒体
 * @param onMediaClick
 * @constructor
 */
export const SendFileMenu: React.FC<SendFileMenuProps> = ({ onMediaClick }) => {
  const { t } = useTranslation()
  const { roleConfig: upFile } = useCurrentRoleConfigById("upFile")
  const { roleConfig: upImageVideoFile } = useCurrentRoleConfigById("upImageVideoFile")

  const handleSendFile = useCallback(
    (fileType: SendFileType) => {
      return () => {
        popupModule.dispatch(updateSendFileTypePopup(fileType))
        onMediaClick()
      }
    },
    [onMediaClick],
  )

  return (
    <Grid
      container
      py={8}
      sx={{
        overflowX: "hidden",
        overflowY: "auto",
      }}
    >
      {upImageVideoFile && upImageVideoFile.configValue && (
        <Grid
          onClick={handleSendFile(SendFileType.MEDIA)}
          sx={{
            justifyContent: "center",
            display: "flex",
            width: "100%",
            height: 26,
            lineHeight: "26px",
            cursor: "pointer",
            boxSizing: "border-box",
            ":hover": {
              bgcolor: "common.backgroundSelected",
            },
          }}
        >
          {`${t("图片")}/${t("视频")}`}
        </Grid>
      )}
      {upFile && upFile.configValue && (
        <Grid
          onClick={handleSendFile(SendFileType.NORMAL_FILE)}
          sx={{
            justifyContent: "center",
            display: "flex",
            width: "100%",
            height: 26,
            lineHeight: "26px",
            cursor: "pointer",
            boxSizing: "border-box",
            ":hover": {
              bgcolor: "common.backgroundSelected",
            },
          }}
        >
          {t("本地文件")}
        </Grid>
      )}
    </Grid>
  )
}
