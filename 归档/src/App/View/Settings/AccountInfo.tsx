import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"

import { useFlashToast } from "~/hooks"
import { bizClient } from "~/services/java/clients"
import { session } from "~/session"
import { setTranslationAccountModal } from "~/StateManager"
import { popupModule, TranslationAccountEnum, usePopupModel } from "~/StateManager/Popup/PopupModule"
import { Grid, styled } from "~/system"
import { jsonParse } from "~/utils/common"

import { SettingsCell } from "./SettingsCell"

// 自定义样式Button 外边线的模式
const OutlineButton = styled("button")(
  () => `
  border: 1px solid #4791ff;
  background-color: #fff;
  color: #4791ff;
  border-radius: 6px;
  margin-left: 10px;
  cursor: pointer;
  padding: 3px 10px;
  &:hover{
    opacity: 0.8;
  }
`,
)

interface TypeMode {
  [key: number]: string
}

interface AccountInfoType {
  username: string
  term: string
  term_used: string
  grade: number
}

// 用户信息展示
export default function AccountInfo() {
  const status = usePopupModel("translationAccountModal")
  const [accountInfo, setAccountInfo] = useState<AccountInfoType | null>(null)
  const toast = useFlashToast()
  const { t } = useTranslation()

  const typeModel: TypeMode = {
    1: t("普通账号"),
    2: t("企业账号"),
    3: t("企业子账号"),
  }

  const getAccountInfo = async () => {
    if (!session.userId) {
      return
    }

    try {
      const res = await bizClient.translate.getAccountInfoRequest(session.userId)

      if (!res) {
        return
      }

      setAccountInfo(jsonParse(res))
    } catch (error) {
      setAccountInfo(null)
    }
  }

  useEffect(() => {
    getAccountInfo()
  }, [status])

  const openModal = (type: TranslationAccountEnum) => {
    popupModule.dispatch(setTranslationAccountModal(type))
  }

  return (
    <>
      {!accountInfo ? (
        <SettingsCell
          content="翻译账户信息"
          customNode={
            <Grid>
              <OutlineButton onClick={() => openModal(TranslationAccountEnum.Register)}>{t("注册账户")}</OutlineButton>
              <OutlineButton onClick={() => openModal(TranslationAccountEnum.LogIn)}>{t("绑定账户")}</OutlineButton>
            </Grid>
          }
        />
      ) : (
        <>
          <SettingsCell
            content="翻译账户信息"
            customNode={
              <Grid>
                <OutlineButton onClick={() => openModal(TranslationAccountEnum.LogIn)}>{t("换绑")}</OutlineButton>
                <OutlineButton
                  onClick={() => {
                    toast(t("请联系客服"))
                  }}
                >
                  {t("充值")}
                </OutlineButton>
              </Grid>
            }
          />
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
              {t("账号类型")}: {typeModel[accountInfo?.grade]}
            </Grid>
          </Grid>
        </>
      )}
    </>
  )
}
