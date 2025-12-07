import { useState } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router"
import { useSearchParams } from "react-router-dom"

import { BackButton, Button, FormInput, InputBox, LoginContainer } from "~/App/Login/components"
import { Loading } from "~/App/Login/CorporateNumber/Loading"
import { Toasts } from "~/App/Login/Toasts"
import { DragHeaderBar } from "~/components"
import { useFlashToast } from "~/hooks"
import { login } from "~/services"
import { Box } from "~/system"
import { isShowErrorMessage } from "~/utils/service"

// 此界面暂时不再使用
export default () => {
  const flashToast = useFlashToast()

  const { t } = useTranslation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [nickName, setNickName] = useState("")
  const [loading, setLoading] = useState(false)

  const onSubmit = async () => {
    const areaCode = searchParams.get("areaCode") || ""

    if (!searchParams.get("loginInfo")) {
      navigate(-1)

      return
    }

    setLoading(true)
    try {
      await login.register({
        loginInfo: searchParams.get("loginInfo"),
        loginType: searchParams.get("loginType"),
        code: searchParams.get("code"),
        areaCode: decodeURIComponent(areaCode),
        inviteCode: searchParams.get("inviteCode"),
        nickName,
        password: searchParams.get("password"),
      } as any)

      navigate("/login/loading")
    } catch (error: any) {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <LoginContainer>
      <DragHeaderBar />
      <BackButton />
      <Box fontSize={20} fontWeight={500} mt={30} mb={24} lineHeight="28px" color="#333">
        {t("完善信息")}
      </Box>
      <InputBox>
        <FormInput value={nickName} onChange={setNickName} placeholder={t("输入显示的昵称")} maxLength={20} />
      </InputBox>
      <Button disabled={!nickName || loading} onClick={onSubmit} color="PRIMARY" sx={{ marginTop: 256 }}>
        {t("注册并登录")}
      </Button>
      <Toasts />
      {loading && <Loading />}
    </LoginContainer>
  )
}
