import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"

import { ConfirmationModal } from "~/App/Settings/components"
import NewFormInput from "~/components/NewFormInput"
import { showToast } from "~/components/UncappedToast"
import { useIsMobileSize } from "~/hooks"
import { closeDeviceSecurityCode, saveDeviceSecurityCode, updateDeviceSecurityCode } from "~/services/java/users"
import { Box, Grid } from "~/system"

type DeviceSecurityCodeSetModalProps = {
  isUpdate?: boolean
  onClose: () => void
}

// 校验安全码
export function isValidSecurityCode(code: string) {
  const securityCodeRegex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{6}$/

  return securityCodeRegex.test(code)
}

// 校验安全码
export function handleVerifySecurityCode({
  code,
  message,
  verifyRes,
  callback,
}: {
  code: string
  message: string
  verifyRes: boolean
  callback: React.Dispatch<React.SetStateAction<string>>
}) {
  if (!code) {
    callback("")

    return false
  }

  if (!verifyRes) {
    callback(message)

    return false
  } else {
    callback("")

    return true
  }
}

/**
 * 设备安全码设置弹框节点
 */
export const DeviceSecurityCodeSetModal: React.FC<DeviceSecurityCodeSetModalProps> = ({
  isUpdate = false,
  onClose,
}) => {
  const { t } = useTranslation()
  const isMobile = useIsMobileSize()
  // 原安全码
  const [originalSecurityCode, setOriginalSecurityCode] = useState("")
  const [originalSecurityCodeError, setOriginalSecurityCodeError] = useState("")
  // 安全码
  const [securityCode, setSecurityCode] = useState("")
  const [securityCodeError, setSecurityCodeError] = useState("")
  // 验证安全码
  const [confirmSecurityCode, setConfirmSecurityCode] = useState("")
  const [confirmSecurityCodeError, setConfirmSecurityCodeError] = useState("")
  // 是否允许提交
  const [isAllowSubmit, setIsAllowSubmit] = useState(false)

  // 关闭弹框
  const handleCloseModal = () => {
    onClose()
  }

  // 设置设备安全码
  const handleEditDeviceSecurityCode = async () => {
    let updateRes = false

    if (!isUpdate) {
      updateRes = await saveDeviceSecurityCode(securityCode)
    } else {
      updateRes = await updateDeviceSecurityCode({
        securityCode,
        originalSecurityCode,
      })
    }

    if (updateRes) {
      // 关闭弹框
      handleCloseModal()
    }
  }

  // 校验内容
  const handleVerifySubmit = () => {
    const isPassOldSecurityCode = handleVerifySecurityCode({
      code: originalSecurityCode,
      message: t("请输入6位包含字母、数字的安全码"),
      verifyRes: isValidSecurityCode(originalSecurityCode),
      callback: setOriginalSecurityCodeError,
    })
    const isPassSecurityCode = handleVerifySecurityCode({
      code: securityCode,
      message: t("请输入6位包含字母、数字的安全码"),
      verifyRes: isValidSecurityCode(securityCode),
      callback: setSecurityCodeError,
    })
    const isPassConfirmSecurityCode = handleVerifySecurityCode({
      code: confirmSecurityCode,
      message: t("两次安全码需保持一致"),
      verifyRes: securityCode === confirmSecurityCode,
      callback: setConfirmSecurityCodeError,
    })

    // 校验通过，允许提交
    if (
      (isUpdate && isPassOldSecurityCode && isPassSecurityCode && isPassConfirmSecurityCode) ||
      (!isUpdate && isPassSecurityCode && isPassConfirmSecurityCode)
    ) {
      setIsAllowSubmit(true)
    } else {
      setIsAllowSubmit(false)
    }
  }

  // 触发校验
  useEffect(() => {
    handleVerifySubmit()
  }, [originalSecurityCode, securityCode, confirmSecurityCode])

  return (
    <ConfirmationModal
      width={isMobile ? 280 : 320}
      title={isUpdate ? t("修改安全码") : t("设备安全码")}
      onCancel={handleCloseModal}
      onConfirm={isAllowSubmit ? handleEditDeviceSecurityCode : () => {}}
      leftButtonProps={{ style: { minWidth: "116px" } }}
      rightButtonProps={{ style: { minWidth: "116px" } }}
      confirmDisabled={!isAllowSubmit}
    >
      <Grid container flexDirection="column" gap={10}>
        {!isUpdate && (
          <Box fontSize={12}>
            {t("为了加强安全防护，请设置您的设备安全码，新设备首次登录时须输入安全码。安全码6位，同时包含字母、数字。")}
          </Box>
        )}
        {isUpdate && (
          <>
            <NewFormInput
              type="password"
              placeholder={t("请输入原安全码")}
              maxLength={6}
              value={originalSecurityCode}
              onChange={(val) => setOriginalSecurityCode(val)}
            />
            {/* 输入原安全码校验 */}
            {originalSecurityCodeError && (
              <Box ml={2} fontSize={12} color="#ff4d4f">
                {originalSecurityCodeError}
              </Box>
            )}
          </>
        )}
        <NewFormInput
          type="password"
          placeholder={isUpdate ? t("请输入新安全码") : t("请输入安全码")}
          maxLength={6}
          value={securityCode}
          onChange={(val) => setSecurityCode(val)}
        />
        {/* 输入安全码校验 */}
        {securityCodeError && (
          <Box ml={2} fontSize={12} color="#ff4d4f">
            {securityCodeError}
          </Box>
        )}
        <NewFormInput
          type="password"
          placeholder={isUpdate ? t("请再次输入新的安全码") : t("请再次输入安全码")}
          maxLength={6}
          value={confirmSecurityCode}
          onChange={(val) => setConfirmSecurityCode(val)}
        />
        {/* 再次输入安全码校验 */}
        {confirmSecurityCodeError && (
          <Box ml={2} fontSize={12} color="#ff4d4f">
            {confirmSecurityCodeError}
          </Box>
        )}
        {isUpdate && <Box fontSize={12}>{t("安全码6位，同时包含字母、数字")}</Box>}
      </Grid>
    </ConfirmationModal>
  )
}

type DeviceSecurityCodeDisableModalProps = {
  onClose: () => void
}

/**
 * 设备安全码关闭弹框节点
 */
export const DeviceSecurityCodeDisableModal: React.FC<DeviceSecurityCodeDisableModalProps> = ({ onClose }) => {
  const { t } = useTranslation()
  const isMobile = useIsMobileSize()
  // 安全码
  const [securityCode, setSecurityCode] = useState("")
  // const [securityCodeError, setSecurityCodeError] = useState("")
  // 验证密码
  const [verifyPassword, setVerifyPassword] = useState("")
  // const [verifyPasswordError, setVerifyPasswordError] = useState("")
  // 是否允许提交
  const [isAllowSubmit, setIsAllowSubmit] = useState(false)
  // 连续输入错误次数统计
  const [continueErrorNum, setContinueErrorNum] = useState(0)

  // 关闭弹框
  const handleCloseModal = () => {
    onClose()
  }

  // 修改设备安全码
  const handleDisableDeviceSecurityCode = async () => {
    const closeRes = await closeDeviceSecurityCode({ securityCode, password: verifyPassword })

    if (closeRes.isSuccess) {
      handleCloseModal()
    } else if (closeRes.isSecurityCodeError) {
      const cumsumContinueErrorNum = continueErrorNum + 1
      setContinueErrorNum(cumsumContinueErrorNum)

      if (cumsumContinueErrorNum >= 3) {
        showToast(t("原安全码输入错误3次需验证登录密码"))
      } else {
        showToast(closeRes.message)
      }
    }
  }

  // 校验内容
  const handleVerifySubmit = () => {
    // 校验通过，允许提交
    const allowSubmit =
      (continueErrorNum < 3 && Boolean(securityCode)) || (continueErrorNum >= 3 && Boolean(verifyPassword))
    setIsAllowSubmit(allowSubmit)
  }

  // 触发校验
  useEffect(() => {
    handleVerifySubmit()
  }, [securityCode, verifyPassword])

  // 错误次数校验
  useEffect(() => {
    if (continueErrorNum < 3) return

    setSecurityCode("")
  }, [continueErrorNum])

  return (
    <ConfirmationModal
      width={isMobile ? 280 : 320}
      title={t("关闭安全码")}
      onCancel={handleCloseModal}
      onConfirm={isAllowSubmit ? handleDisableDeviceSecurityCode : () => {}}
      leftButtonProps={{ style: { minWidth: "116px" } }}
      rightButtonProps={{ style: { minWidth: "116px" } }}
      confirmDisabled={!isAllowSubmit}
    >
      {/* 连续输入错误 */}
      {continueErrorNum >= 3 ? (
        <NewFormInput
          type="password"
          placeholder={t("请输入登录密码")}
          value={verifyPassword}
          onChange={(val) => setVerifyPassword(val)}
        />
      ) : (
        <NewFormInput
          type="password"
          placeholder={t("请输入安全码")}
          value={securityCode}
          onChange={(val) => setSecurityCode(val)}
        />
      )}
    </ConfirmationModal>
  )
}
