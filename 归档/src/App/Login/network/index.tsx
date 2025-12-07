import * as Sentry from "@sentry/react"
import { useKeyPress, useToggle, useUnmount } from "ahooks"
import { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router"
import { useSearchParams } from "react-router-dom"
import Storage from "store"

import { ConfirmationModal, DragHeaderBar } from "~/components"
import { SwitchLang } from "~/components/SwitchLang/SwitchLang"
import {
  INNER_COMPANY_ACCOUNT,
  LOCAL_LOGIN_USER_DB_VERSION,
  LOCAL_SYSTEM_CONIFG_DB_VERSION,
  OssStorage,
  SystemConfigEnum,
} from "~/constant"
import { useFlashToast, useStopPropagation, useSystemConfig, useSystemConfig2 } from "~/hooks"
import {
  networkTypeOptions,
  EnvType,
  navVersion,
  DEFAULT_NETWORK_TYPE,
} from "~/services/java/navigation-service/networkBaseConfig"
import { UnifiedNavigationService } from "~/services/java/netWorkLink"
import { Box, Grid } from "~/system"
import { determineInputType, dropLoginAndUserConfigDB, getLoginConfigDBLatest, openLoginAndUserConfigDB } from "~/utils"
import { isElectronEnvironment } from "~/utils/electron"
import { delayLogReport, instantLogReport, LOG_TYPE } from "~/utils/logUpload"
import networkDetectionManager from "~/utils/networkDetection"
import { dropSystemConfig, getOneSystemConfig, upsertOneSystemConfig } from "~/utils/systemConfig"

import { ReactComponent as HelpIcon } from "../assets/icon-help.svg"
import { Button, FormInput, InputBox, LoginContainer, SelectOption } from "../components"
import { Loading } from "../CorporateNumber/Loading"
import { Toasts } from "../Toasts"

import { HelpModal } from "./HelpModal"
import ProxyModal from "./ProxyModal"

enum selectTYpe {
  COMPANY = 1,
  IP = 2,
}

const LoginNetwork = () => {
  const flashToast = useFlashToast()
  const systemConfig = useSystemConfig()
  const systemConfig2 = useSystemConfig2()
  const [showModal, { toggle }] = useToggle(false)

  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { t } = useTranslation()

  const [account, setAccount] = useState<string>("")
  const [port, setPort] = useState<string>("")
  const [autoSubmit, setAutoSubmit] = useState(false)
  const [selectMethod, setSelectMethod] = useState<selectTYpe>(selectTYpe.COMPANY)
  const [selectedNetworkType, setSelectedNetworkType] = useState<EnvType>(DEFAULT_NETWORK_TYPE)
  const [selectedNavVersion, setSelectedNavVersion] = useState<navVersion>(navVersion.NAV3)
  const [loading, setLoading] = useState<boolean>(false)
  const [showErrorResult, setShowErrorResult] = useState(false)
  const [showNetworkOptions, setShowNetworkOptions] = useState<boolean>(false)
  const [clickCount, setClickCount] = useState<number>(0)
  const [isOpenNetWorkModal, setIsOpenNetWorkModal] = useState(false)

  const isCompanyAccount = selectMethod === selectTYpe.COMPANY

  // const [languageKey, setLanguageKey] = useSettingState("languageKey")

  // 判断客户端数据库版本，是否进行清空
  const clearSystemConfig = async () => {
    const res = await getLoginConfigDBLatest()

    // 删除数据表
    if (res?.deleteTableUnique !== LOCAL_LOGIN_USER_DB_VERSION) {
      await dropLoginAndUserConfigDB()
      await openLoginAndUserConfigDB()
    }

    // 获取用户配置表版本信息
    const systemConfigDBVersion = await getOneSystemConfig("dbVersion", "systemConfigDB")

    // 删除用户配置数据表
    if (systemConfigDBVersion !== LOCAL_SYSTEM_CONIFG_DB_VERSION) {
      // 删除用户配置表
      await dropSystemConfig()
      // 重新连接数据库
      await openLoginAndUserConfigDB()
      // 延迟插入
      setTimeout(() => {
        // 添加数据库版本
        upsertOneSystemConfig({
          loginNetwork: "dbVersion",
          configOption: "systemConfigDB",
          configVal: LOCAL_SYSTEM_CONIFG_DB_VERSION,
        })
      }, 50)
    }

    return
  }

  useEffect(() => {
    firstInit()
  }, [])

  useEffect(() => {
    if (autoSubmit) {
      onSubmit()
    }
  }, [autoSubmit])

  useEffect(() => {
    networkDetectionManager.setCorporateNumber(account)
  }, [account])

  useEffect(() => {
    if (selectedNetworkType !== EnvType.AUTO) {
      networkDetectionManager.setNetworkType(selectedNetworkType)
    }
  }, [selectedNetworkType])

  useUnmount(() => {
    sessionStorage.removeItem("autoComplete")
  })

  // 开始初始化操作
  async function firstInit() {
    // 判断是否删除用户配置表
    await clearSystemConfig()

    // setLanguageKey(Storage.get("language") || "system")

    await setDefaultAccount()
    await setDefaultNavVersion()

    // 获取芯片信息存入本地
    if (window.__ELECTRON_CONTEXT_BRIDGE__) {
      window.__ELECTRON_CONTEXT_BRIDGE__.getPlatform()
      window.__ELECTRON_CONTEXT_BRIDGE__.CPUPlatform((_event: unknown, cpu: { stdout: string }) => {
        Storage.set("CPU", cpu.stdout)
      })
    }
  }

  const setDefaultAccount = async () => {
    const autoComplete = searchParams.get("autoComplete")

    // 如登录页面点击更换企业号，不自动回填
    if (autoComplete === "off") {
      return
    }

    try {
      const result = await getLoginConfigDBLatest()

      if (result) {
        const { loginNetwork } = result

        if (loginNetwork) {
          if (determineInputType(loginNetwork)) {
            setSelectMethod(selectTYpe.IP)
            // ip
            const [ip, port] = loginNetwork.split(":")
            setAccount(ip)
            // 端口
            setPort(port)
          } else {
            setAccount(loginNetwork)
          }

          // 如果有记录的登录企业号，自动提交
          setAutoSubmit(sessionStorage.getItem("autoComplete") !== "off")

          return
        }
      }
    } catch (e) {
      console.log(e)
    }

    if (INNER_COMPANY_ACCOUNT) {
      setAccount(INNER_COMPANY_ACCOUNT)
      onSubmitCompany(INNER_COMPANY_ACCOUNT)
    }
  }

  const setDefaultNavVersion = async () => {
    try {
      const savedNavVersion = await getOneSystemConfig(SystemConfigEnum.NAV_VERSION, "navVersion")

      if (savedNavVersion && (savedNavVersion === navVersion.NAV2 || savedNavVersion === navVersion.NAV3)) {
        setSelectedNavVersion(savedNavVersion as navVersion)
      } else {
        // 默认选择nav3.0
        setSelectedNavVersion(navVersion.NAV3)
        // 保存默认配置
        upsertOneSystemConfig({
          loginNetwork: "navVersion",
          configOption: SystemConfigEnum.NAV_VERSION,
          configVal: navVersion.NAV3,
        })
      }
    } catch (e) {
      console.log("读取nav版本配置失败:", e)
      // 出错时使用默认值
      setSelectedNavVersion(navVersion.NAV3)
    }
  }

  const onChangeMethod = (method: selectTYpe) => {
    setSelectMethod(method)
    setAccount("")
    setPort("")
  }

  const onChangeNetworkType = (type: EnvType) => {
    setSelectedNetworkType(type)
  }

  const onChangeNavVersion = (version: navVersion) => {
    setSelectedNavVersion(version)
    // 保存到本地存储
    upsertOneSystemConfig({
      loginNetwork: "navVersion",
      configOption: SystemConfigEnum.NAV_VERSION,
      configVal: version,
    })
  }

  const onSubmitCompany = async (defaultAccount?: string) => {
    setLoading(true)
    let errorCode = "01"

    try {
      if (!isElectronEnvironment) {
        await systemConfig(`${location.hostname}:${location.port}`, account)
        setLoading(false)

        return
      }

      // 输入企业号
      const corporateNumber = account.toLocaleLowerCase() || defaultAccount || ""
      // 设置缓存
      Storage.set(OssStorage.CORPORATE_NUMBER, corporateNumber)
      // 上报加入服务器日志
      delayLogReport(
        "点击加入服务器",
        { attachContent: `企业号：${account}，企业号长度：${account.length}` },
        LOG_TYPE.SHORT_CONNECT,
      )
      // 根据选择的网络类型进行连接
      let res: any = undefined

      res = await UnifiedNavigationService.navigate(selectedNetworkType, corporateNumber, autoSubmit)

      console.log("=>(index.tsx: 开始 结束", res)

      if (res && res.errorCode) {
        errorCode = errorCode + res?.errorCode
      }

      if (res) {
        const { status, message, code } = res as any

        if (!status) {
          const msg = t(message) + `--${errorCode}`

          flashToast(msg)
          Sentry.withScope((scope) => {
            const OSS_CONFIG = Storage.get(OssStorage.OSS_CONFIG)

            if (OSS_CONFIG) {
              const { clientCer, clientKey, clientP12, endpoints, ...res } = OSS_CONFIG
              scope.setExtra("extra_OSS_CONFIG_info", JSON.stringify({ ...endpoints, ...res }))
            }

            scope.setTag("tag", `初始模块_${account}`)
            Sentry.captureMessage(
              JSON.stringify({
                message: msg,
                res,
              }),
            )
          })
        } else {
          flashToast(t("加入服务器成功"))
          navigate("/login")
        }
      }
    } catch (error: any) {
      // 上报加入服务器失败日志
      instantLogReport("加入服务器失败", { attachContent: `企业号：${account}`, error }, LOG_TYPE.SHORT_CONNECT)
      errorCode = errorCode + error.errorCode

      const msg = t("服务器连接失败") + `--${errorCode}`

      Sentry.withScope((scope) => {
        // scope.setExtra("extra_info_key", { key: "value", anotherKey: 1234 })
        scope.setTag("tag", `初始模块_${account}`)
        Sentry.captureMessage(
          JSON.stringify({
            message: msg,
            error,
          }),
        )
      })
      flashToast(msg)
      // setShowErrorResult(true)
    }
    setLoading(false)
  }

  const onSubmitIp = async (ipAddress: string) => {
    setLoading(true)
    try {
      await systemConfig2(ipAddress, undefined, "/login")
    } catch {
      flashToast("获取 IP / 域名失败")
    }
    setLoading(false)
  }

  const onSubmit = async () => {
    if (isCompanyAccount) {
      if (account.length === 0) {
        flashToast(t("请输入企业号"))
      } else if ((!isElectronEnvironment && account.length > 10) || determineInputType(account)) {
        flashToast(t("输入内容不为企业号"))
      } else {
        onSubmitCompany()
      }
    } else {
      const ipAddress = account + ":" + port

      if (!determineInputType(ipAddress)) {
        flashToast(t("IP/域名输入错误"))
      } else {
        onSubmitIp(ipAddress)
      }
    }
  }

  useKeyPress("ENTER", () => {
    if (isOpenNetWorkModal) return

    onSubmit()
  })

  // 处理标题点击事件
  const handleTitleClick = () => {
    const newCount = clickCount + 1
    setClickCount(newCount)

    if (newCount >= 8) {
      setShowNetworkOptions(!showNetworkOptions)
      setClickCount(0)
      console.log("网络选项已切换:", !showNetworkOptions)
    }
  }

  // 重置点击计数器（如果点击间隔超过3秒）
  useEffect(() => {
    if (clickCount > 0) {
      const timer = setTimeout(() => {
        setClickCount(0)
      }, 3000)

      return () => clearTimeout(timer)
    }
  }, [clickCount])

  const onConfirm = () => {
    setShowErrorResult(false)
    navigate("/login/network/error")
  }

  const closeModal = () => {
    setShowErrorResult(false)
  }

  return (
    <LoginContainer>
      <Box
        sx={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          position: "absolute",
          right: 10,
          top: 10,
          zIndex: 100,
        }}
      >
        <SwitchLang selectStyle={{ width: "auto", padding: "0 4px", fontWeight: 400, fontSize: 12 }} />
        <Box
          style={{ display: "flex", alignItems: "center", marginLeft: 15, cursor: "pointer" }}
          onClick={useStopPropagation(toggle)}
        >
          <HelpIcon style={{ width: 16, height: 16 }} />
          <Box component="span" ml={5} fontSize={12} color="#666">
            {t("帮助")}
          </Box>
        </Box>
      </Box>
      <DragHeaderBar />
      <Box m="90px 0 20px">
        <Box fontSize={20} color="rgba(51, 51, 51, 1)" onClick={handleTitleClick}>
          {t("企业号登录")}
        </Box>
        <Box mt={14} fontSize={14} color="rgba(102, 102, 102, 1)">
          {t("请输入您企业专属的企业号或IP/域名")}
        </Box>
        {showNetworkOptions && (
          <Box>
            <Box mt={14} fontSize={14}>
              <SelectOption
                isSelect={selectedNavVersion === navVersion.NAV2}
                onClick={() => onChangeNavVersion(navVersion.NAV2)}
              >
                nav2.0
              </SelectOption>
              <SelectOption
                isSelect={selectedNavVersion === navVersion.NAV3}
                onClick={() => onChangeNavVersion(navVersion.NAV3)}
              >
                nav3.0
              </SelectOption>
            </Box>
            <Box mt={14} fontSize={14}>
              {networkTypeOptions.map((option) => (
                <SelectOption
                  key={option.value}
                  isSelect={selectedNetworkType === option.value}
                  onClick={() => onChangeNetworkType(option.value)}
                >
                  {option.label}
                </SelectOption>
              ))}
            </Box>
          </Box>
        )}

        <Box mt={40} fontSize={14}>
          <SelectOption isSelect={isCompanyAccount} onClick={() => onChangeMethod(selectTYpe.COMPANY)}>
            {t("企业号")}
          </SelectOption>
          <SelectOption isSelect={!isCompanyAccount} onClick={() => onChangeMethod(selectTYpe.IP)}>
            {t("IP/域名")}
          </SelectOption>
        </Box>

        {isCompanyAccount ? (
          <InputBox sx={{ marginTop: 20 }}>
            <FormInput
              value={account}
              placeholder={t("请输入企业号")}
              onChange={(val) => {
                if (!val || val === val.replace(/[^a-zA-Z0-9]/g, "")) {
                  setAccount(val)
                }
              }}
            />
          </InputBox>
        ) : (
          <Grid container mt={20} alignItems="center">
            <Grid flex={1}>
              <InputBox>
                <FormInput value={account} placeholder={t("IP/域名")} onChange={setAccount} />
              </InputBox>
            </Grid>
            <Grid m="0 5px">:</Grid>
            <Grid xs={4}>
              <InputBox>
                <FormInput allowClear={false} value={port} placeholder={t("端口号")} onChange={setPort} />
              </InputBox>
            </Grid>
          </Grid>
        )}

        <Button
          disabled={!account || (!isCompanyAccount && !port) || loading}
          onClick={onSubmit}
          sx={{ marginTop: 40, color: "#fff" }}
        >
          {t("加入")}
        </Button>
      </Box>
      <ProxyModal toggleModal={setIsOpenNetWorkModal} />
      {showErrorResult && (
        <ConfirmationModal
          title={t("提示")}
          width={310}
          confirmText={t("异常详情")}
          onConfirm={onConfirm}
          onCancel={closeModal}
        >
          {t("网络请求发送失败，请检查网络代理")}
        </ConfirmationModal>
      )}
      {showModal && <HelpModal onClose={toggle} />}
      {loading && <Loading />}
      <Toasts />
    </LoginContainer>
  )
}

export default LoginNetwork
