import { useRequest } from "ahooks"
import { useState } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router"

import NewFormInput from "~/components/NewFormInput"
import { useFlashToast, useIsMobileSize, useSwitchConversation } from "~/hooks"
import { login } from "~/services"
import { EUsernameType } from "~/services/api"
import { session } from "~/session"
import { deletedDB, resizeElectronMinWindow } from "~/utils"
import { isShowErrorMessage } from "~/utils/service"

import { ConfirmationModal } from "../../components"

type DeletedAccountModalProps = {
  onClose: () => void
}

/**
 * 删除账号确认弹框节点
 */
export const DeletedAccountModal: React.FC<DeletedAccountModalProps> = ({ onClose }) => {
  const { t } = useTranslation()
  const isMobile = useIsMobileSize()
  const navigate = useNavigate()
  const flashToast = useFlashToast()
  const switchConversation = useSwitchConversation()
  const [verifyPassword, setVerifyPassword] = useState("")

  const { run: deletedAccount } = useRequest(login.accountClose, {
    manual: true,
    onSuccess: () => {
      deletedDB(session.userId)
      switchConversation(undefined)
      session.signOut()

      resizeElectronMinWindow()
      navigate("/login")
    },
    onError: (error: any) => {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }
    },
  })

  // 关闭弹框
  const handleCloseModal = () => {
    setVerifyPassword("")
    onClose()
  }

  // 点击删除账号
  const handleDeletedAccount = () => {
    deletedAccount({
      loginType: EUsernameType.ACCOUNT,
      loginInfo: session.username,
      password: verifyPassword,
    })
  }

  return (
    <ConfirmationModal
      width={isMobile ? 280 : 320}
      confirmButtonColor="ERROR"
      title={t("删除账号验证密码")}
      confirmText={t("删除账号")}
      onCancel={handleCloseModal}
      onConfirm={handleDeletedAccount}
      leftButtonProps={{ style: { minWidth: "116px" } }}
      rightButtonProps={{ style: { minWidth: "116px" } }}
    >
      <NewFormInput
        value={verifyPassword}
        onChange={(val) => setVerifyPassword(val)}
        placeholder={t("删除账号验证密码占位符")}
      />
    </ConfirmationModal>
  )
}
