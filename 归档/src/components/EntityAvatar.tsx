import { EntityId } from "@reduxjs/toolkit"
import { forwardRef, memo, useEffect, useState } from "react"

import { isDefaultFriend } from "~/constant"
import { UserDisableStatus } from "~/entities"
import { IEntity } from "~/utils"
import { getCacheAvatarByUrl } from "~/utils/fileCache"

import AccountCalcellationIcon from "./assets/icon-account-cancellation.svg"
import { Avatar } from "./Avatar"
import { OnlineStatus } from "./OnlineStatus"

/**
 * 带头像的 IEntity 接口
 */
export interface IEntityWithAvatar extends IEntity {
  avatar?: string
  icon?: string
  headPhoto?: string
  onlineStatus?: boolean
  targetId?: EntityId
  disableStatus?: UserDisableStatus
  // 是否使用本地头像
  localAvatar?: boolean
  nickname?: string
  // 用户所属角色
  roleId?: number
  roleName?: string
  roleNameEn?: string
  // 隐藏角色标签
  hiddenRoleLabel?: boolean
}

/**
 * 用户头像属性，可传入 Avatar 的属性
 */
export type EntityAvatarProps = {
  // 用户 entity
  entity?: IEntityWithAvatar
  // 头像类别
  type?: string
  // 是否是会话列表
  whetherDisplayOnlineStatus?: boolean
} & Optional<React.ComponentProps<typeof Avatar>, "src">

/**
 * 用户头像
 *
 * @param props 用户头像属性
 * @returns 用户头像节点
 */
export const EntityAvatar = memo(
  forwardRef<HTMLDivElement, EntityAvatarProps>(
    ({ entity, whetherDisplayOnlineStatus = true, type, size = 39, ...avatarProps }, forwardedRef) => {
      const [cacheAvatarUrl, setCacheAvatarUrl] = useState("")

      // 解密图片
      async function renderImg() {
        if (!entity) return

        if (entity.id || entity.targetId) {
          // 属于系统头像，
          const systemSvg = isDefaultFriend(entity.targetId ? entity.targetId : entity.id)

          if (systemSvg) return
        }

        const entityAvatar = entity.avatar || entity.headPhoto || entity.icon || ""
        const imgUrl = await getCacheAvatarByUrl(entityAvatar)

        if (imgUrl) {
          setCacheAvatarUrl(imgUrl)
        } else {
          setCacheAvatarUrl("")
        }
      }

      useEffect(() => {
        renderImg()
      }, [entity])

      if (!entity) return null

      return (
        <>
          {entity.disableStatus === UserDisableStatus.ACCOUNT_CANCELLATIONS ? (
            <Avatar
              ref={forwardedRef}
              entity={entity}
              className="zero-entity-avatar"
              src={AccountCalcellationIcon}
              type={type}
              size={size}
              {...avatarProps}
            />
          ) : (
            <OnlineStatus whetherDisplay={whetherDisplayOnlineStatus} onlineStatus={Boolean(entity.onlineStatus)}>
              <Avatar
                entity={entity}
                ref={forwardedRef}
                type={type}
                className="zero-entity-avatar"
                src={cacheAvatarUrl}
                size={size}
                {...avatarProps}
                zIndex={1}
              />
            </OnlineStatus>
          )}
        </>
      )
    },
  ),
)
