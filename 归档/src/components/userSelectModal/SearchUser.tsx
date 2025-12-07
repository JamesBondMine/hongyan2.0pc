import { type CSSProperties, type FC, useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"
import { Virtuoso } from "react-virtuoso"

import { Checkbox, EntityAvatar } from "~/components"
import { User } from "~/entities"
import { SvgIcon } from "~/icons"
import { Box } from "~/system"
import { matchString } from "~/utils"

interface SearchUserProps {
  title?: string
  loading?: boolean
  type?: "selectMember" | "deleteMember" | "selectMemberAndGroup"
  searchValue?: string
  users: User[]
  selectAllList: Map<string | number, User>
  defaultSelect?: Map<string | number, User>
  style?: CSSProperties
  isShowDefaultSelect?: boolean
  onChange?: (addSelectList: User[], deleteSelectList: User[]) => void
}

export const SearchUser: FC<SearchUserProps> = ({
  users = [],
  loading,
  title,
  type,
  searchValue = "",
  selectAllList,
  defaultSelect = new Map(),
  style,
  isShowDefaultSelect = true,
  onChange,
}) => {
  const { t } = useTranslation()

  const [list, setList] = useState<User[]>([])

  const selectList = useMemo(() => list.filter((i) => selectAllList.has(i.id)), [list, selectAllList])
  const disabledSelectList = useMemo(() => list.filter((i) => defaultSelect.has(i.id)), [list, defaultSelect])

  useEffect(() => {
    let showList = users

    if (!isShowDefaultSelect) {
      showList = users.filter((i) => !defaultSelect.has(i.id))
    }

    if (type === "deleteMember") {
      setList(showList)

      return
    }

    if (searchValue.length > 0) {
      setList(
        showList.filter(
          (item) =>
            matchString(item.remarks, searchValue) ||
            matchString(item.nickname, searchValue) ||
            matchString(item.username, searchValue),
        ),
      )
    } else {
      setList([])
    }
  }, [searchValue, users.length, type])

  const onSelectItem = (item: User) => {
    if (defaultSelect?.has(item.id)) {
      return
    }

    if (selectAllList.has(item.id)) {
      onChange?.([], [item])
    } else {
      onChange?.([item], [])
    }
  }

  const onClickCheckbox = (_: unknown, checked: boolean) => {
    if (checked) {
      onChange?.(
        [],
        selectList.filter((item) => !defaultSelect.has(item.id)),
      )
    } else {
      onChange?.(
        list.filter((item) => !selectAllList.has(item.id)),
        [],
      )
    }
  }

  return (
    <div style={{ display: "flex", flex: 1, flexDirection: "column", ...style }}>
      <Box
        p="10px 15px"
        fontSize={14}
        bgcolor="usersSelectionModal.background"
        display="flex"
        alignItems="center"
        justifyContent="space-between"
      >
        <Box color="common.foreground" component="span">
          {title || t("邀请好友")}
        </Box>
        {loading ? (
          <Box sx={{ display: "inline-flex" }} component="span" color="common.foreground">
            <SvgIcon spin size={12} type="icon-loading" />
          </Box>
        ) : (
          list.length > 0 && (
            <Box color="text.foreground" component="span" display="inline-flex" alignItems="center">
              {t("全选")}
              <Checkbox
                ml={10}
                checked={list.length > 0 ? list.length === selectList.length : false}
                disabled={list.length > 0 ? list.length === disabledSelectList.length : true}
                onClick={onClickCheckbox}
              />
            </Box>
          )
        )}
      </Box>
      <Box flex={1}>
        {list.length > 0 ? (
          <Virtuoso
            style={{ height: "100%" }}
            defaultItemHeight={50}
            data={list}
            itemContent={(_, item) => (
              <div className="user-select-modal-user" key={item.id} onClick={() => onSelectItem(item)}>
                <div className="user-select-modal-user__bd">
                  <EntityAvatar whetherDisplayOnlineStatus={false} entity={item} size={39} />
                  <Box component="span" color="common.foreground" className="user-select-modal-user__bd-name">
                    {item.remarks || item.nickname || item.username}
                  </Box>
                </div>
                <Checkbox checked={selectAllList.has(item.id)} disabled={defaultSelect.has(item.id)} />
              </div>
            )}
          />
        ) : (
          <Box textAlign="center" fontSize={14} py={20}>
            {t("全局搜索结果为空提示语句")}
          </Box>
        )}
      </Box>
    </div>
  )
}
