import React from "react"
import { VirtuosoGrid } from "react-virtuoso"

import { UserDisableStatus } from "~/entities"
import { SelectMember } from "~/proto"
import { Grid } from "~/system"
import type { EntityId } from "~/utils"

import { ReactComponent as AddIcon } from "./assets/icon-add.svg"
import { ReactComponent as DeleteIcon } from "./assets/icon-delete.svg"
import { ReactComponent as RemoveIcon } from "./assets/icon-remove.svg"
import { Badge } from "./Badge"
import { EntityAvatar } from "./EntityAvatar"

export type Member = {
  id: EntityId
  title: string
  avatar: string
  disableStatus?: UserDisableStatus
}

/**
 * 成员网格属性，可传入除 children 外的 Grid 的属性
 */
export type MembersGridProps = {
  // 默认选中的 EntityId 列表
  defaultSelected?: EntityId[]
  // 成员列表
  members: SelectMember[]
  // 点击添加按钮时的回调函数
  onAdd?: () => void
  // 点击删除按钮时的回调函数
  onRemove?: () => void
  // 点击头像上的删除图标时的回调函数
  onDelete?: (id: EntityId) => () => void
  isSmallScreen?: boolean
} & Omit<React.ComponentProps<typeof Grid>, "children">

/**
 * 成员网格
 *
 * @param props 成员网格属性
 * @returns 成员网格节点
 */
export const MembersGridList: React.FC<MembersGridProps> = ({
  defaultSelected = [],
  members,
  onAdd,
  onRemove,
  onDelete,
  isSmallScreen,
}) => {
  const itemContentRendererList = (_index: number, member: Member) => {
    return (
      <>
        <Grid key={member.id} container flexDirection="column" pt={14} alignItems="center" gap={6}>
          {/* 默认选中的成员无法删除 */}
          {!defaultSelected.find((id) => id === member.id) && onDelete ? (
            <Badge
              badgeNode={<DeleteIcon />}
              sx={{
                cursor: "pointer",
                transform: "translateX(1px) translateY(-4px)",
                transformOrigin: "top right",
                zIndex: 10,
              }}
              onClick={onDelete && onDelete(member.id)}
            >
              <EntityAvatar entity={member} />
            </Badge>
          ) : (
            <EntityAvatar entity={member} />
          )}
          <Grid
            maxWidth="100%"
            typography="smaller"
            minWidth={20}
            overflow="hidden"
            whiteSpace="nowrap"
            textOverflow="ellipsis"
            textAlign="center"
          >
            {member.title}
          </Grid>
        </Grid>
        {onAdd && <AddIcon onClick={onAdd} />}
        {onRemove && <RemoveIcon onClick={onRemove} />}
      </>
    )
  }

  return (
    <VirtuosoGrid
      data={members}
      itemClassName={isSmallScreen ? "MobileVirtuosoGridItem" : "VirtuosoGridItem"}
      listClassName="VirtuosoGridList"
      itemContent={itemContentRendererList}
    />
  )
}
