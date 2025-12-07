import { styled } from "@mui/system"
import { useClickAway } from "ahooks"
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { useStopPropagation } from "~/hooks"
import { ossClient } from "~/services/java/clients"
import { Box } from "~/system"

import { ReactComponent as ArrowBottomIcon } from "../assets/arrow-bottom.svg"
import { FormInput } from "../components"

interface IProps {
  defaultValue?: string
  onChange: (value: string) => void
}

function SelectCompanyAccount(props: IProps, ref: any) {
  const { onChange, defaultValue } = props
  const { t } = useTranslation()
  const [showArrow, setShowArrow] = useState(false)
  const [selectItem, setSelectItem] = useState("")
  const [list, setList] = useState<string[]>([])
  const openShowArrow = useStopPropagation(() => setShowArrow(true))
  const listRef = useRef<HTMLDivElement>(null)

  useImperativeHandle(
    ref,
    () => ({
      setSelectItem: (value: string) => {
        onSelectItem(value)
      },
    }),
    [],
  )

  useEffect(() => {
    fetchIp()
  }, [])

  useEffect(() => {
    if (!defaultValue && selectItem) {
      onSelectItem(selectItem)
    }
  }, [selectItem])

  useClickAway(() => {
    setShowArrow(false)
  }, [listRef])
  function onSelectItem(item: string) {
    setSelectItem(item)
    setShowArrow(false)
    onChange(item)
  }

  // 检查当前ip
  async function fetchIp() {
    try {
      const res = await ossClient.ossService.getIpIsInner()

      if (res?.ipinfo?.cnip) {
        getListData(true)
      } else {
        getListData(false)
      }
    } catch (e) {
      console.log("检查本地ip", e)
      getListData(false)
    }
  }

  function getListData(isCnIp?: boolean) {
    // let ipList: string[] = []
    // const cnIps = INNER_COMPANY_ACCOUNT.split(",")
    // const ips = INNER_FOREIGN_COMPANY_ACCOUNT.split(",")
    // if (isCnIp) {
    //   ipList = [...cnIps, ...ips]
    // } else {
    //   ipList = [...ips, ...cnIps]
    // }
    //
    // ipList = ipList.filter((item) => !!item)
    //
    // if (!selectItem) {
    //   setSelectItem((prevState) => {
    //     return prevState || ipList[0]
    //   })
    // }
    //
    // setList(ipList)
  }

  return (
    <Box position="relative" width={"100%"}>
      <Box
        style={{
          display: "flex",
          alignItems: "center",
        }}
      >
        <Box flex={1}>
          <FormInput allowClear={false} value={selectItem} placeholder={t("请输入企业号")} onChange={() => {}} />
        </Box>
        <ArrowBottomIcon
          onClick={openShowArrow}
          style={{ width: 16, height: 16, marginLeft: 8, cursor: "pointer", color: "#BCBDC2" }}
        />
      </Box>
      {showArrow && (
        <SelectListCompanyAccount ref={listRef}>
          {list.map((item, index) => (
            <SelectItem key={index} onClick={() => onSelectItem(item)}>
              {item}
            </SelectItem>
          ))}
        </SelectListCompanyAccount>
      )}
    </Box>
  )
}

export default forwardRef(SelectCompanyAccount)

const SelectListCompanyAccount = styled("div")({
  position: "absolute",
  top: "140%",
  zIndex: 100,
  left: 0,
  right: 0,
  maxHeight: 160,
  background: "#fff",
  borderRadius: 8,
  overflowX: "hidden",
  overflowY: "auto",
  boxShadow: "0px 0px 6px 0px #89898924",
})

const SelectItem = styled("div")({
  height: 40,
  padding: "0 14px",
  display: "flex",
  alignItems: "center",
  color: "#333",
  fontSize: 14,
  cursor: "pointer",
  "&:hover": {
    background: "#E8E8E8",
  },
})
