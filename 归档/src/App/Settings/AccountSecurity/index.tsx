import { useMount, useToggle } from "ahooks"
import React, { useState } from "react"
import { useTranslation } from "react-i18next"

import { ReactComponent as RightClickIcon } from "~/App/View/assets/icon-right-click.svg"
import { ContextMenu, ContextMenuItem, IconButton } from "~/components"
import { getUserHasSecurityCode } from "~/services/java/users"
import { operateUpdatePasswordModal } from "~/StateManager/Popup/processor"
import { Grid, PopupAnchor } from "~/system"

import { StyleSection, TopBack } from "../components"

import { DeletedAccountModal } from "./components/DeletedAccountModal"
import { DeviceSecurityCodeDisableModal, DeviceSecurityCodeSetModal } from "./components/DeviceSecurityCodeModal"

/**
 * 账号与安全
 * @returns 账号与安全节点
 */
export const AccountSecurity: React.FC = () => {
  const { t } = useTranslation()
  // 设备安全码
  const [deviceSecurityCode, setDeviceSecurityCode] = useState<boolean>()
  // 设备安全码菜单位置
  const [deviceSecurityCodePopupAnchor, setDeviceSecurityCodePopupAnchor] = useState<PopupAnchor>()
  // 删除账号
  const [showDeletedAccountModal, { setLeft: closeDeletedAccountModal, setRight: openDeletedAccountModal }] =
    useToggle(false)
  // 设置设备安全码
  const [
    showDeviceSecurityCodeSetModal,
    { setLeft: closeDeviceSecurityCodeSetModal, setRight: openDeviceSecurityCodeSetModal },
  ] = useToggle(false)
  // 关闭设备安全码
  const [
    showDeviceSecurityCodeDisableModal,
    { setLeft: closeDeviceSecurityCodeDisableModal, setRight: openDeviceSecurityCodeDisableModal },
  ] = useToggle(false)

  // 点击设备安全码
  const handleClickDeviceSecurityCode = (event: React.MouseEvent) => {
    event.stopPropagation()

    // 未设置安全码，打开安全码弹框
    if (!deviceSecurityCode) {
      openDeviceSecurityCodeSetModal()

      return
    }

    const { pageX: anchorX, pageY: anchorY } = event
    setDeviceSecurityCodePopupAnchor({ anchorX, anchorY })
  }

  // 获取用户安全码
  const fetchUserDeviceSecurityCode = async () => {
    const hasSecurityCode = await getUserHasSecurityCode()
    setDeviceSecurityCode(hasSecurityCode)
  }

  // 关闭编辑/设置弹框
  const handleCloseSetModal = () => {
    closeDeviceSecurityCodeSetModal()
    fetchUserDeviceSecurityCode()
  }

  // 关闭取消安全码弹框
  const handleCloseDisableModal = () => {
    closeDeviceSecurityCodeDisableModal()
    fetchUserDeviceSecurityCode()
  }

  // 初始化获取用户设备安全码
  useMount(() => {
    fetchUserDeviceSecurityCode()
  })

  return (
    <>
      <StyleSection>
        <TopBack title={t("账号与安全")} />
        <Grid container color="accountSecurity.foreground" flexDirection="column" px={20}>
          <Grid
            container
            alignItems="center"
            justifyContent="space-between"
            height={52}
            fontSize={14}
            sx={{ cursor: "pointer" }}
            onClick={() => {
              operateUpdatePasswordModal(true)
            }}
          >
            {t("修改登录密码")}
            <IconButton iconNode={<RightClickIcon />} />
          </Grid>
          <Grid
            container
            alignItems="center"
            justifyContent="space-between"
            height={52}
            fontSize={14}
            sx={{ cursor: "pointer" }}
            onClick={openDeletedAccountModal}
          >
            {t("注销账户")}
            <IconButton iconNode={<RightClickIcon />} />
          </Grid>
          <Grid
            container
            alignItems="center"
            justifyContent="space-between"
            height={52}
            fontSize={14}
            sx={{ cursor: "pointer" }}
            onClick={handleClickDeviceSecurityCode}
          >
            {t("设备安全码")}
            <Grid mr={4} ml="auto" color="#999">
              {!deviceSecurityCode ? t("关闭") : t("开启")}
            </Grid>
            <IconButton iconNode={<RightClickIcon />} />
          </Grid>
        </Grid>
      </StyleSection>
      {/* 删除账号弹框 */}
      {showDeletedAccountModal && <DeletedAccountModal onClose={closeDeletedAccountModal} />}
      {/* 设备安全码菜单 */}
      <ContextMenu
        anchor={deviceSecurityCodePopupAnchor}
        setAnchor={setDeviceSecurityCodePopupAnchor}
        sx={{ minWidth: 120 }}
      >
        <ContextMenuItem height={42} onClick={openDeviceSecurityCodeSetModal}>
          {t("修改安全码")}
        </ContextMenuItem>
        <ContextMenuItem height={42} onClick={openDeviceSecurityCodeDisableModal}>
          {t("关闭安全码")}
        </ContextMenuItem>
      </ContextMenu>
      {/* 设备安全码设置/编辑弹框 */}
      {showDeviceSecurityCodeSetModal && (
        <DeviceSecurityCodeSetModal onClose={handleCloseSetModal} isUpdate={deviceSecurityCode} />
      )}
      {/* 设备安全码关闭弹框 */}
      {showDeviceSecurityCodeDisableModal && <DeviceSecurityCodeDisableModal onClose={handleCloseDisableModal} />}
    </>
  )
}
