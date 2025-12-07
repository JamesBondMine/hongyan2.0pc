import React, { useCallback, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { Avatar, Input } from "~/components"
import { Grid } from "~/system"

import { ReactComponent as SettingAvatartIcon } from "../assets/icon-setting-avatar.svg"

export type AvatarSettingProps = {
  onSettingAvatar: (file: File) => void
  avatarUrl?: string
}

export const AvatarSetting: React.FC<AvatarSettingProps> = ({ onSettingAvatar, avatarUrl }) => {
  const { t } = useTranslation()

  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [selectedFile, setSelectedFile] = useState<string>("")

  const handleSelectFile = useCallback(() => {
    fileInputRef.current && fileInputRef.current.click()
  }, [])

  const handleFileChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const files = event.target.files

      if (files && files.length > 0) {
        const imageUrl = URL.createObjectURL(files[0])
        setSelectedFile(imageUrl)

        onSettingAvatar(files[0])
      }
    },
    [onSettingAvatar],
  )

  return (
    <Grid container gap={9} alignItems="center">
      <Grid justifyContent="center" alignItems="center" onClick={handleSelectFile}>
        {selectedFile || avatarUrl ? (
          <Avatar width={32} height={32} borderRadius="50%" src={selectedFile || avatarUrl} />
        ) : (
          <Grid
            container
            width={32}
            height={32}
            borderRadius="50%"
            justifyContent="center"
            alignItems="center"
            bgcolor="#F5F6F9"
            sx={{
              cursor: "pointer",
            }}
          >
            <SettingAvatartIcon />
          </Grid>
        )}
        <Input
          sx={{ display: "none" }}
          slotProps={{ input: { ref: fileInputRef, accept: "image/*", multiple: false } }}
          type="file"
          value=""
          onChange={handleFileChange}
        />
      </Grid>

      <div>{t("设置头像")}</div>
    </Grid>
  )
}
