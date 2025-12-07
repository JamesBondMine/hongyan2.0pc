import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { emitUserCardChangeEventListener } from "~/App/Panel/friendGroups/event"
import { Divider } from "~/components"
import { CustomSelect, StyledOption } from "~/components/Select"
import type { User } from "~/entities"
import {
  useDefaultGroupings,
  useIsMobile,
  useStopPropagation,
  useUnsetFriendProfileDialog,
  useUpdateRemarksDescription,
  useUpdateUserGrouping,
} from "~/hooks"
import { useFriendGroupList } from "~/stores/friendGroups"
import { Grid, TextArea } from "~/system"
import { useTheme } from "~/theme"

/**
 * 备注和描述属性
 */
export type UserDialogRemarksDescriptionProps = {
  // 用户 entity
  user: User
}

export const UserDialogRemarksDescription: React.FC<UserDialogRemarksDescriptionProps> = ({ user }) => {
  const { t } = useTranslation()
  const { theme } = useTheme()
  const unsetFriendProfileDialog = useUnsetFriendProfileDialog()
  const updateUserGrouping = useUpdateUserGrouping()
  const defaultGroupings = useDefaultGroupings()

  const friendGroupsList = useFriendGroupList()

  const defaultValue = user?.ugUuid ?? defaultGroupings
  const [value, setValue] = useState<string>(defaultValue as string)
  const [remarks, setRemarks] = useState("")
  const [description, setDescription] = useState(user.description || "")
  const isMobile = useIsMobile()
  // 备注
  const remarksRef = useRef<HTMLTextAreaElement | null>(null)
  const onRemarks = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => setRemarks(e.target.value), [])

  // 描述
  const descriptionRef = useRef<HTMLTextAreaElement | null>(null)
  const onDescription = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => setDescription(e.target.value), [])
  const updateRemarksDescription = useUpdateRemarksDescription()

  // 失去焦点触发更新
  const onUpdateRemarksDescriptionBlur = useCallback(async () => {
    // 只需要单纯的更新 用户信息就行，群成员，每次打开短链接从新获取新的
    const remarksTEXT = remarks.replace(/'/g, "") ?? ""
    updateRemarksDescription(user.id, remarksTEXT, description)
  }, [description, remarks, updateRemarksDescription, user.id])

  // 回车触发更新
  const handleTextAreaKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter") {
      event.preventDefault()

      if (remarksRef.current) {
        remarksRef.current.blur()
      }

      if (descriptionRef.current) {
        descriptionRef.current.blur()
      }
    }
  }

  // 分组列表
  useEffect(() => {
    if (user) {
      const { remarks, description } = user

      setRemarks(remarks || "")
      setDescription(description || "")
      setValue(defaultValue as string)
    }
  }, [defaultValue, user])

  // 强行修正, 防止不存在的分组
  const friendGroupValue = useMemo(() => {
    const group = friendGroupsList?.find((item) => item.ugUuid === value)

    if (group) {
      return value
    }

    return defaultGroupings
  }, [value])

  const handleChange = useStopPropagation(async (_e, newValue) => {
    if (!newValue) return

    await updateUserGrouping({
      uguUgUuid: newValue,
      uguUserUid: user.id as string,
      data: { ugUuid: newValue },
    })

    // 更新好友卡片
    emitUserCardChangeEventListener({
      ...user,
      ugUuid: newValue,
    })

    setValue(newValue as string)
    unsetFriendProfileDialog()
  })

  return (
    <>
      <Divider my={isMobile ? 10 : 16} />
      <Grid
        container={true}
        gap={16}
        typography="friendProfileDialog"
        lineHeight={1}
        style={{ height: isMobile ? "20px" : "50px" }}
      >
        <Grid>{t("好友备注名")}</Grid>
        <TextArea
          ref={remarksRef}
          maxLength={50}
          value={remarks}
          color="common.foreground"
          onChange={onRemarks}
          onBlur={onUpdateRemarksDescriptionBlur}
          onKeyDown={handleTextAreaKeyDown}
          placeholder={t("添加好友备注名")}
          sx={{
            flexGrow: 1,
            color: theme.palette.groupSending.addTextColor,
          }}
        />
      </Grid>
      <Divider my={isMobile ? 10 : 16} />
      <Grid container={true} gap={16} typography="friendProfileDialog">
        <Grid>{t("分组")}</Grid>
        <CustomSelect
          value={friendGroupValue}
          onChange={(e, newValue) => handleChange(e, newValue)}
          style={{
            width: isMobile ? 195 : 180,
            minWidth: "unset",
            height: 20,
            lineHeight: "20px",
            borderRadius: 4,
            backgroundColor: "groupSending.addSideBar.bgcolor",
            border: "none",
            fontSize: isMobile ? 14 : 12,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            flex: 1,
          }}
        >
          {friendGroupsList?.map((item) => {
            return (
              <StyledOption
                key={item.ugUuid}
                value={item.ugUuid}
                style={{
                  listStyleType: "none",
                  minWidth: 94,
                  fontSize: isMobile ? 14 : 12,
                }}
              >
                {item.ugName}
              </StyledOption>
            )
          })}
        </CustomSelect>
      </Grid>
      <Divider my={isMobile ? 10 : 16} />
      <Grid container={true} gap={30} height={50} typography="friendProfileDialog" lineHeight={1}>
        <Grid>{t("好友描述")}</Grid>
        <TextArea
          ref={descriptionRef}
          maxLength={200}
          value={description}
          onChange={onDescription}
          color="common.foreground"
          onBlur={onUpdateRemarksDescriptionBlur}
          onKeyDown={handleTextAreaKeyDown}
          placeholder={t("添加好友描述")}
          sx={{
            flexGrow: 1,
            color: theme.palette.groupSending.addTextColor,
          }}
        />
      </Grid>
    </>
  )
}
