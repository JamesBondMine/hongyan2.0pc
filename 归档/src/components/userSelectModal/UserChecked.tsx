import { type FC } from "react"
import { VirtuosoGrid } from "react-virtuoso"

import { EntityAvatar } from "~/components"
import { User } from "~/entities"
import { SvgIcon } from "~/icons"
import { Box } from "~/system"

interface UserCheckedProps {
  isPlatformMobile?: boolean
  selectAllList: Map<string | number, User>
  defaultSelect?: Map<string | number, User>
  onDelete?: (user: User) => void
}

export const UserChecked: FC<UserCheckedProps> = ({
  isPlatformMobile,
  selectAllList = new Map(),
  defaultSelect = new Map(),
  onDelete,
}) => {
  return (
    <VirtuosoGrid
      data={[...selectAllList.values()]}
      itemClassName={isPlatformMobile ? "user-select-checked-grid-item-mobile" : "user-select-checked-grid-item"}
      listClassName="user-select-checked-grid"
      itemContent={(_: number, member: User) => {
        return (
          <div className="user-select-checked-item" key={member.id}>
            <EntityAvatar entity={member} whetherDisplayOnlineStatus={false} />
            <Box
              className="user-select-checked-item__name"
              maxWidth="100%"
              typography="smaller"
              minWidth={20}
              overflow="hidden"
              whiteSpace="nowrap"
              textOverflow="ellipsis"
              textAlign="center"
              color="text.foreground"
            >
              {member.remarks || member.nickname}
            </Box>
            {!defaultSelect?.has(member.id) && (
              <SvgIcon
                className="user-select-checked-item__icon"
                size={14}
                type="icon-delete"
                onClick={() => onDelete?.(member)}
              />
            )}
          </div>
        )
      }}
    />
  )
}
