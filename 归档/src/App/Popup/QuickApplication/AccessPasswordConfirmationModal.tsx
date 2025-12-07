import { useKeyPress } from "ahooks"
import { useCallback, useEffect, useState } from "react"
import { useTranslation } from "react-i18next"

import { ConfirmationModal } from "~/components"
import { useGetAccessPasswordConfirmationModal, useQuickApplicationDetail } from "~/hooks"
import { openQuickApplication } from "~/StateManager/Popup/processor"
import { quickApplicationsSlice, useAppDispatch } from "~/store"

import { InputWithPlaceholder } from "./InputWithPlaceholder"

export const AccessPasswordConfirmationModal = () => {
  const { t } = useTranslation()

  const [accessPassword, setAccessPassword] = useState<string>("")

  const accessPasswordConfirmationModalId = useGetAccessPasswordConfirmationModal()

  const dispatch = useAppDispatch()
  const onCancel = useCallback(
    () => dispatch(quickApplicationsSlice.actions.setAccessPasswordConfirmationModal(undefined)),
    [dispatch],
  )

  const onAccessPassword = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    setAccessPassword(event.currentTarget.value)
  }, [])

  useEffect(() => {
    return () => {
      setAccessPassword("")
    }
  }, [accessPasswordConfirmationModalId])

  const quickApplicationDetail = useQuickApplicationDetail()
  const onConfirm = useCallback(async () => {
    if (!accessPasswordConfirmationModalId) return

    const result = await quickApplicationDetail(accessPasswordConfirmationModalId.id, accessPassword)

    if (result) {
      onCancel()

      if (accessPasswordConfirmationModalId.isManagerial) {
        dispatch(
          quickApplicationsSlice.actions.setEditQuickApplicationConfirmationModal({
            id: accessPasswordConfirmationModalId.id,
            password: accessPassword,
          }),
        )

        return
      }

      openQuickApplication({
        url: result.url,
        isShow: true,
        sourceType: "SideBar",
      })
    }
  }, [accessPassword, accessPasswordConfirmationModalId, dispatch, onCancel, quickApplicationDetail])

  useKeyPress("ENTER", () => {
    onConfirm()
  })

  if (!accessPasswordConfirmationModalId) return null

  return (
    <ConfirmationModal width={295} height={188} title={t("访问密码")} onConfirm={onConfirm} onCancel={onCancel}>
      <InputWithPlaceholder value={accessPassword} onChange={onAccessPassword} placeholder={t("请输入访问密码")} />
    </ConfirmationModal>
  )
}
