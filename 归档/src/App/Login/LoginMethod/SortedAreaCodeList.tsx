import React, { useCallback, useEffect, useMemo, useRef } from "react"
import { useTranslation } from "react-i18next"
import { GroupedVirtuoso, VirtuosoHandle } from "react-virtuoso"
import Storage from "store"

import { TInternationalAreaCode, sortedAndGroupedAreaCodes } from "~/data/internationalAreaCode"
import { useAreaCode, useSetAreaCode } from "~/hooks"
import { Grid, Popup, PopupAnchor } from "~/system"

import { AREA_CODE } from "../authConfig"

export type TSortedAreaCodeList = {
  anchor?: PopupAnchor
  // 设置锚定点的函数（仅取消设置）
  setAnchor(value: undefined): void
  Signup?: boolean
} & Omit<React.ComponentProps<typeof Popup>, keyof PopupAnchor | "children">

// 包装的国家区号列表项
const MemoedVirtuosoItem = React.memo((data: { item: TInternationalAreaCode; areaCode: string }) => {
  const { item, areaCode } = data

  const { t } = useTranslation()
  const setAreaCode = useSetAreaCode()
  const onClick = useCallback(() => {
    Storage.set(AREA_CODE, item.prefix)
    setAreaCode(String(item.prefix))
  }, [item, setAreaCode])

  // 国家区号列表项
  return (
    <Grid
      container
      onClick={onClick}
      bgcolor={areaCode === item.prefix ? "#F0F6FF" : ""}
      color={areaCode === item.prefix ? "primary.main" : "#333333"}
      sx={{
        cursor: "pointer",
        ":hover": {
          bgcolor: `${areaCode === item.prefix ? "#F0F6FF" : "#F5F5F5"}`,
        },
      }}
      px={24}
      py={16}
      gap={8}
    >
      <Grid width={49} fontSize={16} fontWeight={500}>
        {item.prefix}
      </Grid>
      <Grid flexGrow={1} fontSize={16} color="#333333">
        {t(item.country)}
      </Grid>
    </Grid>
  )
})

// 排序后的国家区号列表
export const SortedAreaCodeList: React.FC<TSortedAreaCodeList> = ({ anchor, setAnchor, ...popupProps }) => {
  const groupedVirtuosoRef = useRef<VirtuosoHandle>(null)

  const areaCode = useAreaCode()

  const { sortedAreaCodes, groupCounts, groups } = sortedAndGroupedAreaCodes
  const areaCodeIndex = useMemo(
    () => sortedAreaCodes.findIndex((item) => item.prefix === areaCode),
    [areaCode, sortedAreaCodes],
  )

  useEffect(() => {
    if (groupedVirtuosoRef.current) {
      groupedVirtuosoRef.current.scrollToIndex({
        index: areaCodeIndex,
      })
    }
  }, [areaCodeIndex])

  // 点击空白处关闭弹出框的回调函数
  const onClickAway = useCallback(() => setAnchor(undefined), [setAnchor])

  // 自定义渲染国家区号列表项
  const itemContentRenderer = useCallback(
    (index: number) => {
      return <MemoedVirtuosoItem key={`area-code-${index}`} item={sortedAreaCodes[index]} areaCode={areaCode} />
    },
    [areaCode, sortedAreaCodes],
  )

  return (
    <Popup
      display="flex"
      width={404}
      height={264}
      boxSizing="border-box"
      borderColor="sendFilePicker.borderColor"
      borderRadius={14}
      boxShadow="0px 2px 8px rgba(0, 0, 0, 0.15)"
      typography="fileMessageFragmentFileSize"
      bgcolor="sendFilePicker.background"
      anchorX={anchor?.anchorX || 0}
      anchorY={anchor?.anchorY || 0}
      offsetY={54}
      placementX="LEFT"
      placementY="BOTTOM"
      style={{ display: anchor ? undefined : "none" }} // 仅隐藏以防止 unmount 导致的重新渲染影响性能
      onClickAway={onClickAway}
      {...popupProps}
    >
      <Grid width={404} height={264} py={12} overflow="auto" position="relative">
        <GroupedVirtuoso
          ref={groupedVirtuosoRef}
          groupCounts={groupCounts}
          initialTopMostItemIndex={areaCodeIndex}
          groupContent={(index) => {
            return (
              <Grid px={24} py={12} bgcolor="#FFFFFF" fontSize={16} color="text.foreground">
                {groups[index]}
              </Grid>
            )
          }}
          itemContent={itemContentRenderer}
        />
      </Grid>
    </Popup>
  )
}
