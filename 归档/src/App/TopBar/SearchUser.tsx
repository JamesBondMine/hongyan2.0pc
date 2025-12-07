import React, { useCallback, useState } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router"

import { MobileActionTitle } from "~/components/MobileActionTitle"
import { useFlashToast, useSearchUsersResult, useUnsetUsersSearchResultIds } from "~/hooks"
import { users } from "~/services"
import { Box, Grid } from "~/system"
import { useTheme } from "~/theme"
import { isShowErrorMessage } from "~/utils/service"

import { ReactComponent as FriendSearchIcon } from "./assets/icon-user.svg"
import Input from "./Input"
import { SearchUserResultListItem } from "./SearchUserResultListItem"

export const SmallScreenToolBarSearchUser = () => {
  const { theme } = useTheme()

  const [value, setValue] = useState<string>("")
  const [isSelf, setIsSelf] = useState(false)

  const navigator = useNavigate()
  const { t } = useTranslation()
  const unsetUsersSearchResultIds = useUnsetUsersSearchResultIds()
  const searchUsersResult = useSearchUsersResult()
  const flashToast = useFlashToast()

  const onSearchUsers = useCallback(() => {
    if (!value) {
      unsetUsersSearchResultIds()

      return
    }

    users
      .searchUsersByKeyword(value)
      .then((res) => {
        if (res === "self") {
          setIsSelf(true)
        } else {
          setIsSelf(false)
        }
      })
      .catch((error: any) => {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }
      })
  }, [unsetUsersSearchResultIds, value, flashToast])

  return (
    <Grid id="layout-view" container flexDirection="column" flexWrap="nowrap" flexGrow={1} overflow="hidden">
      <MobileActionTitle
        title={t("添加好友")}
        isShowBack={true}
        onBack={() => {
          navigator(-1)
          unsetUsersSearchResultIds()
        }}
      />
      <Grid px={16} py={10}>
        <Input
          prefix={<FriendSearchIcon className="icon-search" />}
          value={value}
          onChange={(e) => {
            setValue(e)

            if (e === "") {
              unsetUsersSearchResultIds()
            }
          }}
          onEnter={onSearchUsers}
          placeholder={t("用户搜索占位符")}
          style={{
            "& .icon-search *": {
              fill: theme.palette.mode === "dark" ? "#BCBDC2" : "#999999",
            },
          }}
        />
      </Grid>
      {searchUsersResult && (
        <Box px={16}>
          {searchUsersResult.length ? (
            searchUsersResult.map((user) => <SearchUserResultListItem key={user.id} user={user} setValue={setValue} />)
          ) : (
            <>
              <Box
                marginTop={40}
                fontSize={14}
                lineHeight="16px"
                textAlign="center"
                color={theme.palette.mode === "dark" ? "#fff" : "#666"}
              >
                {isSelf ? t("这是你自己的账号哦~") : t("该用户不存在～")}
              </Box>
              {!isSelf && (
                <Box
                  margin="14px auto 0"
                  fontSize={12}
                  lineHeight="17px"
                  textAlign="center"
                  color={theme.palette.mode === "dark" ? "#fff" : "#999"}
                >
                  {t("该用户不存在～副标题")}
                </Box>
              )}
            </>
          )}
        </Box>
      )}
    </Grid>
  )
}
