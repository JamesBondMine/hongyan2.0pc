import { styled } from "@mui/system"
import { useClickAway } from "ahooks"
import { useState, useEffect, useRef } from "react"
import type { FC, ChangeEvent, CSSProperties, InputHTMLAttributes } from "react"
import { useTranslation } from "react-i18next"
import Storage from "store"

import { Input, InputBox } from "~/App/Login/components"
import { OssStorage } from "~/constant"
import { useStopPropagation } from "~/hooks"
import { EUsernameType } from "~/services/api"
import { Box } from "~/system"
import { deleteLoginAndUserConfig, getLoginConfigDBByLoginNetworkAll } from "~/utils"

import { ReactComponent as ArrowInputIcon } from "../../assets/bottom.svg"
import { ReactComponent as ClearInputIcon } from "../../assets/close.svg"

export interface LoginUserConfig {
  loginNetwork: string
  loginAccount: string
  password: string
}

interface UserNameInputProps {
  showSelectUser?: boolean
  value?: string
  onChange?: (value: string) => void
  onClear?: () => void
  onSelectUser?: (value: LoginUserConfig) => void
  onDeleteUser?: (value: LoginUserConfig) => void
  placeholder?: string
  maxLength?: number
  style?: CSSProperties
  inputProps?: InputHTMLAttributes<HTMLInputElement>
}

const SelectUserName = styled("div")({
  position: "absolute",
  top: "110%",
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

const SelectUserNameItem = styled("div")({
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

const UserNameInput: FC<UserNameInputProps> = ({
  style,
  showSelectUser,
  inputProps,
  placeholder,
  maxLength,
  value,
  onChange,
  onClear,
  onDeleteUser,
  onSelectUser,
}) => {
  const serviceId = Storage.get(OssStorage.CORPORATE_NUMBER)
  const { t } = useTranslation()

  const userListRef = useRef<HTMLDivElement>(null)
  const [showArrow, setShowArrow] = useState(false)
  const [userNameList, setUserNameList] = useState<any>([])

  useEffect(() => {
    getLoginAccount()
  }, [])

  useClickAway(() => {
    setShowArrow(false)
  }, [userListRef])

  const openShowArrow = useStopPropagation(() => setShowArrow(true))

  const getLoginAccount = async () => {
    try {
      const result: any[] | undefined = await getLoginConfigDBByLoginNetworkAll({
        loginType: EUsernameType.ACCOUNT,
        loginNetwork: serviceId,
      })

      if (result?.length) {
        const lists = result.filter((item: any) => !!item.loginAccount)

        setUserNameList(lists)
      }
    } catch (e) {
      console.log(e)
    }
  }

  const onClickClear = () => {
    onChange?.("")
    onClear?.()
  }

  const onChangeInput = (e: ChangeEvent<HTMLInputElement>) => {
    onChange?.(e.target.value || "")
  }

  const onSelectUserItem = (item: LoginUserConfig) => {
    setShowArrow(false)
    onChange?.(item.loginAccount)
    onSelectUser?.(item)
  }

  const onDeleteUserList = async (item: LoginUserConfig) => {
    await deleteLoginAndUserConfig({ loginNetwork: item.loginNetwork, loginAccount: item.loginAccount })
    getLoginAccount()
    setShowArrow(false)
    onDeleteUser?.(item)
  }

  return (
    <Box position="relative">
      <InputBox style={style}>
        <Box flex={1}>
          <Input
            value={value}
            onChange={onChangeInput}
            placeholder={placeholder}
            maxLength={maxLength}
            {...inputProps}
          />
        </Box>
        {value && value.length > 0 && (
          <ClearInputIcon onClick={onClickClear} style={{ width: 16, height: 16, cursor: "pointer" }} />
        )}
        {showSelectUser && userNameList?.length > 0 && (
          <ArrowInputIcon
            onClick={openShowArrow}
            style={{ width: 16, height: 16, marginLeft: 8, cursor: "pointer", color: "#BCBDC2" }}
          />
        )}
      </InputBox>
      {showArrow && (
        <SelectUserName ref={userListRef}>
          {userNameList?.map((item: any) => (
            <SelectUserNameItem key={item.id} onClick={() => onSelectUserItem(item)}>
              <Box flex={1}>{item.loginAccount}</Box>
              <ClearInputIcon
                onClick={(event: any) => {
                  event.stopPropagation()
                  onDeleteUserList(item)
                }}
                style={{ width: 16, height: 16, cursor: "pointer" }}
              />
            </SelectUserNameItem>
          ))}
        </SelectUserName>
      )}
    </Box>
  )
}

export default UserNameInput
