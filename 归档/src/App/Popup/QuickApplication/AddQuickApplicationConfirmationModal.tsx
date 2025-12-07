import { useBoolean } from "ahooks"
import { useCallback, useState } from "react"
import { useTranslation } from "react-i18next"

import { ConfirmationModal, Switch } from "~/components"
import { useCreateApplication } from "~/hooks"
import { Grid } from "~/system"

import { AvatarSetting } from "./AvatarSetting"
import { InputWithPlaceholder } from "./InputWithPlaceholder"

export type TAddQuickApplicationConfirmationModalProps = {
  onCancel(): void
}
export const AddQuickApplicationConfirmationModal: React.FC<TAddQuickApplicationConfirmationModalProps> = ({
  onCancel,
}) => {
  const { t } = useTranslation()

  const [openPasswordChecked, { toggle: onCheckedOpenPassword }] = useBoolean(false)

  const [applicationName, setApplicationName] = useState<string>("")
  const [applicationUrl, setApplicationUrl] = useState<string>("")
  const [applicationPassword, setApplicationPassword] = useState<string>("")

  const onApplicationName = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setApplicationName(event.currentTarget.value)
  }, [])
  const onApplicationPassword = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setApplicationPassword(event.currentTarget.value)
  }, [])
  const onApplicationUrl = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setApplicationUrl(event.currentTarget.value)
  }, [])

  const [selectedFile, setSelectedFile] = useState<File>()
  const [confirmLoading, setConfirmLoading] = useState(false)
  // 处理文件选择变化
  const onFileChange = (file: File) => {
    setSelectedFile(file)
  }

  const createApplication = useCreateApplication()
  const onConfirm = useCallback(async () => {
    if (confirmLoading) return

    try {
      setConfirmLoading(true)
      const url =
        applicationUrl.startsWith("http://") || applicationUrl.startsWith("https://")
          ? applicationUrl
          : `http://${applicationUrl}`
      const createApplicationResponse = await createApplication({
        avatar: selectedFile,
        name: applicationName,
        url,
        password: applicationPassword,
        isOpenPassword: openPasswordChecked ? "1" : "0",
      })
      createApplicationResponse && onCancel()
    } catch (e) {
      console.log("=>(AddQuickApplicationConfirmationModal.tsx:73) e", e)
    } finally {
      setConfirmLoading(false)
    }
  }, [
    applicationName,
    applicationPassword,
    applicationUrl,
    createApplication,
    onCancel,
    openPasswordChecked,
    selectedFile,
    confirmLoading,
  ])

  return (
    <ConfirmationModal
      height={openPasswordChecked ? 420 : 390}
      display="flex"
      title={t("新增应用")}
      confirmText={t("保存")}
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      <Grid container flexDirection="column" gap={12}>
        <Grid container justifyContent="space-between" alignItems="center">
          <AvatarSetting onSettingAvatar={onFileChange} />
          <Grid>{t("不设置头像自动生成")}</Grid>
        </Grid>
        <Grid container flexDirection="column" gap={12}>
          <InputWithPlaceholder
            value={applicationName}
            onChange={onApplicationName}
            placeholder={t("请输入应用名称")}
          />
          <InputWithPlaceholder value={applicationUrl} onChange={onApplicationUrl} placeholder={t("请输入链接")} />
        </Grid>
        <Grid container flexDirection="column" gap={9}>
          <Grid container gap={9}>
            <Grid>{t("开启密码")}</Grid>
            <Switch onChange={onCheckedOpenPassword} checked={openPasswordChecked} />
          </Grid>
          {openPasswordChecked && (
            <InputWithPlaceholder
              value={applicationPassword}
              onChange={onApplicationPassword}
              placeholder={t("请输入密码")}
            />
          )}
        </Grid>
      </Grid>
    </ConfirmationModal>
  )
}
