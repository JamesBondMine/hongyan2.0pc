import { useToggle } from "ahooks"
import { useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"

import { Loading } from "~/App/Login/CorporateNumber/Loading"
import NetworkDetectionModal from "~/App/Popup/NetworkDetectionModal"
import { Modal, CustomSelect, StyledOption, Button } from "~/components"
import NewFormInput from "~/components/NewFormInput"
import { useFlashToast, useStopPropagation } from "~/hooks"
import { Grid, Box } from "~/system"
import { saveProxyConfig, getProxyConfig, testProxy } from "~/utils/systemConfig"

import { ReactComponent as NetworkIcon } from "../assets/icon-network.svg"
import { ReactComponent as NetworkSpeedIcon } from "../assets/icon-networkSpeed.svg"

interface INetworkModalProps {
  toggleModal: (status: boolean) => void
}
export default function ProxyToggle(props: INetworkModalProps) {
  const { t } = useTranslation()
  const [showModal, { toggle }] = useToggle(false)
  const [networkDetection, { toggle: toggleNetworkDetection }] = useToggle(false)

  useEffect(() => {
    props.toggleModal(showModal || networkDetection)
  }, [showModal, networkDetection])

  return (
    <Grid>
      <Box
        width={200}
        sx={{
          position: "absolute",
          zIndex: 100,
          bottom: 20,
          right: "50%",
          transform: "translateX(50%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Box style={{ display: "flex", alignItems: "center", cursor: "pointer" }}>
          <NetworkIcon />
          <Box component="span" ml={5} fontSize={12} color="#666" onClick={useStopPropagation(toggle)}>
            {t("网络")}
          </Box>
        </Box>
        {/*       <Box component="span" mx={5} fontSize={12} color="#E6E6E6">
          |
        </Box>
        <Box style={{ display: "flex", alignItems: "center", cursor: "pointer" }}>
          <NetworkSpeedIcon />
          <Box component="span" ml={5} fontSize={12} color="#666" onClick={useStopPropagation(toggleNetworkDetection)}>
            {t("网络检测")}
          </Box>
        </Box>*/}
      </Box>
      {showModal && <ProxyModal onClose={toggle} />}
      {networkDetection && <NetworkDetectionModal onCancel={toggleNetworkDetection} />}
    </Grid>
  )
}
interface IProxyModalProps {
  onClose(): void
}
function ProxyModal(props: IProxyModalProps) {
  const { onClose } = props
  const { t } = useTranslation()
  const flashToast = useFlashToast()

  const [proxyType, setProxyType] = useState("PROXY_UN")

  const [path, setPath] = useState("")
  const [port, setPort] = useState("")
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [testLoading, setTestLoading] = useState<boolean>(false)

  // 上一次数据
  const [previousProxyData, setPreviousProxyData] = useState({
    proxyType: "PROXY_UN",
    path: "",
    port: "",
    username: "",
    password: "",
  })
  // 监听输入框是否激活状态
  const [isInputActive, setIsInputActive] = useState({
    linkFocus: false,
    usernameFocus: false,
  })

  const saveStatus = useMemo(() => {
    if (proxyType === "PROXY_UN") {
      return true
    }

    return !!(path && port)
  }, [proxyType, path, port])
  const disabledAll = useMemo(() => {
    return proxyType === "PROXY_UN"
  }, [proxyType])
  const disabledUsername = useMemo(() => {
    return ["PROXY_SOCKS5", "PROXY_UN"].includes(proxyType)
  }, [proxyType])
  useEffect(() => {
    getProxyConfigData()
  }, [])
  function handleProxyTypeChange(event: any, value: any) {
    function resetPrevSaveData() {
      const { path, port, username, password } = previousProxyData
      setPath(path)
      setPort(port)
      setUsername(username)
      setPassword(password)
    }
    switch (value) {
      case "PROXY_UN": {
        setPath("")
        setPort("")
        setUsername("")
        setPassword("")
        break
      }

      case "PROXY_HTTP": {
        if (proxyType === "PROXY_UN") {
          resetPrevSaveData()
        }

        break
      }
      case "PROXY_SOCKS5": {
        if (proxyType === "PROXY_UN") {
          resetPrevSaveData()
        }

        setUsername("")
        setPassword("")

        break
      }

      default: {
        console.error("为什么会没代理类型?")
        break
      }
    }
    setProxyType(value)
  }

  async function getProxyConfigData() {
    try {
      const res = await getProxyConfig()

      if (res) {
        const { proxyType, path, port, username, password } = res
        setProxyType(proxyType)
        setPath(path)
        setPort(port)
        setUsername(username)
        setPassword(password)
        setPreviousProxyData(res)
      }
    } catch (e) {
      console.log(e)
    }
  }
  async function save(isClose = true) {
    if (proxyType === "PROXY_UN") {
      // 使用系统代理
      await saveProxyConfig({
        proxyType,
      })
    } else {
      if (!saveStatus) {
        return
      }

      const res = await testLink()

      if (!res) {
        return
      }

      const pragmas = { proxyType, path, port, username: "", password: "" }

      if (proxyType === "PROXY_HTTP") {
        pragmas.username = username
        pragmas.password = password
      }

      // 使用代理
      await saveProxyConfig(pragmas)
    }

    if (isClose) {
      onClose()
    }
  }

  // 测试链接
  async function testLink() {
    try {
      setTestLoading(true)

      const pragmas = { proxyType, path, port, username: "", password: "" }

      if (proxyType === "PROXY_HTTP") {
        pragmas.username = username
        pragmas.password = password
      }

      const res = await testProxy(pragmas)

      if (res) {
        flashToast(t("校验通过"))

        return true
      } else {
        flashToast(t("访问失败，请检查网络设置"))

        return false
      }
    } catch (error) {
      console.error("请求发生错误：", error)
      flashToast(t("访问失败，请检查网络设置"))

      return false
    } finally {
      setTestLoading(false)
    }
  }

  // 取消
  function cancel() {
    onClose()
    saveProxyConfig(previousProxyData)
  }

  // 监听输入框激活状态
  function focusInput(type: string) {
    setIsInputActive((prevState) => ({ ...prevState, [type]: true }))
  }

  function blurInput(type: string) {
    setIsInputActive((prevState) => ({ ...prevState, [type]: false }))
  }

  const inputContainerStyle = {
    border: "1px solid #E6E6E6",
    borderRadius: 8,
    overflow: "hidden",
    backgroundColor: !disabledAll ? "white" : "#EFF0F1",
  }
  const inputBoxStyle = {
    height: 30,
    borderWidth: 0,
    borderRadius: 0,
    backgroundColor: !disabledAll ? "white" : "#EFF0F1",
  }

  const inputSocksContainerStyle = {
    ...inputContainerStyle,
    backgroundColor: !disabledUsername ? "white" : "#EFF0F1",
    borderColor: isInputActive.usernameFocus ? "#4791FF" : "#E6E6E6",
  }
  const inputHTTPContainerStyle = {
    ...inputContainerStyle,
    borderColor: isInputActive.linkFocus ? "#4791FF" : "#E6E6E6",
  }
  const inputSocksBoxStyle = { ...inputBoxStyle, backgroundColor: !disabledUsername ? "white" : "#EFF0F1" }

  return (
    <Modal
      placementX="CENTER"
      placementY="MIDDLE"
      style={{
        left: "50%",
        top: "50%",
        width: 320,
        maxWidth: "90%",
        overflowY: "hidden",
      }}
      stopPropagation={false}
      onClickAway={cancel}
    >
      <Box my={20} mx={0}>
        <Box component={"h1"} textAlign={"center"} my={0} color={"#333"} sx={{ fontSize: "16px", lineHeight: "22px" }}>
          {t("网络")}
        </Box>
        <Box sx={{ width: "100%", color: "#999" }}>
          <Grid container color={"#333"} flexDirection={"column"} mt={10}>
            <Box mx={12}>
              <Box sx={{ fontSize: "12px", lineHeight: "22px", marginBottom: "8px" }}>{t("代理类型")}</Box>
              <Box>
                <CustomSelect
                  style={{ width: "100%", fontSize: "14px", borderRadius: 8, height: 32 }}
                  value={proxyType}
                  onChange={handleProxyTypeChange}
                >
                  <StyledOption style={{ width: "264px", fontSize: "14px" }} value="PROXY_UN">
                    {t("使用系统代理")}
                  </StyledOption>
                  <StyledOption style={{ width: "264px", fontSize: "14px" }} value="PROXY_HTTP">
                    {t("使用HTTP代理")}
                  </StyledOption>
                  <StyledOption style={{ width: "264px", fontSize: "14px" }} value="PROXY_SOCKS5">
                    {t("socks5")}
                  </StyledOption>
                </CustomSelect>
              </Box>
            </Box>
            <Box mt={16} mx={12}>
              <Grid
                container
                justifyContent="space-between"
                alignItems="center"
                sx={{ fontSize: "12px", lineHeight: "22px", marginBottom: "8px" }}
              >
                <Box>
                  <Box component={"span"} color={"#F81205"}>
                    *
                  </Box>
                  <span>{t("链接")}</span>
                </Box>

                {!disabledAll && (
                  <Box color="#4791FF" sx={{ cursor: "pointer" }} onClick={testLink}>
                    {t("测试")}
                  </Box>
                )}
              </Grid>
              <Box sx={inputHTTPContainerStyle}>
                <NewFormInput
                  boxStyle={inputBoxStyle}
                  style={{ height: 22 }}
                  placeholder={t("地址")}
                  disabled={disabledAll}
                  value={path}
                  onChange={setPath}
                  onFocus={() => focusInput("linkFocus")}
                  onBlur={() => blurInput("linkFocus")}
                />
                <Box mx={12} sx={{ height: "1px", backgroundColor: "#E6E6E6" }} />
                <NewFormInput
                  boxStyle={inputBoxStyle}
                  placeholder={t("端口")}
                  disabled={disabledAll}
                  value={port}
                  onChange={setPort}
                  onFocus={() => focusInput("linkFocus")}
                  onBlur={() => blurInput("linkFocus")}
                />
              </Box>
            </Box>

            <Box mt={16} mx={12}>
              <Grid
                container
                justifyContent="space-between"
                alignItems="center"
                sx={{ fontSize: "12px", lineHeight: "22px", marginBottom: "8px" }}
              >
                <Box>{t("凭证(选填)")}</Box>
              </Grid>
              <Box sx={inputSocksContainerStyle}>
                <NewFormInput
                  boxStyle={inputSocksBoxStyle}
                  style={{ height: 22 }}
                  placeholder={t("用户名")}
                  disabled={disabledAll || disabledUsername}
                  value={username}
                  onChange={setUsername}
                  onFocus={() => focusInput("usernameFocus")}
                  onBlur={() => blurInput("usernameFocus")}
                />
                <Box mx={12} sx={{ height: "1px", backgroundColor: "#E6E6E6" }} />
                <NewFormInput
                  boxStyle={inputSocksBoxStyle}
                  type={disabledAll || disabledUsername ? "text" : "password"}
                  placeholder={t("密码")}
                  disabled={disabledAll || disabledUsername}
                  value={password}
                  onChange={setPassword}
                  onFocus={() => focusInput("usernameFocus")}
                  onBlur={() => blurInput("usernameFocus")}
                />
              </Box>
            </Box>
          </Grid>
        </Box>

        <Grid container justifyContent="space-between" mx={12} mt={24}>
          <Button sx={{ width: "122px", height: "36px" }} color="SECONDARY" onClick={cancel}>
            {t("取消")}
          </Button>
          <Button sx={{ width: "122px", height: "36px" }} color="PRIMARY" disabled={!saveStatus} onClick={() => save()}>
            {t("完成")}
          </Button>
        </Grid>
        {testLoading && <Loading />}
      </Box>
    </Modal>
  )
}
