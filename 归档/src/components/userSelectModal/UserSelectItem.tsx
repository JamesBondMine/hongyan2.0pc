import { type FC, useMemo, useState } from "react"
import { Virtuoso } from "react-virtuoso"

import { Checkbox, EntityAvatar } from "~/components"
import { User } from "~/entities"
import { SvgIcon } from "~/icons"
import { Box } from "~/system"

interface UserSelectItemProps {
  item: any
  loading?: boolean
  index?: number
  selectAllList: Map<string | number, User>
  defaultSelect?: Map<string | number, User>
  isShowDefaultSelect?: boolean
  onChange: (selectList: User[], deleteList: User[]) => void
}

type MapUser = Map<string | number, User>

export const UserSelectItem: FC<UserSelectItemProps> = ({
  item,
  loading,
  index,
  selectAllList,
  defaultSelect = new Map(),
  isShowDefaultSelect = true,
  onChange,
}) => {
  const data = useMemo(() => {
    if (!item.children) return []

    if (!isShowDefaultSelect) return item.children.filter((item: User) => !defaultSelect.has(item.id))

    return item.children
  }, [defaultSelect, isShowDefaultSelect, item.children])

  const virtuosoHeight = data.length * 50 > 300 ? 300 : data.length * 50

  const [open, setOpen] = useState(index === 0 && data.length > 0)

  // 当前分组选中成员
  const currentSelectList: MapUser = useMemo(() => {
    return new Map(data.filter((item: User) => selectAllList.has(item.id)).map((item: User) => [item.id, item]))
  }, [data.length, selectAllList.size])

  // 当前分组默认选中成员
  const defaultSelectList: MapUser = useMemo(() => {
    return new Map(data.filter((item: User) => defaultSelect.has(item.id)).map((item: User) => [item.id, item]))
  }, [data.length, selectAllList.size])

  const onClickItem = () => {
    if (data.length > 0) {
      setOpen((open) => !open)
    }
  }

  const onSelectItem = (user: User) => {
    if (defaultSelect?.has(user.id)) {
      return
    }

    if (selectAllList.has(user.id)) {
      onChange?.([], [user])
    } else {
      onChange?.([user], [])
    }
  }

  const onClickCheckbox = (_: unknown, checked: boolean) => {
    if (checked) {
      onChange?.(
        [],
        [...currentSelectList.values()].filter((user: User) => !defaultSelect.has(user.id)),
      )
    } else {
      onChange?.(
        data.filter((user: User) => !currentSelectList.has(user.id)),
        [],
      )
    }
  }

  return (
    <div>
      <div className="user-select-modal-item">
        <div className="user-select-modal-item__bd" onClick={onClickItem}>
          <span className="user-select-modal-item__icon">
            <SvgIcon type="icon-arrow-right" rotate={open ? 90 : 0} />
          </span>
          <Box component="span" color="common.foreground" className="user-select-modal-item__name">
            {item.text}
            <span className="user-select-modal-item__name-count">({data.length})</span>
          </Box>
        </div>
        {index !== 0 && loading ? (
          <Box sx={{ display: "inline-flex" }} component="span" color="common.foreground">
            <SvgIcon spin size={12} type="icon-loading" />
          </Box>
        ) : (
          data.length > 0 && (
            <Checkbox
              checked={currentSelectList.size === data.length}
              disabled={defaultSelectList.size === data.length}
              onClick={onClickCheckbox}
            />
          )
        )}
      </div>
      <div style={{ display: open ? "block" : "none", height: virtuosoHeight }}>
        <Virtuoso
          style={{ height: "100%" }}
          defaultItemHeight={50}
          data={data}
          itemContent={(_, item) => (
            <div className="user-select-modal-user" key={item.id} onClick={() => onSelectItem(item)}>
              <div className="user-select-modal-user__bd">
                <EntityAvatar whetherDisplayOnlineStatus={false} entity={item} size={39} />
                <Box color="common.foreground" className="user-select-modal-user__bd-name">
                  {item.remarks || item.nickname || item.username}
                </Box>
              </div>
              <Checkbox checked={currentSelectList.has(item.id)} disabled={defaultSelectList.has(item.id)} />
            </div>
          )}
        />
      </div>
    </div>
  )
}
