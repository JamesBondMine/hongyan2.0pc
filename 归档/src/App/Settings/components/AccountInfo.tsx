import { useToggle } from "ahooks"
import { isNil } from "lodash"
import { useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"

import { SettingsCell } from "~/App/View/Settings/SettingsCell"
import { Avatar } from "~/components"
import { isDefaultFriend } from "~/constant"
import { UserDisableStatus } from "~/entities"
import { useCurrentUser, useFlashToast, useIsMobileSize } from "~/hooks"
import { bindAccountModal } from "~/hooks/useTranslationAccount"
import { bizClient } from "~/services/java/clients"
import { session } from "~/session"
import { setTranslationAccountModal } from "~/StateManager"
import { TranslationAccountEnum, popupModule, usePopupModel } from "~/StateManager/Popup/PopupModule"
import { Grid, styled } from "~/system"
import { EntityId, IEntity, makeFileUrl } from "~/utils"
import { jsonParse } from "~/utils/common"

import { ConfirmationModal } from "./ConfirmationModal"

interface TypeMode {
  [key: number]: string
}

interface AccountInfoType {
  username: string
  term: string
  term_used: string
  grade: number
}

interface IEntityWithAvatar extends IEntity {
  avatar?: string
  icon?: string
  headPhoto?: string
  onlineStatus?: boolean
  targetId?: EntityId
  disableStatus?: UserDisableStatus
  // 是否使用本地头像
  localAvatar?: boolean
  nickname?: string
  // 用户所属角色
  roleId?: number
  roleName?: string
  roleNameEn?: string
  // 隐藏角色标签
  hiddenRoleLabel?: boolean
}
// 用户信息展示
export const AccountInfo: React.FC = () => {
  const status = usePopupModel("translationAccountModal")
  const [accountInfo, setAccountInfo] = useState<AccountInfoType | null>(null)
  const [showAccountInfoModal, { setLeft: closeAccountModal, setRight: openAccountModal }] = useToggle(false)
  const [showUnLoginModal, { setLeft: closeLoginModal, setRight: openLoginModal }] = useToggle(false)
  const [entity, setEntity] = useState<IEntityWithAvatar>()
  const toast = useFlashToast()
  const { t } = useTranslation()
  const isMobile = useIsMobileSize()
  const user = useCurrentUser()
  const typeModel: TypeMode = {
    1: t("普通账号"),
    2: t("企业账号"),
    3: t("企业子账号"),
  }

  const getAccountInfo = async () => {
    if (!session.userId) return

    try {
      const res = await bizClient.translate.getAccountInfoRequest(session.userId)

      if (!res) return

      setAccountInfo(jsonParse(res))
    } catch (error) {
      setAccountInfo(null)
    }
  }
  const StyleIcon = styled("div")(({ theme }) => ({
    width: !isMobile ? "94px" : "66px",
    height: !isMobile ? "94px" : "66px",
    background: "#DAE8FE",
    border: "1px solid #ECECEC",
    borderRadius: "50%",
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  }))
  useEffect(() => {
    setEntity(user)
  }, [user])
  useEffect(() => {
    getAccountInfo()
  }, [status])
  const bindAccountSuccessModal = usePopupModel("bindAccountSuccessModal")

  useEffect(() => {
    if (bindAccountSuccessModal) {
      closeLoginModal()
      bindAccountModal(false)
    }
  }, [bindAccountSuccessModal])

  const openOtherModal = (type: TranslationAccountEnum) => {
    popupModule.dispatch(setTranslationAccountModal(type))
  }
  // 打开翻译
  const openTramModal = () => {
    if (!isNil(accountInfo)) {
      openAccountModal()
    } else {
      openLoginModal()
    }
  }
  // 换绑
  const changeBind = () => {
    openOtherModal(TranslationAccountEnum.LogIn)
    closeAccountModal()
  }
  // 注册账户
  const handRegister = () => {
    openOtherModal(TranslationAccountEnum.Register)
  }
  // 绑定账户
  const handLogIn = () => {
    openOtherModal(TranslationAccountEnum.LogIn)
  }
  const avatarRemoteUrl = useMemo(() => {
    if (!entity) return entity

    if (entity.id || entity?.targetId) {
      // 属于系统头像，
      const systemSvg = isDefaultFriend(entity?.targetId ? entity.targetId : entity.id)

      if (systemSvg) return entity
    }

    const entityAvatar = entity.avatar || entity?.headPhoto || entity?.icon || ""

    return makeFileUrl(entityAvatar)
  }, [entity?.id, entity?.targetId, entity?.avatar, entity?.headPhoto, entity?.icon])

  return (
    <>
      <SettingsCell sx={{ height: "50px", fontSize: "14px" }} content="翻译账户信息" onClick={openTramModal} />

      {showUnLoginModal && (
        <ConfirmationModal
          onClose={closeLoginModal}
          concelText={t("注册账户")}
          confirmText={t("绑定账户")}
          onConfirm={handLogIn}
          onCancel={handRegister}
          width={isMobile ? 280 : 420}
          containerProps={{
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            flexDirection: "column",
          }}
          title={t("翻译账户信息")}
          leftButtonProps={{
            style: {
              minWidth: "96px",
              backgroundColor: "#fff",
              color: "#4791FF",
              border: "1px solid #4791FF",
            },
          }}
          rightButtonProps={{
            style: {
              minWidth: "96px",
            },
          }}
        >
          <StyleIcon>
            <Avatar src={avatarRemoteUrl as string} size={!isMobile ? 94 : 66} />
          </StyleIcon>

          <Grid mt={20}>{t("您还未绑定翻译账户，请完成绑定")}</Grid>
        </ConfirmationModal>
      )}
      {showAccountInfoModal && (
        <ConfirmationModal
          onClose={closeAccountModal}
          concelText={t("换绑")}
          confirmText={t("充值")}
          onConfirm={() => toast(t("请联系客服"))}
          onCancel={changeBind}
          width={isMobile ? 280 : 420}
          title={t("翻译账户信息")}
        >
          <Grid container color="common.foreground" flexDirection={"column"} gap={5} marginTop={0} fontSize={15}>
            <Grid>
              {t("用户名称")}: {accountInfo?.username}
            </Grid>
            <Grid>
              {t("剩余字符")}: {accountInfo?.term}
            </Grid>
            <Grid>
              {t("已使用字符")}: {accountInfo?.term_used}
            </Grid>
            <Grid>
              {t("账号类型")}: {accountInfo?.grade ? typeModel[accountInfo.grade] : ""}
            </Grid>
          </Grid>
        </ConfirmationModal>
      )}
    </>
  )
}
