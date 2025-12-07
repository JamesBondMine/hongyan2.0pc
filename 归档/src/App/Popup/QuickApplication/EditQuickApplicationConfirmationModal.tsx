import { useBoolean } from "ahooks"
import React, { useCallback, useEffect, useState } from "react"
import { useTranslation } from "react-i18next"

import { ConfirmationModal, Switch } from "~/components"
import { useGetEditQuickApplicationConfirmationModal, useQuickApplicationDetail } from "~/hooks"
import { quickApplicationsSlice, useAppDispatch } from "~/store"
import { Grid } from "~/system"
import { updateQuickApplication } from "~/thunks"
import { getCacheImgByUrl } from "~/utils/fileCache"

import { AvatarSetting } from "./AvatarSetting"
import { InputWithPlaceholder } from "./InputWithPlaceholder"

type DetailData = {
  name: string
  url: string
  password: string
  avatar: string
}

const detailDataInit = {
  name: "",
  url: "",
  password: "",
  avatar: "",
}

/**
 * 编辑快速应用确认弹窗组件
 *
 * @returns {JSX.Element} 编辑快速应用确认弹窗组件的 JSX 元素
 */
const EditQuickApplicationConfirmationModal = () => {
  const editQuickApplicationConfirmationModalId = useGetEditQuickApplicationConfirmationModal()

  if (!editQuickApplicationConfirmationModalId) return null

  return (
    <EditConfirmationModal
      quickAppId={String(editQuickApplicationConfirmationModalId.id)}
      quickAppPassword={editQuickApplicationConfirmationModalId.password}
    />
  )
}

export default EditQuickApplicationConfirmationModal

function EditConfirmationModal(props: { quickAppId: string; quickAppPassword?: string }) {
  const { quickAppId, quickAppPassword } = props

  /**
   * 当前语言包的翻译函数
   *
   * @type {import("react-i18next").TFunction}
   */
  const { t } = useTranslation()

  /**
   * 旧密码状态和设置函数
   *
   * @type {[string, React.Dispatch<React.SetStateAction<string>>]}
   */
  const [oldPassword, setOldPassword] = useState<string>("")

  const [avatarUrl, setAvatarUrl] = useState<string>()

  /**
   * 应用详情数据状态和设置函数
   *
   * @type {[DetailData, React.Dispatch<React.SetStateAction<DetailData>>]}
   */
  const [detailData, setDetailData] = useState<DetailData>(detailDataInit)

  const quickApplicationDetail = useQuickApplicationDetail()

  /**
   * 应用名称输入框变化事件处理函数
   *
   * @param {React.ChangeEvent<HTMLInputElement>} event - 输入框变化事件
   */
  const onApplicationName = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setDetailData({ ...detailData, name: event.currentTarget.value })
    },
    [detailData],
  )

  /**
   * 应用密码输入框变化事件处理函数
   *
   * @param {React.ChangeEvent<HTMLInputElement>} event - 输入框变化事件
   */
  const onApplicationPassword = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setDetailData({ ...detailData, password: event.currentTarget.value })
    },
    [detailData],
  )

  /**
   * 应用链接输入框变化事件处理函数
   *
   * @param {React.ChangeEvent<HTMLInputElement>} event - 输入框变化事件
   */
  const onApplicationUrl = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      setDetailData({ ...detailData, url: event.currentTarget.value })
    },
    [detailData],
  )

  /**
   * 取消编辑快速应用
   *
   * @returns {void}
   */
  const dispatch = useAppDispatch()
  const onCancel = useCallback(() => {
    dispatch(quickApplicationsSlice.actions.setEditQuickApplicationConfirmationModal(undefined))
  }, [dispatch])

  /**
   * 处理文件选择变化
   *
   * @param {File} file - 选中的文件
   */
  const [selectedFile, setSelectedFile] = useState<File>()
  const onFileChange = useCallback((file: File) => {
    setSelectedFile(file)
  }, [])

  const [openPasswordChecked, { toggle: onCheckedOpenPassword, setTrue: onCheckedOpenPasswordTrue }] = useBoolean(false)

  useEffect(() => {
    const fetchData = async () => {
      const detail = await quickApplicationDetail(quickAppId, quickAppPassword ?? "")

      if (detail) {
        if (detail.avatar) {
          fetchAppAvatar(detail.avatar)
        }

        setDetailData(detail)
        setOldPassword(detail.password)
        detail.isOpenPassword && onCheckedOpenPasswordTrue()
      }
    }

    fetchData()
  }, [quickAppId, quickApplicationDetail])

  // 查询 app 头像
  async function fetchAppAvatar(_url: string) {
    try {
      const url = await getCacheImgByUrl(_url)

      if (url) {
        setAvatarUrl(url)
      }
    } catch (e) {
      console.log("解析头像失败", _url)
    }
  }

  /**
   * 确认编辑快速应用
   *
   * @returns {Promise<void>}
   */
  const onConfirm = useCallback(async () => {
    const { avatar, url, name, password } = detailData

    const result = await dispatch(
      updateQuickApplication({
        id: quickAppId,
        avatar: avatar,
        selectedFile,
        url,
        name,
        oldPassword,
        password: openPasswordChecked ? password : "",
        isOpenPassword: +openPasswordChecked,
      }),
    )

    if (result) {
      dispatch(quickApplicationsSlice.actions.setEditQuickApplicationConfirmationModal(undefined))
    }
  }, [detailData, dispatch, quickAppId, oldPassword, openPasswordChecked, selectedFile])

  return (
    <ConfirmationModal
      height={420}
      display="flex"
      title={t("编辑应用")}
      confirmText={t("保存")}
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      <Grid container flexDirection="column" gap={12}>
        <Grid container justifyContent="space-between" alignItems="center">
          <AvatarSetting onSettingAvatar={onFileChange} avatarUrl={avatarUrl} />
          <Grid>{t("不设置头像自动生成")}</Grid>
        </Grid>
        <Grid container flexDirection="column" gap={12}>
          <InputWithPlaceholder
            value={detailData.name}
            onChange={onApplicationName}
            placeholder={t("请输入应用名称")}
          />
          <InputWithPlaceholder value={detailData.url} onChange={onApplicationUrl} placeholder={t("请输入链接")} />
        </Grid>

        <Grid container flexDirection="column" gap={9}>
          <Grid container gap={9}>
            <Grid>{t("开启密码")}</Grid>
            <Switch onChange={onCheckedOpenPassword} checked={openPasswordChecked} />
          </Grid>
          {openPasswordChecked && (
            <InputWithPlaceholder
              value={detailData.password}
              onChange={onApplicationPassword}
              placeholder={t("请输入密码")}
            />
          )}
        </Grid>
      </Grid>
    </ConfirmationModal>
  )
}
