import { useKeyPress, useMount } from "ahooks"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router"
import { Link } from "react-router-dom"
import Storage from "store"

import { LoginMethod } from "~/App/Login/authConfig"
import { useGetLoginMethods } from "~/App/Login/LoginMethod/hooks"
import { ForbiddenUserModal } from "~/App/Popup/ForbiddenUserModal"
import { ConfirmationModal, DragHeaderBar } from "~/components"
import { CaptchaVersionEnum, OssStorage } from "~/constant"
import { useAreaCode, useFlashToast } from "~/hooks"
import { useAliyunCaptcha } from "~/hooks/useAliyunCaptcha"
import { safeGetFavorStickerListAndSave } from "~/hooks/useFavorStickers"
import { useTencentCaptcha } from "~/hooks/useTencentCaptcha"
import { login } from "~/services"
import { CheckUserExistsFunctionResponse } from "~/services/api"
import { EUsernameType } from "~/services/api/account"
import { CreateTextVerCodeType } from "~/services/java/auth-sdk/VerificationCodeService"
import { UnifiedNavigationService } from "~/services/java/netWorkLink"
import { clearOptimalNodes, closeOptimalNodeTask } from "~/services/java/pickBest"
import { getCreateTextVerCode } from "~/services/java/verificationCode"
import { session } from "~/session"
import { usePopupModel } from "~/StateManager"
import { Box } from "~/system"
import { determineInputType, getLoginConfigDBByLoginNetworkAll } from "~/utils"
import weakPasswordManager from "~/utils/checkWeakPassword"
import { isValidEmail, isValidPhone } from "~/utils/common"
import { clearVisitedNodes, isShowErrorMessage } from "~/utils/service"

import { Button, LoginContainer, SelectOption } from "../components"
import VerCodeInput from "../components/VerCodeInput"
import { Loading } from "../CorporateNumber/Loading"
import { isLoginHasRegister } from "../LoginMethod/hooks/useGetSingUpMethods"
import { Toasts } from "../Toasts"
import { VerificationCodeModal } from "../VerificationCodeModal"

import LoginForm from "./componentts/LoginForm"
import MoreAction from "./componentts/MoreAction"
import { CompanyList, CompanyWrapper } from "./style"

// export const setMacAndGetContent = (mac: string) => {
//   if (window.__ELECTRON_CONTEXT_BRIDGE__) {
//     window.__ELECTRON_CONTEXT_BRIDGE__.getMac({ mac })
//     window.__ELECTRON_CONTEXT_BRIDGE__.sendmac((_event: unknown, val: { content: string }) => {
//       Storage.set("macid", val.content)
//     })
//   }
// }

export default () => {
  const navigate = useNavigate()
  const { t } = useTranslation()
  const loginMethods = useGetLoginMethods() as Array<
    { method: "手机号" | "邮箱" | "账号" } & Omit<LoginMethod, "method">
  >
  const flashToast = useFlashToast()

  const areaCode = useAreaCode()

  const serviceId = Storage.get(OssStorage.CORPORATE_NUMBER)

  const [account, setAccount] = useState<string>("")
  const [password, setPassword] = useState<string>("")
  const [loginType, setLoginType] = useState<number>(loginMethods[0]?.type)
  const [phoneType, setPhoneType] = useState<"code" | "password">("password")

  const [loading, setLoading] = useState<boolean>(false)
  const [checked, setChecked] = useState(true)
  const [showConfirmationModal, setShowConfirmationModal] = useState(false)
  const [showSignModal, setShowSignModal] = useState(false)
  const [showVerification, setShowVerification] = useState(false)
  const [retryNum, setRetryNum] = useState<number>(0)
  const [loginUserList, setLoginUserList] = useState<LoginAndUserConfig[]>([])
  const [verCode, setVerCode] = useState("")
  const [inputVerCode, setInputVerCode] = useState("")

  const forbiddenUserModal = usePopupModel("forbiddenUserModal")

  // 是否连续登录错误，按照企业号保存
  const [isContinueLoginError, setIsContinueLoginError] = useState<Record<string, boolean>>({})
  // 是否无感验证访问失败
  const [isNoSenseVisitError, setIsNoSenseVisitError] = useState(false)
  // 是否阿里云无感验证超时
  const [isAliyunVisitTimeout, setIsAliyunVisitTimeout] = useState(false)
  // 是否阿里云连续验证失败
  const [isContinueAliyunError, setIsContinueAliyunError] = useState<boolean>(false)
  // 腾讯云验证
  const { captchaTicket, captchaRandStr, captchaErrorCode, showCaptcha, resetCaptchaRes } = useTencentCaptcha()
  // 阿里云验证
  const { aliyunCaptchaCode, aliyunCaptchaErrorCode, triggerAliyunVerify, resetAliyunCaptchaCode } = useAliyunCaptcha()

  useKeyPress("ENTER", () => {
    if (account && password && !loading && !showVerification) {
      if (showConfirmationModal) {
        onConfirm()
      } else {
        onSubmit(checked)
      }
    }
  })

  useMount(() => {
    getDefaultLoginAccount()
    // setMacAndGetContent("Send an instruction to ipcMain")
  })

  const setAccountAndPassword = ({
    loginAccount,
    loginType,
    password,
  }: {
    loginAccount: string
    password?: string
    loginType: EUsernameType
  }) => {
    setAccount(loginAccount)
    // 如果类型为账号，则回填密码
    setPassword(loginType === EUsernameType.ACCOUNT ? password || "" : "")
  }

  const getDefaultLoginAccount = async () => {
    const result: any = await getLoginConfigDBByLoginNetworkAll({
      loginNetwork: serviceId,
    })

    if (result?.length > 0) {
      // 查找当前企业下记录的登录账号，且时间为最近一次登录
      const sortLoginUser = result.sort((prevLoginUser: any, nextLoginUser: any) => {
        return new Date(nextLoginUser.myDate).getTime() - new Date(prevLoginUser.myDate).getTime()
      })

      const currentLastUser = sortLoginUser[0]
      const [loginUserLatest] = sortLoginUser.filter(
        (item: { loginType: EUsernameType }) => item.loginType === loginType,
      )

      // 如果最近一次登录方式在登录方式内，直接取最近一条
      if (loginMethods.find((item) => item.type === currentLastUser.loginType)) {
        setLoginType(currentLastUser.loginType)
        setAccountAndPassword(currentLastUser)
      } else if (loginUserLatest) {
        setAccountAndPassword(loginUserLatest)
      }

      setLoginUserList(sortLoginUser)
    }
  }

  const onClickLoginBack = () => {
    Storage.remove(OssStorage.HTTP_NETWORK)
    Storage.remove(OssStorage.CORPORATE_NUMBER)

    if (!determineInputType(serviceId)) {
      UnifiedNavigationService.clearLocalConfig(serviceId)
    }

    // 清除节点择优相关配置
    clearOptimalNodes()
    clearVisitedNodes()
    closeOptimalNodeTask()

    navigate("/login/network?autoComplete=off")
  }

  const closeModal = () => {
    setShowConfirmationModal(false)
  }

  // 调用生成验证码接口
  const onCallVerCode = async () => {
    try {
      const code = await getCreateTextVerCode(account, CreateTextVerCodeType.Login)
      setVerCode(code)
    } catch (error) {
      console.error("verCode:", error)
    }
  }

  // ipcMain通信为异步，否则拿不到当前mac地址
  // const getUserMacIp = async () => {
  //   return new Promise((resolve) => {
  //     setMacAndGetContent("Send an instruction to ipcMain")
  //     setTimeout(() => {
  //       resolve(true)
  //     }, 100)
  //   })
  // }

  // 密码登录
  const onLoginPassword = async () => {
    try {
      const result = await login.login({
        loginInfo: account,
        password: phoneType === "code" ? undefined : password,
        code: phoneType === "code" ? password : undefined,
        loginType,
        verificationCodeType: 2,
        areaCode,
        loginFailVerifyCode: inputVerCode,
        randstr: captchaRandStr,
        ticket: captchaTicket,
        captchaVerifyParam: aliyunCaptchaCode,
      })

      // 登录成功后写入
      if (loginType === EUsernameType.EMAIL) {
        Storage.set("SIGNUP_EMAIL", account)
      }

      if (loginType === EUsernameType.PHONE) {
        Storage.set("SIGNUP_PHONE", account)
      }

      if (loginType === EUsernameType.ACCOUNT) {
        Storage.set("SIGNUP_ACCOUNT", account)
      }

      if (phoneType !== "code") {
        weakPasswordManager.setPassword(password, result.userUID as string)
      }

      safeGetFavorStickerListAndSave()
      navigate("/login/loading")
    } catch (error: any) {
      // 需要安全码登录
      if (error.code === 10009) {
        navigate("/login/securityCode", { state: { scKey: error.message, loginType, account, password } })

        return
      }

      // 密码连续错误2次以上时
      if (error.code === 40064) {
        setIsContinueLoginError({
          ...isContinueLoginError,
          [account]: true,
        })

        switch (session.captchaVersion) {
          case CaptchaVersionEnum.PHOTO:
            onCallVerCode()
            break
          case CaptchaVersionEnum.TENCENT:
            showCaptcha()
            break
          case CaptchaVersionEnum.ALIYUN:
            triggerAliyunVerify()
            break
        }

        return
      }

      // 密码连续错误2次以上时
      if (isContinueLoginError[account]) {
        // 开启图文验证时，刷新验证码
        if (session.captchaVersion === CaptchaVersionEnum.PHOTO) {
          onCallVerCode()
        }

        // 阿里无感验证错误处理
        if (session.captchaVersion === CaptchaVersionEnum.ALIYUN) {
          switch (error.code) {
            // 阿里云无感二次验证
            case 51002:
              // 阿里云二次验证连续失败
              if (isContinueAliyunError) {
                onCallVerCode()
              } else {
                setIsContinueAliyunError(true)
                triggerAliyunVerify(false)
              }

              return
            // 阿里云验证超时，降级使用图文验证码
            case 51006:
              setIsAliyunVisitTimeout(true)
              onCallVerCode()

              return
          }
        }
      }

      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }
    } finally {
      // 非图文验证码登录，重置验证码框
      if (session.captchaVersion !== CaptchaVersionEnum.PHOTO) {
        setVerCode("")
      }

      setLoading(false)
      // 重置腾讯云无感验证状态
      setIsNoSenseVisitError(false)
      // 重置验证码输入框
      setInputVerCode("")
      // 重置腾讯云验证码返回值
      resetCaptchaRes()
      // 重置阿里云验证码返回值
      resetAliyunCaptchaCode()
    }
  }

  const onSubmit = async (value: boolean) => {
    if (!value) {
      setShowConfirmationModal(true)

      return
    }

    if (loginType === EUsernameType.EMAIL && !isValidEmail(account)) {
      flashToast(t("请输入有效邮箱"))

      return
    }

    if (loginType === EUsernameType.PHONE && !isValidPhone(account)) {
      flashToast(t("请输入有效手机号"))

      return
    }

    // 如果开启了图文验证码，需要检验是否填写
    if (verCode && !inputVerCode?.trim()) {
      flashToast(t("请输入验证码"))

      return
    }

    // await getUserMacIp()
    setLoading(true)

    try {
      const res: CheckUserExistsFunctionResponse | any = await login.checkUserExist(account, loginType, areaCode)

      if (res?.userExit) {
        if (loginType === EUsernameType.PHONE) {
          Storage.set("LOGINTYPE", "phone")
        } else if (loginType === EUsernameType.EMAIL) {
          Storage.set("LOGINTYPE", "email")
        } else if (loginType === EUsernameType.ACCOUNT) {
          Storage.set("LOGINTYPE", "account")
        }

        if (session.captchaVersion === CaptchaVersionEnum.NONE) {
          await onLoginPassword()

          return
        }

        // 重置阿里云验证失败状态
        if (isContinueAliyunError) {
          setIsContinueAliyunError(false)
        }

        // 如果已开启无感验证，且已连续失败时，且能正常访问时，进行验证，且阿里云未超时
        if (isContinueLoginError[account] && !isContinueAliyunError && !isNoSenseVisitError && !isAliyunVisitTimeout) {
          switch (session.captchaVersion) {
            case CaptchaVersionEnum.PHOTO:
              onLoginPassword()
              break
            case CaptchaVersionEnum.TENCENT:
              setVerCode("")
              showCaptcha()
              break
            case CaptchaVersionEnum.ALIYUN:
              setVerCode("")
              triggerAliyunVerify()
              break
          }
        } else {
          onLoginPassword()
        }
      } else if (res === "此账号已在当前设备登录") {
        setLoading(false)
        setShowSignModal(false)
      } else {
        setLoading(false)
        // 此登录方式是否有对应的注册界面
        const bool = isLoginHasRegister(loginType)

        if (loginType === EUsernameType.ACCOUNT && !bool) {
          flashToast(t("账号不存在"))
        } else {
          setShowSignModal(true)
        }
      }
    } catch (error: any) {
      if (isShowErrorMessage(error)) {
        flashToast(error.message)
      }
    } finally {
      setLoading(false)
    }
  }

  const onConfirm = () => {
    // 重置登录配置
    setIsAliyunVisitTimeout(false)

    setShowConfirmationModal(false)
    setChecked(true)
    onSubmit(true)
  }

  const onSignUpConfirm = () => {
    // 跳转到对应的注册界面而不是注册方式选择界面
    navigate("/login/register/" + loginType + "?account=" + account)
  }

  const onChangeLoginType = (type: number) => {
    setLoginType(type)
    setPhoneType("password")
    setVerCode("")

    // 登录方式切换，如果有记录的账号则回填
    const [loginUserLatest] = loginUserList.filter((item) => item.loginType === type)

    if (loginUserLatest) {
      setAccountAndPassword(loginUserLatest)
    } else {
      setPassword("")
      setAccount("")
    }
  }

  const onChangeMore = (type: string) => {
    if (type === "code") {
      setVerCode("")
      setPassword("")
      setPhoneType(phoneType === "code" ? "password" : "code")
    }
  }

  // 监听腾讯验证码状态
  useEffect(() => {
    // 未完成验证时，不处理
    if (!isContinueLoginError[account] || !captchaTicket) return

    // 验证失败时，降级使用图文验证码
    if (captchaErrorCode) {
      setIsNoSenseVisitError(true)
      onCallVerCode()

      return
    }

    // 验证成功，触发登录
    onLoginPassword()
  }, [captchaTicket])

  // 监听阿里云验证码状态
  useEffect(() => {
    // 未完成验证时，不处理
    if (!isContinueLoginError[account] || !aliyunCaptchaCode) return

    // 验证失败时，降级使用图文验证码
    if (aliyunCaptchaErrorCode) {
      setIsNoSenseVisitError(true)
      onCallVerCode()

      return
    }

    // 验证成功，触发登录
    onLoginPassword()
  }, [aliyunCaptchaCode, aliyunCaptchaErrorCode])

  return (
    <LoginContainer>
      <DragHeaderBar />
      <Box height={125} />
      <CompanyWrapper>
        <CompanyList>
          {determineInputType(serviceId) ? t("IP/域名") : t("企业号")}:
          <Box component="span" pl={10}>
            {serviceId}
          </Box>
        </CompanyList>
        <Box color="#4791FF" sx={{ cursor: "pointer" }} onClick={onClickLoginBack}>
          {t("更换")}
          <Box component="span" pl={3}>
            &gt;
          </Box>
        </Box>
      </CompanyWrapper>

      <Box display="flex" alignItems="center" fontSize={14} mb={15} mt={30}>
        {loginMethods.map((item) => (
          <SelectOption key={item.path} isSelect={loginType === item.type} onClick={() => onChangeLoginType(item.type)}>
            {t(item.method)}
          </SelectOption>
        ))}
      </Box>
      <LoginForm
        account={account}
        password={password}
        phoneType={phoneType}
        type={loginType}
        onChangeAccount={setAccount}
        onChangePassword={setPassword}
      />
      {/* 图文验证码 */}
      {verCode && (
        <VerCodeInput
          verCode={verCode}
          onCallVerCode={onCallVerCode}
          inputVerCode={inputVerCode}
          setInputVerCode={setInputVerCode}
        />
      )}
      <Box mt={30}>
        {/*<PrivacyAgreement checked={checked} onClick={() => setChecked(!checked)} />*/}
        <Button
          disabled={!account || !password || loading}
          onClick={() => onSubmit(checked)}
          sx={{ marginTop: 15 }}
          color="PRIMARY"
        >
          {t("登录")}
        </Button>
      </Box>

      <Box
        display="flex"
        justifyContent="center"
        flexWrap="wrap"
        alignItems="center"
        position="absolute"
        bottom={10}
        left={0}
        right={0}
        fontSize={12}
        color="#4791FF"
      >
        <Link to="/login/scan-code" style={{ color: "#4791FF" }}>
          {t("扫码登录")}
        </Link>
        <Box
          component="span"
          display="inline-flex"
          ml={7}
          mr={7}
          width="1px"
          height={12}
          sx={{ background: "#DFDFDF" }}
        />
        <MoreAction
          onChange={onChangeMore}
          loginText={
            [EUsernameType.PHONE, EUsernameType.EMAIL].includes(loginType)
              ? phoneType === "code"
                ? t("账密登录")
                : t("验证码登录")
              : ""
          }
        >
          <Box component="span">{t("更多")}</Box>
        </MoreAction>
      </Box>

      {/* {showConfirmationModal && (
        <ConfirmationModal
          title={t("提示")}
          width={310}
          confirmText={t("同意并继续")}
          onConfirm={onConfirm}
          onCancel={closeModal}
        >
          <PrivacyAgreement showCheckbox={false} />
        </ConfirmationModal>
      )}*/}
      {showSignModal && (
        <ConfirmationModal
          title={t("未注册")}
          width={310}
          confirmText={t("去注册")}
          onConfirm={onSignUpConfirm}
          onCancel={() => setShowSignModal(false)}
        >
          {
            {
              [EUsernameType.PHONE]: t("手机号未注册详情"),
              [EUsernameType.EMAIL]: t("邮箱未注册详情"),
              [EUsernameType.ACCOUNT]: t("账号未注册详情"),
            }[loginType]
          }
        </ConfirmationModal>
      )}
      <Toasts />
      {loading && <Loading />}
      {showVerification && (
        <VerificationCodeModal onCancel={() => setShowVerification(false)} setCount={() => setRetryNum(0)} />
      )}
      {forbiddenUserModal && <ForbiddenUserModal data={forbiddenUserModal} />}
    </LoginContainer>
  )
}
