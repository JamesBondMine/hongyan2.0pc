import { useCallback, useEffect, useMemo, useState } from "react"
import Storage from "store"

import { checkAreaCodeExist } from "~/data/internationalAreaCode"
import { Geometry, useAreaCode, useFlashToast, useSetAreaCode } from "~/hooks"
import { PopupAnchor } from "~/system"
import { systemLanguageList } from "~/utils"
import { getSystemConfigLanguage } from "~/utils/getSystemConfig"

import { AREA_CODE } from "../authConfig"

import { AreaCodeInput } from "./AreaCodeInput"
import { ReactComponent as AreaCodeViewIcon } from "./assets/icon-international-dialing-code.svg"
import { SortedAreaCodeList } from "./SortedAreaCodeList"

/**
 * @typedef {Object} TInternationalDialingCodeNode
 * @property {Geometry} geometry - 触发区号选择弹窗的元素的位置信息
 * @property {(prefix: string) => void} onSelectAreaCode - 选择区号后的回调函数
 */
export type TInternationalDialingCodeNode = {
  geometry: Geometry | undefined
  Signup?: boolean
}

/**
 * 区号选择组件
 * @param {TInternationalDialingCodeNode} props
 */
export const AreaCodeView: React.FC<TInternationalDialingCodeNode> = ({ geometry, Signup }) => {
  const setAreaCode = useSetAreaCode()
  const areaCode = useAreaCode()

  const [areaCodeAnchor, setAreaCodeAnchor] = useState<PopupAnchor>()
  const flashToast = useFlashToast()

  useEffect(() => {
    setPhoneCode()

    async function setPhoneCode() {
      const data = await getSystemConfigLanguage()
      console.log("系统语言", data?.content.toUpperCase())
      let str: string | undefined = ""

      if (data?.content.includes("-")) {
        const arr = data.content.split("-")
        str = arr[arr.length - 1].toUpperCase()
      } else {
        str = data?.content.toUpperCase()
      }

      if (!str) return

      const arr = systemLanguageList.filter((item) => {
        return item?.country_code_2 === str || item?.country_code_3 === str
      })

      if (arr.length) {
        setAreaCode(`+${arr[0].prefix}`)
      }
    }
  }, [])

  useEffect(() => {
    areaCode && setAreaCodeAnchor(undefined)
  }, [areaCode])

  /**
   * 打开区号选择弹窗
   */
  const onOpenSelectInternationalDialingCodeModal = useCallback(() => {
    if (areaCodeAnchor) {
      setAreaCodeAnchor(undefined)

      return
    }

    if (!geometry) {
      return
    }

    const { right: anchorX, top: anchorY } = geometry
    requestAnimationFrame(() => setAreaCodeAnchor({ anchorX, anchorY }))
  }, [areaCodeAnchor, geometry])

  //  TODO : 交互方式等待修改

  const onChangeAreaCode = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const keyword = e.currentTarget.value

      if (!checkAreaCodeExist(keyword)) {
        return flashToast("当前区号被限制或不存在")
      }

      setAreaCode(keyword)
      Storage.set(AREA_CODE, keyword)
    },
    [flashToast, setAreaCode],
  )

  return (
    <>
      <AreaCodeInput
        autoFocus
        value={areaCode}
        inputColor="#4791FF"
        isClearInputIcon={false}
        onChange={onChangeAreaCode}
        itemGridProps={{ pr: 10 }}
        gridProps={{ maxWidth: 102 }}
        gridBorderRadius="14px 0 0 14px"
        slotProps={{ input: { minLength: 1, maxLength: 5 } }}
        internationalDialingCodeNode={
          <AreaCodeViewIcon width={16} height={16} onClick={onOpenSelectInternationalDialingCodeModal} />
        }
      />

      <SortedAreaCodeList anchor={areaCodeAnchor} setAnchor={setAreaCodeAnchor} />
    </>
  )
}
