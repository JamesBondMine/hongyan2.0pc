import { useClickAway } from "ahooks"
import React, { useState, useRef, type FC, type ChangeEvent, type CSSProperties } from "react"
import { useTranslation } from "react-i18next"
import { GroupedVirtuoso } from "react-virtuoso"
import Storage from "store"

import { AREA_CODE } from "~/App/Login/authConfig"
import FormInput from "~/App/Login/components/FormInput"
import { sortedAndGroupedAreaCodes } from "~/data/internationalAreaCode"
import { useStopPropagation } from "~/hooks"
import { Box, Grid } from "~/system"

import { ReactComponent as ArrowInputIcon } from "../assets/bottom.svg"

import { InputBox } from "./style"

interface PhoneInputProps {
  areaCode: string
  value: string
  isSendingCode?: boolean
  onChange: (value: string) => void
  onClear?: () => void
  onChangeArea: (value: string) => void
  style?: CSSProperties
}

const PhoneInput: FC<PhoneInputProps> = ({
  value,
  isSendingCode,
  onChange,
  onClear,
  onChangeArea,
  areaCode,
  style,
}) => {
  const { sortedAreaCodes, groupCounts, groups } = sortedAndGroupedAreaCodes

  const { t } = useTranslation()

  const areaRef = useRef(null)
  const [show, setShow] = useState(false)

  useClickAway(() => {
    setShow(false)
  }, [areaRef])

  const onClickArea = (item: { prefix: string }) => {
    Storage.set(AREA_CODE, item.prefix)
    setShow(false)

    if (areaCode !== item.prefix) {
      onChangeArea?.(item.prefix)
      // areaCode变更，清空手机号
      onChange?.("")
    }
  }

  const openSelectArea = () => {
    if (isSendingCode) {
      return
    }

    setShow(true)
  }

  return (
    <Box position="relative" sx={style}>
      <Box>
        <InputBox>
          <Box
            sx={{
              ".disabled-box,.disabled-box input": {
                cursor: "not-allowed",
              },
            }}
          >
            <Box
              color="primary.main"
              className={isSendingCode ? "disabled-box" : ""}
              sx={{
                height: "100%",
                position: "relative",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "0 10px 0 0",
                marginRight: 10,
                boxSizing: "border-box",
                color: "#4791FF",
                borderRight: "1px solid #d9d9d9",
                cursor: "pointer",
              }}
              onClick={useStopPropagation(openSelectArea)}
            >
              <Box
                sx={{ fontSize: 14, paddingRight: 5, lineHeight: 1, marginRight: 10, borderRight: "1px solid #4791FF" }}
              >
                {areaCode}
              </Box>
              <ArrowInputIcon />
            </Box>
          </Box>

          <FormInput
            style={{ cursor: isSendingCode ? "not-allowed" : "initial" }}
            className={isSendingCode ? "disabled-box" : ""}
            disabled={isSendingCode}
            value={value}
            onChange={onChange}
            onClear={onClear}
            placeholder={t("请输入手机号")}
            maxLength={15}
          />
        </InputBox>
      </Box>
      {show && (
        <Box
          ref={areaRef}
          position="absolute"
          left={0}
          right={0}
          sx={{
            background: "#fff",
            height: 250,
            zIndex: 100,
            top: "110%",
            borderRadius: 10,
            overflow: "hidden",
            boxShadow: "0px 0px 6px 0px #89898924",
            "& *::-webkit-scrollbar": {
              height: 6,
              width: 6,
            },
            "& *::-webkit-scrollbar-thumb": {
              background: "rgba(0, 0, 0, 0.15)",
              borderRadius: 2,
              boxShadow: "inset 0 0 6px rgba(0, 0, 0, 0.2)",
            },
            "& *::-webkit-scrollbar-thumb:hover": {
              backgroundColor: "#b6b7b9",
            },
          }}
        >
          <GroupedVirtuoso
            groupCounts={groupCounts}
            initialTopMostItemIndex={sortedAreaCodes.findIndex((item) => item.prefix === areaCode)}
            groupContent={(index) => {
              return (
                <Grid px={24} py={12} bgcolor="#FFFFFF" fontSize={14} color="text.foreground">
                  {groups[index]}
                </Grid>
              )
            }}
            itemContent={(index) => {
              const item = sortedAreaCodes[index]

              return (
                <Box
                  sx={{
                    display: "flex",
                    height: 40,
                    alignItems: "center",
                    padding: "0 24px",
                    cursor: "pointer",
                    backgroundColor: areaCode === item.prefix ? "#F0F6FF" : "",
                    ":hover": {
                      backgroundColor: `${areaCode === item.prefix ? "#F0F6FF" : "#F5F5F5"}`,
                    },
                  }}
                  onClick={() => onClickArea(item)}
                >
                  <Box
                    width={49}
                    fontSize={14}
                    fontWeight={500}
                    color={areaCode === item.prefix ? "primary.main" : "#333333"}
                  >
                    {item.prefix}
                  </Box>
                  <Box flex={1} fontSize={14} color="#333333">
                    {t(item.country)}
                  </Box>
                </Box>
              )
            }}
          />
        </Box>
      )}
    </Box>
  )
}
export default PhoneInput
